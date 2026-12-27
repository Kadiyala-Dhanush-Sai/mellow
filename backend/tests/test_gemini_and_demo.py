"""Tests for Gemini live integration, error handling, and explicit Demo Mode isolation."""

from __future__ import annotations

from types import SimpleNamespace

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


class ScriptedModel:
    """Mocked LangChain chat model returning scripted results or raising errors."""

    def __init__(self, outcomes: list[object]) -> None:
        self._outcomes = list(outcomes)
        self.calls = 0

    async def ainvoke(self, _messages):
        outcome = self._outcomes[min(self.calls, len(self._outcomes) - 1)]
        self.calls += 1
        if isinstance(outcome, BaseException):
            raise outcome
        return outcome


def test_live_mode_unconfigured_returns_503_not_demo() -> None:
    app = create_app(
        settings=Settings(
            gemini_api_key="",
            mellow_demo_mode=False,
            mellow_allow_live_ai=True,
        )
    )
    client = TestClient(app)
    res = client.post("/api/v1/sessions", json={"mode": "live"})
    assert res.status_code == 503
    assert res.json()["code"] == "live_ai_not_configured"


def test_mocked_live_gemini_happy_path() -> None:
    model = ScriptedModel(
        [SimpleNamespace(content="That sounds exhausting. Would you like me to just listen for a bit?")]
    )
    app = create_app(
        settings=Settings(gemini_api_key="", mellow_demo_mode=False, gemini_model="gemini-3.5-flash-lite"),
        model_override=model,
    )
    client = TestClient(app)
    s = client.post("/api/v1/sessions", json={"mode": "live", "language": "en"}).json()
    res = client.post(
        "/api/v1/chat",
        headers={"X-Session-Token": s["session_token"]},
        json={"session_id": s["session_id"], "message": "I feel drained after work."},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] == "live"
    assert data["is_demo"] is False
    assert data["model_used"] == "gemini-3.5-flash-lite"
    assert "[Demo Mode]" not in data["reply"]
    assert model.calls == 1


def test_live_failure_does_not_silently_fallback_to_demo() -> None:
    model = ScriptedModel([RuntimeError("connection reset by peer")])
    app = create_app(
        settings=Settings(gemini_api_key="", mellow_demo_mode=False, llm_max_retries=1),
        model_override=model,
    )
    client = TestClient(app)
    s = client.post("/api/v1/sessions", json={"mode": "live"}).json()
    res = client.post(
        "/api/v1/chat",
        headers={"X-Session-Token": s["session_token"]},
        json={"session_id": s["session_id"], "message": "Hello"},
    )
    assert res.status_code == 502
    assert res.json()["code"] == "provider_unavailable"
    assert model.calls == 2  # initial attempt + 1 bounded retry


def test_live_rate_limit_maps_to_503() -> None:
    model = ScriptedModel([RuntimeError("429 RESOURCE_EXHAUSTED quota exceeded")])
    app = create_app(
        settings=Settings(gemini_api_key="", mellow_demo_mode=False, llm_max_retries=2),
        model_override=model,
    )
    client = TestClient(app)
    s = client.post("/api/v1/sessions", json={"mode": "live"}).json()
    res = client.post(
        "/api/v1/chat",
        headers={"X-Session-Token": s["session_token"]},
        json={"session_id": s["session_id"], "message": "Hello"},
    )
    assert res.status_code == 503
    assert res.json()["code"] == "provider_rate_limited"
    assert model.calls == 1  # do not retry quota exhaustion blindly


def test_invalid_empty_model_response_returns_502() -> None:
    model = ScriptedModel([SimpleNamespace(content="   ")])
    app = create_app(
        settings=Settings(gemini_api_key="", mellow_demo_mode=False),
        model_override=model,
    )
    client = TestClient(app)
    s = client.post("/api/v1/sessions", json={"mode": "live"}).json()
    res = client.post(
        "/api/v1/chat",
        headers={"X-Session-Token": s["session_token"]},
        json={"session_id": s["session_id"], "message": "Hello"},
    )
    assert res.status_code == 502
    assert res.json()["code"] == "invalid_model_response"
