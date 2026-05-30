"""Shared runtime config, read from env (E0)."""

from __future__ import annotations

import os


def _env(key: str, default: str) -> str:
    return os.environ.get(key, default)


REDIS_URL: str = _env("REDIS_URL", "redis://localhost:6379/0")
CELERY_BROKER_URL: str = _env("CELERY_BROKER_URL", REDIS_URL)
CELERY_RESULT_BACKEND: str = _env("CELERY_RESULT_BACKEND", REDIS_URL)

DATABASE_URL: str = _env(
    "DATABASE_URL", "postgresql+psycopg://sqlib:sqlib@localhost:5432/sqlib"
)
MLFLOW_TRACKING_URI: str = _env("MLFLOW_TRACKING_URI", "http://localhost:5000")

# qlib data root, shared (read-only) between data-service and gpu workers.
QLIB_PROVIDER_URI: str = _env("QLIB_PROVIDER_URI", "/data/qlib_cn_1d")
QLIB_REGION: str = _env("QLIB_REGION", "cn")

# Redis pub/sub channel prefix for live progress fan-out to the WS hub.
PROGRESS_CHANNEL_PREFIX: str = _env("PROGRESS_CHANNEL_PREFIX", "sqlib.progress")
