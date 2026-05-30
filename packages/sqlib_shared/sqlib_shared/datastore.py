"""Data-source metadata store (E1-2).

Mirrors ``jobstore`` / ``modelstore``: Redis-backed for the scaffold, swap for a
SQLAlchemy repository in production. Holds the lightweight, queryable rows the
frontend "数据管理" screen lists (universe / freq / range / health / last update).
The heavy bytes live as qlib ``.bin`` files in the Data Lake, not here.
"""

from __future__ import annotations

from typing import Optional

import redis

from . import settings
from .schemas import DataSource, HealthLevel

_redis: redis.Redis | None = None
_KEY = "sqlib:datasource:{id}"
_INDEX = "sqlib:datasources"


def _client() -> redis.Redis:
    global _redis
    if _redis is None:
        _redis = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)
    return _redis


def save(ds: DataSource) -> DataSource:
    r = _client()
    r.set(_KEY.format(id=ds.id), ds.model_dump_json())
    r.zadd(_INDEX, {ds.id: 0})
    return ds


def get(ds_id: str) -> Optional[DataSource]:
    raw = _client().get(_KEY.format(id=ds_id))
    return DataSource.model_validate_json(raw) if raw else None


def list_sources() -> list[DataSource]:
    ids = _client().zrange(_INDEX, 0, -1)
    out: list[DataSource] = []
    for sid in ids:
        ds = get(sid)
        if ds:
            out.append(ds)
    return out


def update_health(
    ds_id: str,
    health: HealthLevel,
    *,
    gaps: Optional[int] = None,
    instruments: Optional[int] = None,
) -> Optional[DataSource]:
    ds = get(ds_id)
    if ds is None:
        return None
    from datetime import datetime

    ds.health = health
    if gaps is not None:
        ds.gaps = gaps
    if instruments is not None:
        ds.instruments = instruments
    ds.last_update = datetime.utcnow()
    return save(ds)
