"""Live progress fan-out (E0-4).

Workers don't talk to WebSocket clients directly. Instead they publish events to
a Redis pub/sub channel; the gateway's WebSocket hub subscribes and forwards to
browsers. This keeps workers stateless and lets any number of gateway replicas
fan events out.

    worker  --publish-->  redis channel "sqlib.progress.training:<id>"
    gateway --subscribe-->  browser WebSocket

The last event per topic is also cached (LPUSH/LTRIM) so a client that connects
or reconnects can be replayed the most recent state.
"""

from __future__ import annotations

import json
from typing import Any

import redis

from . import settings
from .schemas import WsEvent

_redis: redis.Redis | None = None
_REPLAY_KEY = "{prefix}:replay:{topic}"
_REPLAY_LEN = 50  # keep last N events per topic for reconnect replay


def _client() -> redis.Redis:
    global _redis
    if _redis is None:
        _redis = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)
    return _redis


def _channel(topic: str) -> str:
    return f"{settings.PROGRESS_CHANNEL_PREFIX}.{topic}"


def publish(topic: str, type_: str, data: dict[str, Any]) -> None:
    """Publish a live event and append it to the per-topic replay buffer."""
    event = WsEvent(topic=topic, type=type_, data=data)
    payload = event.model_dump_json()
    r = _client()
    r.publish(_channel(topic), payload)
    key = _REPLAY_KEY.format(prefix=settings.PROGRESS_CHANNEL_PREFIX, topic=topic)
    pipe = r.pipeline()
    pipe.lpush(key, payload)
    pipe.ltrim(key, 0, _REPLAY_LEN - 1)
    pipe.expire(key, 60 * 60 * 6)  # 6h TTL
    pipe.execute()


def replay(topic: str) -> list[dict[str, Any]]:
    """Return the recent buffered events for a topic, oldest first."""
    key = _REPLAY_KEY.format(prefix=settings.PROGRESS_CHANNEL_PREFIX, topic=topic)
    items = _client().lrange(key, 0, _REPLAY_LEN - 1)
    return [json.loads(x) for x in reversed(items)]


def channel(topic: str) -> str:
    """Public accessor used by the gateway's subscriber."""
    return _channel(topic)
