
import os
import time

import pandas as pd
import pytest

from app.core.config import settings
from app.services.result_storage import (
    ResultNotFoundError,
    ResultStorage,
)


@pytest.fixture
def storage(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "result_storage_dir", tmp_path)
    monkeypatch.setattr(settings, "result_retention_seconds", 1800)

    return ResultStorage()


def test_workspace_ids_are_unique(storage):
    first_id = storage.create_workspace()
    second_id = storage.create_workspace()

    assert first_id != second_id
    assert (storage.storage_dir / first_id).is_dir()
    assert (storage.storage_dir / second_id).is_dir()


def test_workspaces_are_isolated(storage):
    first_id = storage.create_workspace()
    second_id = storage.create_workspace()

    first_workspace = storage._get_workspace(first_id)
    second_workspace = storage._get_workspace(second_id)

    assert first_workspace != second_workspace
    assert first_workspace.parent == second_workspace.parent


def test_successful_access_refreshes_retention(storage):
    result_id = storage.create_workspace()
    workspace = storage._get_workspace(result_id)

    results = pd.DataFrame({
        "prediction": [0, 1],
        "fraud_probability": [0.1, 0.9],
    })

    storage.save_results(result_id, results)

    old_timestamp = time.time() - 120
    os.utime(workspace, (old_timestamp, old_timestamp))

    storage.get_file(result_id, "results.csv")

    refreshed_timestamp = workspace.stat().st_mtime

    assert refreshed_timestamp > old_timestamp


def test_cleanup_deletes_expired_workspaces(storage):
    expired_id = storage.create_workspace()
    active_id = storage.create_workspace()

    expired_workspace = storage._get_workspace(expired_id)
    active_workspace = storage._get_workspace(active_id)

    expired_timestamp = time.time() - 3600
    os.utime(
        expired_workspace,
        (expired_timestamp, expired_timestamp),
    )

    deleted_count = storage.cleanup_expired()

    assert deleted_count == 1
    assert not expired_workspace.exists()
    assert active_workspace.exists()


def test_invalid_ids_are_rejected(storage):
    invalid_ids = [
        "../outside",
        "short",
        "a" * 40 + "/../outside",
    ]

    for result_id in invalid_ids:
        with pytest.raises(ResultNotFoundError):
            storage.get_file(result_id, "results.csv")


def test_unsupported_filenames_are_rejected(storage):
    result_id = storage.create_workspace()

    with pytest.raises(ResultNotFoundError):
        storage.get_file(result_id, "../secret.txt")


def test_missing_result_file_is_rejected(storage):
    result_id = storage.create_workspace()

    with pytest.raises(ResultNotFoundError):
        storage.get_file(result_id, "results.csv")
