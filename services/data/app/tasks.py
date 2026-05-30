"""Data ingest/sync task (E1-3).

Routed to the ``cpu`` queue. Re-ingests a source (fetch → convert to qlib bin →
refresh health → update metadata) and streams status to ``data:<id>`` so the
frontend shows running → completed, mirroring training progress.

The actual fetch/convert step is provider-specific; the scaffold calls a
placeholder ``_ingest`` that you replace with real qlib ``dump_bin`` logic.
"""

from __future__ import annotations

import os
import traceback

import httpx

from sqlib_shared import datastore, progress
from sqlib_shared.celery_app import celery_app
from sqlib_shared.schemas import HealthLevel

from . import health, provider

FEATURE_SERVICE_URL = os.environ.get("FEATURE_SERVICE_URL", "http://feature:8000")


def _invalidate_feature_cache(universe: str) -> None:
    """Best-effort: tell the Feature Service to drop stale IC results (E2-4)."""
    try:
        httpx.post(
            f"{FEATURE_SERVICE_URL}/internal/invalidate",
            params={"universe": universe},
            timeout=5,
        )
    except Exception:
        pass


def _ingest(ds) -> None:
    """Fetch upstream data and write qlib .bin files.

    Replace with real logic: pull from your market vendor, normalize, then run
    qlib's ``scripts/dump_bin.py`` equivalent into QLIB_PROVIDER_URI. The scaffold
    is a no-op so the end-to-end flow (status + health refresh) runs without a
    live data feed.
    """
    return None


@celery_app.task(bind=True, name="data.sync", queue="cpu")
def sync_source(self, ds_id: str):
    ds = datastore.get(ds_id)
    if ds is None:
        return {"error": "not found"}

    topic = f"data:{ds_id}"
    progress.publish(topic, "status", {"status": "running"})
    try:
        _ingest(ds)

        report = health.check(ds.universe, ds.freq, ds.start, ds.end)
        datastore.update_health(
            ds_id, report.health, gaps=report.gaps, instruments=report.instruments
        )
        provider.invalidate_universe(ds.universe)  # drop stale feature-data cache
        _invalidate_feature_cache(ds.universe)  # drop stale IC results (E2-4)

        progress.publish(
            topic, "status",
            {"status": "completed", "health": report.health.value, "detail": report.detail},
        )
        return {"health": report.health.value, "detail": report.detail}

    except Exception as exc:  # noqa: BLE001
        datastore.update_health(ds_id, HealthLevel.ERROR)
        progress.publish(topic, "log", {"line": traceback.format_exc()[-2000:]})
        progress.publish(topic, "status", {"status": "failed"})
        raise
