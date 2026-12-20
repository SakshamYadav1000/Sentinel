
import tempfile
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    app_name: str = "Sentinel"
    app_env: str = "development"
    debug: bool = True

    api_v1_prefix: str = "/api/v1"
    model_path: Path = PROJECT_ROOT / "models" / "fraud_detector.pkl"

    max_upload_size: int = 50 * 1024 * 1024
    max_upload_rows: int = 100_000

    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    result_storage_dir: Path = Path(tempfile.gettempdir()) / "sentinel-results"
    result_retention_seconds: int = 1800
    cleanup_interval_seconds: int = 60


settings = Settings()
