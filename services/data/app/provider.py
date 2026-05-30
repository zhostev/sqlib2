"""qlib provider wrapper (E1-1, E1-5).

Wraps qlib's data layer behind a thread-safe, resident interface so the service
calls ``qlib.init`` once at startup (not per request) and serves concurrent
reads. qlib is imported lazily so the module imports cleanly without it.

Feature reads are cached in Redis keyed by (fields, instruments, range, freq) so
repeated factor/IC queries from the Feature and Backtest services hit cache.
"""

from __future__ import annotations

import hashlib
import json
import threading
from typing import Any, Optional

import redis

from sqlib_shared import settings

_redis = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)
_init_lock = threading.Lock()
_initialized = False
_CACHE_KEY = "sqlib:feat:{h}"
_CACHE_TTL = 60 * 60 * 6  # 6h


def init(provider_uri: Optional[str] = None, region: Optional[str] = None) -> None:
    """Initialize qlib once, process-wide. Safe to call repeatedly."""
    global _initialized
    with _init_lock:
        if _initialized:
            return
        import qlib

        qlib.init(
            provider_uri=provider_uri or settings.QLIB_PROVIDER_URI,
            region=region or settings.QLIB_REGION,
        )
        _initialized = True


def _cache_key(fields, instruments, start, end, freq) -> str:
    raw = json.dumps([fields, instruments, start, end, freq], sort_keys=True)
    return _CACHE_KEY.format(h=hashlib.sha1(raw.encode()).hexdigest()[:16])


def features(
    instruments: str | list[str],
    fields: list[str],
    start: str,
    end: str,
    freq: str = "day",
    use_cache: bool = True,
) -> list[dict[str, Any]]:
    """Read features as records. Cached by query signature.

    Returns a list of {datetime, instrument, <field>...} records (JSON-friendly).
    """
    key = _cache_key(fields, instruments, start, end, freq)
    if use_cache:
        cached = _redis.get(key)
        if cached:
            return json.loads(cached)

    init()
    from qlib.data import D

    inst = D.instruments(market=instruments) if isinstance(instruments, str) else instruments
    df = D.features(inst, fields, start_time=start, end_time=end, freq=freq)
    df = df.reset_index()
    df["datetime"] = df["datetime"].astype(str)
    records = df.to_dict(orient="records")

    if use_cache:
        _redis.set(key, json.dumps(records, default=str), ex=_CACHE_TTL)
    return records


def calendar(start: str, end: str, freq: str = "day") -> list[str]:
    init()
    from qlib.data import D

    return [str(d) for d in D.calendar(start_time=start, end_time=end, freq=freq)]


def instruments_count(market: str) -> int:
    init()
    from qlib.data import D

    inst = D.instruments(market=market)
    return len(D.list_instruments(inst, as_list=True))


def invalidate_universe(universe: str) -> None:
    """Drop cached features for a universe after a data sync (E2-4 coupling).

    The scaffold flushes the feature-cache namespace; production scopes by tag.
    """
    for k in _redis.scan_iter("sqlib:feat:*"):
        _redis.delete(k)
