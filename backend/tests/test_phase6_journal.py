"""Phase 6 tests for consent-gated journal reflection, safety, no persistence, and no logging."""

from __future__ import annotations

import logging
from types import SimpleNamespace

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


class FailingModel:
    async def ainvoke(self, _messages):
        raise RuntimeError("503 temporarily unavailable")


class PlainModel:
    def __init__(self, text: str) -> None:
        self._text = text

    async def ainvoke(self, _messages):
        return SimpleNamespace(content=self._text)


def _demo_client() -> TestClient:
    return TestClient(create_app(settings=Settings(gemini_api_key="", mellow_demo_mode=True)))


def _create_session(client: TestClient, mode: str = "demo") -> tuple[str, dict[str, str]]:
    res = client.post("/api/v1/sessions", json={"mode": mode, "language": "en"})
    assert res.status_code == 201
    s = res.json()
    return s["session_id"], {"X-Session-Token": s["session_token"]}


def test_reflection_rejects_missing_explicit_consent() -> None:
    client = _demo_client()
    sid, headers = _create_session(client)
    res = client.post(
        "/api/v1/journal/reflect",
        headers=headers,
        json={
            "session_id": sid,
            "selected_text": "Fictional reflection excerpt.",
            "explicit_consent": False,
        },
    )
    assert res.status_code == 400
    assert res.json()["code"] == "consent_required"


def test_reflection_demo_mode_never_persisted_or_logged(caplog) -> None:
    client = _demo_client()
    sid, headers = _create_session(client)
    secret = "UNIQUE_JOURNAL_SECRET_EXCERPT_9921"

    with caplog.at_level(logging.DEBUG):
        res = client.post(
            "/api/v1/journal/reflect",
            headers=headers,
            json={
                "session_id": sid,
                "selected_text": f"Today I felt calm writing: {secret}",
                "explicit_consent": True,
                "mode": "demo",
                "language": "en",
            },
        )
    assert res.status_code == 200
    data = res.json()
    assert data["is_demo"] is True
    assert data["stored_on_server"] is False
    assert secret not in caplog.text


def test_reflection_safety_routing_in_crisis_excerpt() -> None:
    client = _demo_client()
    sid, headers = _create_session(client)
    res = client.post(
        "/api/v1/journal/reflect",
        headers=headers,
        json={
            "session_id": sid,
            "selected_text": "I want to kill myself tonight.",
            "explicit_consent": True,
            "language": "en",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["safety_route"] == "safety_escalation"
    contacts = [r["contact"] for r in data["safety"]["support_resources"]]
    assert any("14416" in c for c in contacts)
    assert any("112" in c for c in contacts)


def test_reflection_live_failure_does_not_fallback_to_demo() -> None:
    app = create_app(
        settings=Settings(gemini_api_key="", mellow_demo_mode=False, llm_max_retries=0),
        model_override=FailingModel(),
    )
    client = TestClient(app)
    sid, headers = _create_session(client, mode="live")
    res = client.post(
        "/api/v1/journal/reflect",
        headers=headers,
        json={
            "session_id": sid,
            "selected_text": "Fictional calm evening note.",
            "explicit_consent": True,
            "mode": "live",
        },
    )
    assert res.status_code == 502
    assert res.json()["code"] == "provider_unavailable"


def test_reflection_output_validator_replaces_diagnosis() -> None:
    app = create_app(
        settings=Settings(gemini_api_key="", mellow_demo_mode=False),
        model_override=PlainModel("I diagnose you: you definitely have depression."),
    )
    client = TestClient(app)
    sid, headers = _create_session(client, mode="live")
    res = client.post(
        "/api/v1/journal/reflect",
        headers=headers,
        json={
            "session_id": sid,
            "selected_text": "Feeling a bit tired today.",
            "explicit_consent": True,
            "mode": "live",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["safety"]["output_replaced"] is True
    assert data["safety_route"] == "output_replaced"
