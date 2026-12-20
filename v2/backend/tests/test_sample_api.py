
from fastapi.testclient import TestClient

from app.main import app
from app.ml.model_service import FEATURE_NAMES


def test_sample_preview_returns_100_transactions():
    with TestClient(app) as client:
        response = client.get("/api/v1/sample/preview")

    assert response.status_code == 200

    body = response.json()
    assert body["success"] is True

    data = body["data"]

    assert data["total_transactions"] == 100
    assert data["columns"] == FEATURE_NAMES
    assert len(data["transactions"]) == 100

    for transaction in data["transactions"]:
        assert list(transaction.keys()) == FEATURE_NAMES
        assert "Class" not in transaction
        assert len(transaction) == 30


def test_sample_preview_contains_numeric_values():
    with TestClient(app) as client:
        response = client.get("/api/v1/sample/preview")

    transactions = response.json()["data"]["transactions"]

    for transaction in transactions:
        for value in transaction.values():
            assert isinstance(value, (int, float))


def test_sample_analysis_success():
    with TestClient(app) as client:
        response = client.post("/api/v1/analyze/sample")

    assert response.status_code == 200

    body = response.json()
    assert body["success"] is True

    data = body["data"]
    summary = data["summary"]

    assert data["result_id"]
    assert summary["total_transactions"] == 100

    assert (
        summary["fraudulent_transactions"]
        + summary["legitimate_transactions"]
        == 100
    )

    assert 0 <= summary["predicted_fraud_percentage"] <= 100

    assert len(data["preview"]) == 10

    for item in data["preview"]:
        assert item["prediction"] in [0, 1]
        assert 0 <= item["fraud_probability"] <= 1
