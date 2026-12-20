import numpy as np
import pandas as pd
import pytest

from app.core.config import settings
from app.ml.model_service import (
    FEATURE_NAMES,
    load_model,
    predict_transactions,
)


@pytest.fixture
def sample_transactions():
    return pd.DataFrame(
        np.zeros((2, len(FEATURE_NAMES))),
        columns=FEATURE_NAMES,
    )


def test_model_loads_successfully():
    model = load_model(settings.model_path)

    assert model.n_features_in_ == 30
    assert list(model.feature_names_in_) == FEATURE_NAMES
    assert 1 in model.classes_


def test_prediction_returns_expected_structure(sample_transactions):
    model = load_model(settings.model_path)

    results = predict_transactions(model, sample_transactions)

    assert len(results) == 2

    for result in results:
        assert set(result.keys()) == {"prediction", "fraud_probability"}
        assert result["prediction"] in (0, 1)
        assert 0.0 <= result["fraud_probability"] <= 1.0


def test_rejects_incorrect_feature_order(sample_transactions):
    model = load_model(settings.model_path)

    incorrect = sample_transactions[FEATURE_NAMES[::-1]]

    with pytest.raises(ValueError, match="feature order"):
        predict_transactions(model, incorrect)


def test_rejects_non_finite_values(sample_transactions):
    model = load_model(settings.model_path)

    sample_transactions.loc[0, "Amount"] = np.inf

    with pytest.raises(ValueError, match="finite values"):
        predict_transactions(model, sample_transactions)


def test_rejects_empty_dataframe():
    model = load_model(settings.model_path)

    empty = pd.DataFrame(columns=FEATURE_NAMES)

    with pytest.raises(ValueError, match="At least one"):
        predict_transactions(model, empty)


def test_rejects_missing_model_file(tmp_path):
    missing_path = tmp_path / "missing.pkl"

    with pytest.raises(FileNotFoundError):
        load_model(missing_path)


def test_prediction_parity_with_original_inference(sample_transactions):
    model = load_model(settings.model_path)

    # Original Flask inference approach
    original_probabilities = model.predict_proba(
        sample_transactions.to_numpy(dtype=np.float64)
    )[:, list(model.classes_).index(1)]

    original_predictions = (
        original_probabilities >= 0.5
    ).astype(int)

    # New FastAPI model service
    new_results = predict_transactions(model, sample_transactions)

    new_probabilities = np.array([
        result["fraud_probability"] for result in new_results
    ])

    new_predictions = np.array([
        result["prediction"] for result in new_results
    ])

    np.testing.assert_allclose(
        new_probabilities,
        original_probabilities,
        rtol=0,
        atol=1e-12,
    )

    np.testing.assert_array_equal(
        new_predictions,
        original_predictions,
    )
