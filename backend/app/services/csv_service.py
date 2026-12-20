
from io import BytesIO

import numpy as np
import pandas as pd
import csv

from app.core.config import settings
from app.ml.model_service import FEATURE_NAMES


class CSVValidationError(ValueError):
    pass


def validate_csv(file_content: bytes) -> pd.DataFrame:
    """Validate and normalize an uploaded transaction CSV."""

    if not file_content:
        raise CSVValidationError("The uploaded CSV is empty.")

    if len(file_content) > settings.max_upload_size:
        raise CSVValidationError("File exceeds the 50 MB upload limit.")

    try:
        header_reader = csv.reader(
            BytesIO(file_content).read().decode("utf-8-sig").splitlines()
        )
        original_headers = next(header_reader)
    except (UnicodeDecodeError, csv.Error,StopIteration):
        raise CSVValidationError("Unable to read the CSV header.")

    if len(original_headers) != len(set(original_headers)):
        raise CSVValidationError("Duplicate column names are not allowed.")
    
    
    try:
        df = pd.read_csv(BytesIO(file_content))
    except (pd.errors.ParserError, UnicodeDecodeError, ValueError):
        raise CSVValidationError("Unable to parse the uploaded CSV.")

    if df.empty:
        raise CSVValidationError("The CSV contains no transactions.")

    if len(df) > settings.max_upload_rows:
        raise CSVValidationError("CSV exceeds the 100,000 transaction limit.")

    if df.columns.duplicated().any():
        raise CSVValidationError("Duplicate column names are not allowed.")

    uploaded_columns = set(df.columns)
    expected_columns = set(FEATURE_NAMES)

    missing = expected_columns - uploaded_columns
    additional = uploaded_columns - expected_columns

    if missing or additional:
        details = []

        if missing:
            details.append(f"Missing columns: {sorted(missing)}")

        if additional:
            details.append(f"Unexpected columns: {sorted(additional)}")

        raise CSVValidationError("; ".join(details))

    df = df[FEATURE_NAMES]

    try:
        df = df.apply(pd.to_numeric, errors="raise")
    except (ValueError, TypeError):
        raise CSVValidationError("All transaction features must be numeric.")

    if df.isna().any().any():
        raise CSVValidationError("Missing values are not allowed.")

    values = df.to_numpy(dtype=np.float64)

    if not np.isfinite(values).all():
        raise CSVValidationError("Infinite values are not allowed.")

    return df.astype(np.float64)
