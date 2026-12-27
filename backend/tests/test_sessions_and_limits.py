"""Tests for sessions, isolation, ownership, expiry, deletion, concurrency, and rate limits."""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime, timedelta

import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def _make_demo_client(**overrides) -> TestClient:
    cfg = Settings(
        gemini_api_key="",
        mellow_demo_mode=True,
        rate_limit_per_minute=overrides.pop("rate_limit_per_minute", 100),
        max_message_length=overrides.pop("max_message_length", 200),
        max_history_messages=overrides.pop("max_history_messages", 6),
        session_ttl_seconds=overrides.pop("session_ttl_seconds", 3600),
        **overrides,
    )
    return TestClient(create_app(settings=cfg))


def test_session_create_chat_and_delete() -> None:
    client = _make_demo_client()
    created = client.post("/api/v1/sessions", json={"mode": "demo", "language": "en"})
    assert created.status_code == 201
    session = created.json()
    assert session["mode"] == "demo"
    assert session["is_demo"] is True
    assert session["session_id"].startswith("mly_")
    assert len(session["session_token"]) >= 32

    headers = {"X-Session-Token": session["session_token"]}
    reply = client.post(
        "/api/v1/chat",
        headers=headers,
        json={"session_id": session["session_id"], "message": "Hello, had a quiet afternoon."},
    )
    assert reply.status_code == 200
    data = reply.json()
    assert data["is_demo"] is True
    assert data["history_length"] == 2
    assert "[Demo Mode]" in data["reply"]

    deleted = client.delete(f"/api/v1/sessions/{session['session_id']}", headers=headers)
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True

    # Deleted session cannot be accessed with previous credentials
    after = client.post(
        "/api/v1/chat",
        headers=headers,
        json={"session_id": session["session_id"], "message": "Still here?"},
    )
    assert after.status_code == 404


def test_session_isolation_and_unauthorized_access() -> None:
    client = _make_demo_client()
    s1 = client.post("/api/v1/sessions", json={"mode": "demo"}).json()
    s2 = client.post("/api/v1/sessions", json={"mode": "demo"}).json()

    # Missing token
    missing = client.post(
        "/api/v1/chat",
        json={"session_id": s1["session_id"], "message": "Hi"},
    )
    assert missing.status_code == 401

    # Wrong token (cross-session credential reuse)
    wrong = client.post(
        "/api/v1/chat",
        headers={"X-Session-Token": s2["session_token"]},
        json={"session_id": s1["session_id"], "message": "Peek at s1"},
    )
    assert wrong.status_code == 401

    # Send message in s1 and ensure s2 history remains empty
    client.post(
        "/api/v1/chat",
        headers={"X-Session-Token": s1["session_token"]},
        json={"session_id": s1["session_id"], "message": "Fictional note for session one"},
    )
    s2_reply = client.post(
        "/api/v1/chat",
        headers={"X-Session-Token": s2["session_token"]},
        json={"session_id": s2["session_id"], "message": "Fictional note for session two"},
    )
    assert s2_reply.status_code == 200
    assert s2_reply.json()["history_length"] == 2

    # Authorization: Bearer also works
    bearer_del = client.delete(
        f"/api/v1/sessions/{s2['session_id']}",
        headers={"Authorization": f"Bearer {s2['session_token']}"},
    )
    assert bearer_del.status_code == 200


def test_session_expiry_blocks_access() -> None:
    cfg = Settings(gemini_api_key="", mellow_demo_mode=True, session_ttl_seconds=60)
    app = create_app(settings=cfg)
    client = TestClient(app)

    s = client.post("/api/v1/sessions", json={"mode": "demo"}).json()
    # Force expiry deterministically in memory
    store = app.state.session_store
    with store._lock:
        store._sessions[s["session_id"]].expires_at = datetime.now(UTC) - timedelta(seconds=1)

    res = client.post(
        "/api/v1/chat",
        headers={"X-Session-Token": s["session_token"]},
        json={"session_id": s["session_id"], "message": "After expiry"},
    )
    assert res.status_code == 401
    assert res.json()["code"] == "session_expired"


def test_bounded_history_and_mode_mismatch() -> None:
    client = _make_demo_client(max_history_messages=4, mellow_allow_live_ai=True)
    s = client.post("/api/v1/sessions", json={"mode": "demo"}).json()
    headers = {"X-Session-Token": s["session_token"]}

    for i in range(4):
        res = client.post(
            "/api/v1/chat",
            headers=headers,
            json={"session_id": s["session_id"], "message": f"Fictional turn {i}"},
        )
        assert res.status_code == 200
    assert res.json()["history_length"] == 4

    mismatch = client.post(
        "/api/v1/chat",
        headers=headers,
        json={"session_id": s["session_id"], "message": "Switch mode", "mode": "live"},
    )
    assert mismatch.status_code == 409
    assert mismatch.json()["code"] == "session_mode_mismatch"


def test_rate_limiting() -> None:
    client = _make_demo_client(rate_limit_per_minute=2)
    r1 = client.post("/api/v1/sessions", json={"mode": "demo"})
    r2 = client.post("/api/v1/sessions", json={"mode": "demo"})
    r3 = client.post("/api/v1/sessions", json={"mode": "demo"})
    assert r1.status_code == 201
    assert r2.status_code == 201
    assert r3.status_code == 429
    assert "retry-after" in {k.lower() for k in r3.headers}


def test_invalid_and_oversized_messages() -> None:
    client = _make_demo_client(max_message_length=50)
    s = client.post("/api/v1/sessions", json={"mode": "demo"}).json()
    headers = {"X-Session-Token": s["session_token"]}

    blank = client.post(
        "/api/v1/chat",
        headers=headers,
        json={"session_id": s["session_id"], "message": "    "},
    )
    assert blank.status_code == 422

    oversized = client.post(
        "/api/v1/chat",
        headers=headers,
        json={"session_id": s["session_id"], "message": "a" * 80},
    )
    assert oversized.status_code == 422
    assert oversized.json()["code"] == "message_too_long"

    extra_field = client.post(
        "/api/v1/chat",
        headers=headers,
        json={"session_id": s["session_id"], "message": "Hello", "unexpected": True},
    )
    assert extra_field.status_code == 422


@pytest.mark.asyncio
async def test_concurrent_requests_keep_sessions_isolated() -> None:
    cfg = Settings(gemini_api_key="", mellow_demo_mode=True, rate_limit_per_minute=200)
    app = create_app(settings=cfg)
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        s1 = (await ac.post("/api/v1/sessions", json={"mode": "demo"})).json()
        s2 = (await ac.post("/api/v1/sessions", json={"mode": "demo"})).json()

        r1, r2 = await asyncio.gather(
            ac.post(
                "/api/v1/chat",
                headers={"X-Session-Token": s1["session_token"]},
                json={"session_id": s1["session_id"], "message": "Concurrent turn A"},
            ),
            ac.post(
                "/api/v1/chat",
                headers={"X-Session-Token": s2["session_token"]},
                json={"session_id": s2["session_id"], "message": "Concurrent turn B"},
            ),
        )
        assert r1.status_code == 200
        assert r2.status_code == 200
        assert r1.json()["session_id"] == s1["session_id"]
        assert r2.json()["session_id"] == s2["session_id"]
        assert r1.json()["history_length"] == 2
        assert r2.json()["history_length"] == 2
