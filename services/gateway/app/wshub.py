"""Unified WebSocket hub (E5-3).

One browser connection multiplexes many topics. The client authenticates with a
JWT (``?token=``) then sends ``{"subscribe": "training:<id>"}`` /
``{"unsubscribe": ...}`` messages. The hub subscribes to the matching Redis
progress channels and forwards every event, tagged with its topic. On subscribe
it replays the recent buffer so late joiners catch up.

This generalizes the per-service WS endpoints: workers publish to Redis (see
sqlib_shared.progress); the hub is the single fan-out point to browsers, so it
scales horizontally and the frontend needs only one socket.
"""

from __future__ import annotations

import asyncio
import json

import redis.asyncio as aioredis
from fastapi import WebSocket, WebSocketDisconnect

from sqlib_shared import progress, settings

from .auth import decode

# Only allow subscribing to known topic namespaces.
_ALLOWED_PREFIXES = ("training:", "data:", "gpu", "alerts")


def _allowed(topic: str) -> bool:
    return any(topic == p or topic.startswith(p) for p in _ALLOWED_PREFIXES)


async def handle(ws: WebSocket, token: str | None) -> None:
    # auth
    try:
        if not token:
            await ws.close(code=4401)
            return
        decode(token)  # raises on invalid
    except Exception:
        await ws.close(code=4401)
        return

    await ws.accept()
    r = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
    pubsub = r.pubsub()
    subscribed: set[str] = set()

    async def pump() -> None:
        """Forward Redis messages to the browser."""
        while True:
            msg = await pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
            if msg and msg.get("data"):
                await ws.send_text(msg["data"])
            else:
                await asyncio.sleep(0.03)

    pump_task = asyncio.create_task(pump())
    try:
        while True:
            raw = await ws.receive_text()
            try:
                cmd = json.loads(raw)
            except json.JSONDecodeError:
                continue

            if (topic := cmd.get("subscribe")) and _allowed(topic) and topic not in subscribed:
                await pubsub.subscribe(progress.channel(topic))
                subscribed.add(topic)
                for event in progress.replay(topic):  # catch-up replay
                    await ws.send_json(event)

            if (topic := cmd.get("unsubscribe")) and topic in subscribed:
                await pubsub.unsubscribe(progress.channel(topic))
                subscribed.discard(topic)

    except WebSocketDisconnect:
        pass
    finally:
        pump_task.cancel()
        await pubsub.close()
        await r.aclose()
