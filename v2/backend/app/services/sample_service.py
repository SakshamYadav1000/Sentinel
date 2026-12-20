
from pathlib import Path

import pandas as pd

from app.services.csv_service import validate_csv


SAMPLE_DATA_PATH = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "sample_transactions.csv"
)


def load_sample_transactions() -> pd.DataFrame:
    if not SAMPLE_DATA_PATH.is_file():
        raise FileNotFoundError("Built-in sample dataset is unavailable.")

    file_content = SAMPLE_DATA_PATH.read_bytes()

    return validate_csv(file_content)
