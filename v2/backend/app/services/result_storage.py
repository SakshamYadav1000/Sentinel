
import re
import secrets
import shutil
import time
from pathlib import Path

import pandas as pd

from app.core.config import settings


class ResultNotFoundError(Exception):
    """Raised when a result workspace does not exist or has expired."""


class ResultStorage:
    """Manage isolated, temporary batch-analysis result workspaces."""

    RESULT_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{40,}$")

    def __init__(self) -> None:
        self.storage_dir = settings.result_storage_dir
        self.retention_seconds = settings.result_retention_seconds

        self.storage_dir.mkdir(parents=True, exist_ok=True)

    def create_workspace(self) -> str:
        """Create an isolated workspace with an unpredictable identifier."""

        result_id = secrets.token_urlsafe(32)
        workspace = self.storage_dir / result_id

        workspace.mkdir(mode=0o700)

        return result_id

    def _get_workspace(self, result_id: str) -> Path:
        """Validate an ID and safely resolve its workspace."""

        if not self.RESULT_ID_PATTERN.fullmatch(result_id):
            raise ResultNotFoundError("Analysis result not found.")

        workspace = (self.storage_dir / result_id).resolve()

        if workspace.parent != self.storage_dir.resolve():
            raise ResultNotFoundError("Analysis result not found.")

        if not workspace.is_dir():
            raise ResultNotFoundError("Analysis result not found.")

        return workspace

    def save_results(
        self,
        result_id: str,
        results: pd.DataFrame,
    ) -> None:
        """Save full results and fraud-only results."""

        workspace = self._get_workspace(result_id)

        results.to_csv(workspace / "results.csv", index=False)

        fraud_results = results[results["prediction"] == 1]
        fraud_results.to_csv(
            workspace / "fraud_only.csv",
            index=False,
        )

        self.touch(result_id)

    def get_file(self, result_id: str, filename: str) -> Path:
        """Return an allowed result file and refresh its retention timer."""

        allowed_files = {
            "results.csv",
            "fraud_only.csv",
        }

        if filename not in allowed_files:
            raise ResultNotFoundError("Analysis result not found.")

        workspace = self._get_workspace(result_id)
        file_path = workspace / filename

        if not file_path.is_file():
            raise ResultNotFoundError("Analysis result not found.")

        self.touch(result_id)

        return file_path

    def touch(self, result_id: str) -> None:
        """Refresh the workspace's last successful access timestamp."""

        workspace = self._get_workspace(result_id)
        workspace.touch()

    def cleanup_expired(self) -> int:
        """Delete expired workspaces and return the number removed."""

        current_time = time.time()
        deleted_count = 0

        for workspace in self.storage_dir.iterdir():
            if not workspace.is_dir():
                continue

            try:
                age = current_time - workspace.stat().st_mtime

                if age >= self.retention_seconds:
                    shutil.rmtree(workspace)
                    deleted_count += 1

            except FileNotFoundError:
                continue

        return deleted_count


result_storage = ResultStorage()
