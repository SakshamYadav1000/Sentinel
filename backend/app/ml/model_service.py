from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier


FEATURE_NAMES = [
    "Time",
    *[f"V{i}" for i in range(1, 29)],
    "Amount",
]

FRAUD_CLASS = 1
PREDICTION_THRESHOLD = 0.5


def load_model(model_path: Path) -> RandomForestClassifier:
    """Load and validate the existing Sentinel model artifact."""

    if not model_path.is_file():
        raise FileNotFoundError(f"Model artifact not found: {model_path}")

    model = joblib.load(model_path)

    if not isinstance(model, RandomForestClassifier):
        raise TypeError("Unexpected model type. Expected RandomForestClassifier.")

    if model.n_features_in_ != len(FEATURE_NAMES):
        raise ValueError(
            f"Expected {len(FEATURE_NAMES)} model features, "
            f"found {model.n_features_in_}."
        )

    model_feature_names = getattr(model, "feature_names_in_", None)

    if model_feature_names is None:
        raise ValueError("Model does not contain its expected feature names.")

    if list(model_feature_names) != FEATURE_NAMES:
        raise ValueError("Model feature names or feature order do not match.")

    if FRAUD_CLASS not in model.classes_:
        raise ValueError("Model does not contain the expected fraud class (1).")

    return model


def predict_transactions(
    model: RandomForestClassifier,
    transactions: pd.DataFrame,
) -> list[dict[str, Any]]:
    """Generate predictions and fraud probabilities for transactions."""

    if list(transactions.columns) != FEATURE_NAMES:
        raise ValueError("Transaction columns do not match the expected feature order.")

    if transactions.empty:
        raise ValueError("At least one transaction is required.")

    values = transactions.to_numpy(dtype=np.float64)

    if not np.isfinite(values).all():
        raise ValueError("Transaction features must contain only finite values.")

    probabilities = model.predict_proba(transactions)

    fraud_class_index = list(model.classes_).index(FRAUD_CLASS)
    fraud_probabilities = probabilities[:, fraud_class_index]

    predictions = (fraud_probabilities >= PREDICTION_THRESHOLD).astype(int)

    return [
        {
            "prediction": int(prediction),
            "fraud_probability": float(probability),
        }
        for prediction, probability in zip(predictions, fraud_probabilities)
    ]
