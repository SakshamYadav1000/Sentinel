
import io

import numpy as np
import pandas as pd
from fastapi.testclient import TestClient

from app.main import app
from app.ml.model_service import FEATURE_NAMES


def create_valid_csv() -> bytes:
    df = pd.DataFrame(
        np.zeros((3, len(FEATURE_NAMES))),
        columns=FEATURE_NAMES,
    )

    return df.to_csv(index=False).encode("utf-8")


def test_batch_analysis_success():
    with TestClient(app) as client:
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

    body = response.json()

    assert body["success"] is True

    data = body["data"]

    assert data["result_id"]
    assert data["summary"]["total_transactions"] == 3

    assert (
        data["summary"]["fraudulent_transactions"]
        + data["summary"]["legitimate_transactions"]
        == 3
    )

    assert len(data["preview"]) == 3

    for item in data["preview"]:
        assert item["prediction"] in [0, 1]
        assert 0 <= item["fraud_probability"] <= 1


def test_batch_analysis_rejects_non_csv_file():
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/analyze/batch",
            files={
                "file": (
                    "transactions.txt",
                    b"invalid content",
                    "text/plain",
                )
            },
        )

    assert response.status_code == 400
    assert response.json()["success"] is False


def test_batch_analysis_rejects_invalid_csv():
    invalid_csv = b"Time,Amount\n0,100"

    with TestClient(app) as client:
        response = client.post(
            "/api/v1/analyze/batch",
            files={
                "file": (
                    "transactions.csv",
                    invalid_csv,
                    "text/csv",
                )
            },
        )

    assert response.status_code == 400
    assert response.json()["success"] is False
