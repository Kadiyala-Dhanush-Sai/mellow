"""Phase 8 deployment hardening tests: fail-closed access control, brute-force limits, demo-only lock."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def test_production_without_access_code_fails_closed() -> None:
    app = create_app(
        settings=Settings(
            mellow_env="production",
            mellow_access_code="",
            mellow_demo_mode=True,
            mellow_allow_live_ai=False,
        )
    )
    client = TestClient(app)
    # Health remains minimal & non-sensitive
    h = client.get("/api/v1/health")
    assert h.status_code == 200
    assert "mellow_access_code" not in h.text
    # Swagger/OpenAPI disabled in production
    assert client.get("/docs").status_code == 404
    assert client.get("/openapi.json").status_code == 404
    # Content-processing endpoints fail closed with 503
    assert client.post("/api/v1/sessions", json={"mode": "demo"}).status_code == 503
    assert client.post(
        "/api/v1/journal/reflect",
        json={"session_id": "mly_placeholder", "selected_text": "hi", "explicit_consent": True},
    ).status_code == 503


def test_invalid_access_code_rejected_and_rate_limited() -> None:
    app = create_app(
        settings=Settings(
            mellow_env="production",
            mellow_access_code="test-secret-code-123",
            access_code_max_attempts_per_minute=2,
            mellow_demo_mode=True,
            mellow_allow_live_ai=False,
        )
    )
    client = TestClient(app)

    r1 = client.post("/api/v1/sessions", json={"mode": "demo"}, headers={"X-Access-Code": "wrong"})
    r2 = client.post("/api/v1/sessions", json={"mode": "demo"}, headers={"X-Access-Code": "wrong"})
    r3 = client.post("/api/v1/sessions", json={"mode": "demo"}, headers={"X-Access-Code": "wrong"})
    assert r1.status_code == 401
    assert r2.status_code == 401
    assert r3.status_code == 429
    assert "retry-after" in {k.lower() for k in r3.headers}


def test_valid_access_code_allows_demo_and_blocks_live_ai_bypass() -> None:
    app = create_app(
        settings=Settings(
            mellow_env="production",
            mellow_access_code="test-secret-code-123",
            mellow_demo_mode=True,
            mellow_allow_live_ai=False,
            gemini_api_key="dummy-key-never-called",
        )
    )
    client = TestClient(app)
    access_headers = {"X-Access-Code": "test-secret-code-123"}

    # Direct API attempt to force Live AI is blocked (403)
    live_try = client.post("/api/v1/sessions", json={"mode": "live"}, headers=access_headers)
    assert live_try.status_code == 403
    assert live_try.json()["code"] == "live_ai_disabled"

    # Valid access code allows Demo Mode session & chat
    sess = client.post("/api/v1/sessions", json={"mode": "demo"}, headers=access_headers)
    assert sess.status_code == 201
    s = sess.json()
    both = {**access_headers, "X-Session-Token": s["session_token"]}

    chat = client.post(
        "/api/v1/chat",
        headers=both,
        json={"session_id": s["session_id"], "message": "Hello in hosted demo mode"},
    )
    assert chat.status_code == 200
    assert chat.json()["is_demo"] is True

    # Unauthorized journal reflection without access code blocked
    no_code_ref = client.post(
        "/api/v1/journal/reflect",
        headers={"X-Session-Token": s["session_token"]},
        json={
            "session_id": s["session_id"],
            "selected_text": "Fictional excerpt",
            "explicit_consent": True,
        },
    )
    assert no_code_ref.status_code == 401

    # Direct bypass attempt to send live journal reflection blocked
    live_ref = client.post(
        "/api/v1/journal/reflect",
        headers=both,
        json={
            "session_id": s["session_id"],
            "selected_text": "Fictional excerpt",
            "explicit_consent": True,
            "mode": "live",
        },
    )
    assert live_ref.status_code == 403
    assert live_ref.json()["code"] == "live_ai_disabled"


def test_cors_preflight_allows_x_access_code_header() -> None:
    app = create_app(
        settings=Settings(
            mellow_env="production",
            mellow_access_code="test-secret-code-123",
            cors_origins="https://mellow-frontend.netlify.app",
        )
    )
    client = TestClient(app)
    res = client.options(
        "/api/v1/sessions",
        headers={
            "Origin": "https://mellow-frontend.netlify.app",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type,x-access-code",
        },
    )
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "https://mellow-frontend.netlify.app"
    allow_headers = (res.headers.get("access-control-allow-headers") or "").lower()
    assert "x-access-code" in allow_headers
