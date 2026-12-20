
import numpy as np
import pandas as pd
import pytest

from app.ml.model_service import FEATURE_NAMES
from app.services.csv_service import (
    CSVValidationError,
    validate_csv,
)


@pytest.fixture
def valid_csv():
    df = pd.DataFrame(
        np.zeros((3, len(FEATURE_NAMES))),
        columns=FEATURE_NAMES,
    )
    return df.to_csv(index=False).encode("utf-8")


def test_valid_csv_is_accepted(valid_csv):
    result = validate_csv(valid_csv)

    assert len(result) == 3
    assert list(result.columns) == FEATURE_NAMES


def test_column_order_is_normalized():
    df = pd.DataFrame(
        np.zeros((2, len(FEATURE_NAMES))),
        columns=FEATURE_NAMES[::-1],
    )

    result = validate_csv(df.to_csv(index=False).encode())

    assert list(result.columns) == FEATURE_NAMES


def test_missing_column_is_rejected():
    df = pd.DataFrame(
        np.zeros((2, len(FEATURE_NAMES))),
        columns=FEATURE_NAMES,
    ).drop(columns=["Amount"])

    with pytest.raises(CSVValidationError, match="Missing columns"):
        validate_csv(df.to_csv(index=False).encode())


def test_additional_column_is_rejected():
    df = pd.DataFrame(
        np.zeros((2, len(FEATURE_NAMES))),
        columns=FEATURE_NAMES,
    )
    df["Extra"] = 1

    with pytest.raises(CSVValidationError, match="Unexpected columns"):
        validate_csv(df.to_csv(index=False).encode())


def test_duplicate_column_is_rejected():
    content = (
        "Time,Time," + ",".join(FEATURE_NAMES[1:]) + "\n"
        + ",".join(["0"] * 30)
    ).encode()

    with pytest.raises(CSVValidationError, match="Duplicate"):
        validate_csv(content)


def test_non_numeric_value_is_rejected():
    df = pd.DataFrame(
        np.zeros((2, len(FEATURE_NAMES))),
        columns=FEATURE_NAMES,
    )
    df.loc[0, "Amount"] = "invalid"

    with pytest.raises(CSVValidationError, match="numeric"):
        validate_csv(df.to_csv(index=False).encode())


def test_missing_value_is_rejected():
    df = pd.DataFrame(
        np.zeros((2, len(FEATURE_NAMES))),
        columns=FEATURE_NAMES,
    )
    df.loc[0, "Amount"] = np.nan

    with pytest.raises(CSVValidationError, match="Missing values"):
        validate_csv(df.to_csv(index=False).encode())


def test_infinite_value_is_rejected():
    df = pd.DataFrame(
        np.zeros((2, len(FEATURE_NAMES))),
        columns=FEATURE_NAMES,
    )
    df.loc[0, "Amount"] = np.inf

    with pytest.raises(CSVValidationError, match="Infinite"):
        validate_csv(df.to_csv(index=False).encode())


def test_empty_file_is_rejected():
    with pytest.raises(CSVValidationError):
        validate_csv(b"")


def test_file_size_limit_is_enforced(monkeypatch):
    from app.services import csv_service

    monkeypatch.setattr(
        csv_service.settings,
        "max_upload_size",
        10,
    )

    with pytest.raises(CSVValidationError, match="50 MB"):
        validate_csv(b"x" * 11)
