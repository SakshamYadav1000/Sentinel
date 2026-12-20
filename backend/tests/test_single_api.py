
import json

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.ml.model_service import FEATURE_NAMES


def create_valid_payload() -> dict:
    return {
        feature: 0.0
        for feature in FEATURE_NAMES
    }


def test_single_analysis_success():
    payload = create_valid_payload()

    with TestClient(app) as client:
        response = client.post(
            "/api/v1/analyze/single",
            json=payload,
        )

    assert response.status_code == 200

    body = response.json()

    assert body["success"] is True

    data = body["data"]

    assert data["prediction"] in [0, 1]

    assert data["classification"] in [
        "Fraudulent",
        "Legitimate",
    ]

    assert 0 <= data["fraud_probability"] <= 1

    assert data["risk_indicator"] in [
        "Low",
        "Moderate",
        "High",
    ]

    assert len(data["submitted_features"]) == 30

    assert list(data["submitted_features"].keys()) == FEATURE_NAMES


def test_single_analysis_rejects_missing_feature():
    payload = create_valid_payload()
    payload.pop("V1")

    with TestClient(app) as client:
        response = client.post(
            "/api/v1/analyze/single",
            json=payload,
        )

    assert response.status_code == 422


def test_single_analysis_rejects_extra_feature():
    payload = create_valid_payload()
    payload["ExtraFeature"] = 10.0

    with TestClient(app) as client:
        response = client.post(
            "/api/v1/analyze/single",
            json=payload,
        )

    assert response.status_code == 422


@pytest.mark.parametrize(
    "invalid_value",
    [
        "invalid",
        None,
        float("nan"),
        float("inf"),
        float("-inf"),
    ],
)
def test_single_analysis_rejects_invalid_values(invalid_value):
    payload = create_valid_payload()
    payload["Amount"] = invalid_value

    with TestClient(app) as client:
        response = client.post(
            "/api/v1/analyze/single",
            content=json.dumps(payload, allow_nan=True),
            headers={"Content-Type": "application/json"},
        )

    assert response.status_code == 422
