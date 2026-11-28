from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_utilization():
    response = client.get("/api/v1/analytics/appointment-utilization?completed=72&scheduled=80")
    assert response.status_code == 200
    assert response.json()["utilization_percent"] == 90.0

def test_wait_time():
    response = client.get("/api/v1/analytics/wait-time?minutes=10&minutes=20")
    assert response.status_code == 200
    assert response.json()["average_minutes"] == 15.0
