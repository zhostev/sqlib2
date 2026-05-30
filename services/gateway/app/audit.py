"""Audit log (E5-4).

Records write operations (who / what / when) so platform actions are traceable.
Redis list for the scaffold; production target is a PostgreSQL ``audit`` table.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone

import redis

from sqlib_shared import settings

_redis = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)
_KEY = "sqlib:audit"
_MAX = 5000


def record(user: str, method: str, path: str, status: int) -> None:
    entry = {
        "ts": datetime.now(timezone.utc).isoformat(),
        "user": user,
        "method": method,
        "path": path,
        "status": status,
    }
    pipe = _redis.pipeline()
    pipe.lpush(_KEY, json.dumps(entry))
    pipe.ltrim(_KEY, 0, _MAX - 1)
    pipe.execute()


def tail(limit: int = 100) -> list[dict]:
    return [json.loads(x) for x in _redis.lrange(_KEY, 0, limit - 1)]
