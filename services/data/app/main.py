"""Data Service API (E1-1..E1-5).

Resident qlib provider; data-source CRUD + health; async sync trigger; an
internal feature-read endpoint consumed by the Feature and Backtest services.
"""

from __future__ import annotations

import uuid

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from sqlib_shared import datastore
from sqlib_shared.schemas import DataSource

from . import health, provider
from .tasks import sync_source

app = FastAPI(title="SQLib Data Service", version="0.1.0")


@app.on_event("startup")
def _warm() -> None:
    # E1-1: init qlib once at startup, best-effort (don't crash if data missing).
    try:
        provider.init()
    except Exception:
        pass


# --------------------------------------------------------------------------- #
# Data sources (E1-2)
# --------------------------------------------------------------------------- #
class DataSourceCreate(BaseModel):
    name: str
    universe: str  # csi300 | csi500 | csi1000
    freq: str = "1d"
    start: str
    end: str


@app.get("/api/data/sources", response_model=list[DataSource])
def list_sources() -> list[DataSource]:
    return datastore.list_sources()


@app.post("/api/data/sources", response_model=DataSource)
def create_source(body: DataSourceCreate) -> DataSource:
    ds = DataSource(
        id=uuid.uuid4().hex[:12],
        name=body.name,
        universe=body.universe,
        freq=body.freq,
        start=body.start,
        end=body.end,
    )
    return datastore.save(ds)


@app.get("/api/data/sources/{ds_id}", response_model=DataSource)
def get_source(ds_id: str) -> DataSource:
    ds = datastore.get(ds_id)
    if ds is None:
        raise HTTPException(404, "data source not found")
    return ds


@app.post("/api/data/sources/{ds_id}/sync")
def sync(ds_id: str) -> dict:
    if datastore.get(ds_id) is None:
        raise HTTPException(404, "data source not found")
    task = sync_source.delay(ds_id)  # async (E1-3); watch ws topic data:<id>
    return {"task_id": task.id, "status": "queued"}


@app.get("/api/data/sources/{ds_id}/health")
def source_health(ds_id: str) -> dict:
    ds = datastore.get(ds_id)
    if ds is None:
        raise HTTPException(404, "data source not found")
    r = health.check(ds.universe, ds.freq, ds.start, ds.end)
    return {
        "health": r.health.value,
        "gaps": r.gaps,
        "instruments": r.instruments,
        "last_update": r.last_update,
        "detail": r.detail,
    }


# --------------------------------------------------------------------------- #
# Internal feature read (E1-5) — used by Feature / Backtest services
# --------------------------------------------------------------------------- #
class FeatureQuery(BaseModel):
    instruments: str  # market name (csi300) or explicit list handled upstream
    fields: list[str]  # qlib expressions, e.g. ["$close", "Ref($close,1)"]
    start: str
    end: str
    freq: str = "day"


@app.post("/internal/features")
def read_features(q: FeatureQuery) -> dict:
    records = provider.features(q.instruments, q.fields, q.start, q.end, q.freq)
    return {"count": len(records), "records": records}


@app.get("/health")
def health_probe() -> dict:
    return {"status": "ok", "service": "data"}
