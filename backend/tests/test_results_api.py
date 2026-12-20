
import numpy as np
import pandas as pd
from fastapi.testclient import TestClient

from app.main import app
from app.ml.model_service import FEATURE_NAMES


def create_valid_csv(rows: int = 5) -> bytes:
    df = pd.DataFrame(
        np.zeros((rows, len(FEATURE_NAMES))),
        columns=FEATURE_NAMES,
    )
    return df.to_csv(index=False).encode("utf-8")


def create_analysis(client: TestClient) -> str:
    response = client.post(
        "/api/v1/analyze/batch",
        files={
            "file": (
                "transactions.csv",
                create_valid_csv(),
                "text/csv",
            )
        },
    )

    assert response.status_code == 200
    return response.json()["data"]["result_id"]


def test_results_retrieval():
    with TestClient(app) as client:
        result_id = create_analysis(client)

        response = client.get(f"/api/v1/results/{result_id}")

    assert response.status_code == 200

    body = response.json()
    assert body["success"] is True

    data = body["data"]
    assert data["summary"]["total_transactions"] == 5
    assert data["results"]["total_transactions"] == 5
    assert len(data["results"]["items"]) == 5


def test_results_pagination():
    with TestClient(app) as client:
        result_id = create_analysis(client)

        response = client.get(
            f"/api/v1/results/{result_id}",
            params={"page": 2, "page_size": 2},
        )

    assert response.status_code == 200

    results = response.json()["data"]["results"]

    assert results["page"] == 2
    assert results["page_size"] == 2
    assert len(results["items"]) == 2
    assert results["total_pages"] == 3


def test_results_transaction_search():
    with TestClient(app) as client:
        result_id = create_analysis(client)

        response = client.get(
            f"/api/v1/results/{result_id}",
            params={"search": "3"},
        )

    assert response.status_code == 200

    items = response.json()["data"]["results"]["items"]

    assert len(items) == 1
    assert items[0]["transaction_number"] == 3


def test_results_classification_filter():
    with TestClient(app) as client:
        result_id = create_analysis(client)

        all_response = client.get(
            f"/api/v1/results/{result_id}",
        )

        fraud_response = client.get(
            f"/api/v1/results/{result_id}",
            params={"prediction_filter": "fraudulent"},
        )

        legitimate_response = client.get(
            f"/api/v1/results/{result_id}",
            params={"prediction_filter": "legitimate"},
        )

    assert all_response.status_code == 200
    assert fraud_response.status_code == 200
    assert legitimate_response.status_code == 200

    all_count = all_response.json()["data"]["results"]["total_transactions"]
    fraud_count = fraud_response.json()["data"]["results"]["total_transactions"]
    legitimate_count = legitimate_response.json()["data"]["results"]["total_transactions"]

    assert fraud_count + legitimate_count == all_count


def test_full_results_download():
    with TestClient(app) as client:
        result_id = create_analysis(client)

        response = client.get(
            f"/api/v1/results/{result_id}/download",
        )

    assert response.status_code == 200
    assert "text/csv" in response.headers["content-type"]
    assert b"prediction" in response.content
    assert b"fraud_probability" in response.content


def test_fraud_results_download():
    with TestClient(app) as client:
        result_id = create_analysis(client)

        response = client.get(
            f"/api/v1/results/{result_id}/download/fraud",
        )

    assert response.status_code == 200
    assert "text/csv" in response.headers["content-type"]
    assert b"prediction" in response.content


def test_unknown_result_returns_404():
    with TestClient(app) as client:
        response = client.get(
            "/api/v1/results/this-is-an-unknown-result-id-12345678901234567890",
        )

    assert response.status_code == 404
