from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def test_health_endpoint_phase_2_demo_default() -> None:
    app = create_app(
        settings=Settings(
            gemini_api_key="",
            mellow_demo_mode=True,
        )
    )
    client = TestClient(app)
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["phase"] == "5"
    assert payload["service"] == "mellow-backend"
    assert payload["ai_enabled"] is False
    assert payload["default_mode"] == "demo"
    assert payload["configured_model"] == "gemini-3.5-flash-lite"
    assert "gemini_api_key" not in payload
