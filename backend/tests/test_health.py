from fastapi.testclient import TestClient

from app.main import app


def test_health_endpoint_phase_1() -> None:
    client = TestClient(app)
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["phase"] == "1"
    assert payload["service"] == "mellow-backend"
    assert payload["ai_enabled"] is False
