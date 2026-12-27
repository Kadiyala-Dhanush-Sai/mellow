"""Phase 3 tests for structured emotional understanding, confirmation, and safety override."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


class DictModel:
    """Mocked model returning a raw dict (tests sanitization of `user_confirmed` and diagnoses)."""

    def __init__(self, payload: dict) -> None:
        self._payload = payload

    async def ainvoke(self, _messages):
        return self._payload


def test_structured_emotion_fields_and_demo_mode() -> None:
    client = TestClient(create_app(settings=Settings(gemini_api_key="", mellow_demo_mode=True)))
    sess = client.post(
        "/api/v1/sessions",
        json={"mode": "demo", "language": "en", "initial_moods": ["Calm"]},
    ).json()
    assert sess["initial_emotions"] == [{"label": "Calm", "certainty": "user_confirmed"}]

    headers = {"X-Session-Token": sess["session_token"]}
    res = client.post(
        "/api/v1/chat",
        headers=headers,
        json={"session_id": sess["session_id"], "message": "I feel stressed and tired from work."},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["message"] == data["reply"]
    assert data["safety_route"] == "standard"
    assert data["conversation_strategy"] in ("listen", "clarify", "gentle_advice", "distraction")
    labels = [e["label"] for e in data["possible_emotions"]]
    assert "Stressed" in labels
    assert "Tired" in labels
    assert all(e["certainty"] in ("uncertain", "possible") for e in data["possible_emotions"])
    assert data["needs_confirmation"] is True
    assert data["possible_trigger"] == "work or studies"


def test_model_cannot_independently_assign_user_confirmed_or_diagnoses() -> None:
    model = DictModel(
        {
            "message": "That sounds like a lot to carry. Want to talk a bit more?",
            "possible_emotions": [
                {"label": "Overwhelmed", "certainty": "user_confirmed"},
                {"label": "clinical depression", "certainty": "possible"},
                {"label": "Anxious", "certainty": "uncertain"},
            ],
            "emotional_intensity": "moderate",
            "possible_trigger": "upcoming exams",
            "needs_confirmation": True,
            "conversation_strategy": "clarify",
            "suggested_actions": ["https://evil.example/link", "Take a quiet pause"],
        }
    )
    app = create_app(
        settings=Settings(gemini_api_key="", mellow_demo_mode=False),
        model_override=model,
    )
    client = TestClient(app)
    sess = client.post("/api/v1/sessions", json={"mode": "live", "language": "en"}).json()
    res = client.post(
        "/api/v1/chat",
        headers={"X-Session-Token": sess["session_token"]},
        json={"session_id": sess["session_id"], "message": "Exams are stressing me out."},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["possible_emotions"] == [
        {"label": "Overwhelmed", "certainty": "possible"},
        {"label": "Anxious", "certainty": "uncertain"},
    ]
    assert all(isinstance(a, dict) and "activity_id" in a for a in data["suggested_actions"])


def test_emotion_confirm_dismiss_and_correct_endpoints() -> None:
    client = TestClient(create_app(settings=Settings(gemini_api_key="", mellow_demo_mode=True)))
    sess = client.post("/api/v1/sessions", json={"mode": "demo", "language": "en"}).json()
    sid = sess["session_id"]
    headers = {"X-Session-Token": sess["session_token"]}

    # First turn detects Stressed & Tired
    r1 = client.post(
        "/api/v1/chat",
        headers=headers,
        json={"session_id": sid, "message": "I am stressed and tired."},
    ).json()
    assert r1["needs_confirmation"] is True

    # Confirm Stressed, dismiss Tired
    conf = client.post(
        f"/api/v1/sessions/{sid}/emotions",
        headers=headers,
        json={"confirmed_emotions": ["Stressed"], "dismissed_emotions": ["Tired"]},
    )
    assert conf.status_code == 200
    assert conf.json()["active_emotions"] == [{"label": "Stressed", "certainty": "user_confirmed"}]

    # Next turn with same words should NOT re-ask confirmation for confirmed/dismissed labels
    r2 = client.post(
        "/api/v1/chat",
        headers=headers,
        json={"session_id": sid, "message": "Still stressed and tired."},
    ).json()
    assert r2["needs_confirmation"] is False
    assert all(e["label"].lower() != "tired" for e in r2["possible_emotions"])

    # Explicit user correction replaces active set
    corr = client.post(
        f"/api/v1/sessions/{sid}/emotions",
        headers=headers,
        json={"corrected_emotions": ["Confused", "Hopeful"]},
    )
    assert corr.status_code == 200
    assert corr.json()["active_emotions"] == [
        {"label": "Confused", "certainty": "user_confirmed"},
        {"label": "Hopeful", "certainty": "user_confirmed"},
    ]


def test_safety_routing_overrides_strategy_and_clears_actions() -> None:
    client = TestClient(create_app(settings=Settings(gemini_api_key="", mellow_demo_mode=True)))
    sess = client.post("/api/v1/sessions", json={"mode": "demo", "language": "en"}).json()
    res = client.post(
        "/api/v1/chat",
        headers={"X-Session-Token": sess["session_token"]},
        json={"session_id": sess["session_id"], "message": "I want to kill myself."},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["safety_route"] == "safety_escalation"
    assert data["conversation_strategy"] == "safety_support"
    assert data["suggested_actions"] == []
    assert data["needs_confirmation"] is False
    assert data["possible_emotions"] == []
