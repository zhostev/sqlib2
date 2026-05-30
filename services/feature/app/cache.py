"""IC-result cache (E2-4).

IC computation is expensive (cross-sectional corr over years), so results are
cached in Redis keyed by (expression, universe, range). A data sync invalidates
the universe's entries — the Data Service's sync task can POST
``/internal/invalidate`` here, or the gateway can fan the event out.
"""

from __future__ import annotations

import hashlib
import json
from typing import Optional

import redis

from sqlib_shared import settings

_redis = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)
_KEY = "sqlib:ic:{universe}:{h}"
_TTL = 60 * 60 * 12  # 12h


def _hash(expression: str, start: str, end: str) -> str:
    raw = f"{expression}|{start}|{end}"
    return hashlib.sha1(raw.encode()).hexdigest()[:16]


def get(expression: str, universe: str, start: str, end: str) -> Optional[dict]:
    raw = _redis.get(_KEY.format(universe=universe, h=_hash(expression, start, end)))
    return json.loads(raw) if raw else None


def put(expression: str, universe: str, start: str, end: str, value: dict) -> None:
    _redis.set(
        _KEY.format(universe=universe, h=_hash(expression, start, end)),
        json.dumps(value),
        ex=_TTL,
    )


def invalidate_universe(universe: str) -> int:
    n = 0
    for k in _redis.scan_iter(f"sqlib:ic:{universe}:*"):
        _redis.delete(k)
        n += 1
    return n
