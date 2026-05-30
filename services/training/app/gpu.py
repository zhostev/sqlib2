"""GPU pool tracking & scheduling (E4-5).

Each GPU worker reports its cards' utilization / memory / current job to Redis on
a heartbeat. The scheduler picks a card by best-fit free memory. The frontend
sidebar GPU widget reads ``snapshot()`` via the gateway.

This is a single-pool implementation suitable for P1. At scale this is replaced
by Kubernetes + Volcano/KubeRay gang scheduling (see the architecture doc).
"""

from __future__ import annotations

import json
from dataclasses import asdict, dataclass
from typing import Optional

import redis

from sqlib_shared import settings

_redis = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)
_GPU_KEY = "sqlib:gpu"  # hash: field=gpu_id, value=json(GpuState)
_HEARTBEAT_TTL = 30  # seconds; cards not refreshed within TTL are considered gone


@dataclass
class GpuState:
    gpu_id: int
    name: str
    util: float  # 0..100
    mem_used: float  # GB
    mem_total: float  # GB
    job_id: Optional[str] = None

    @property
    def mem_free(self) -> float:
        return max(0.0, self.mem_total - self.mem_used)


def report(state: GpuState) -> None:
    """Worker heartbeat: publish a card's current state."""
    _redis.hset(_GPU_KEY, str(state.gpu_id), json.dumps(asdict(state)))
    _redis.expire(_GPU_KEY, _HEARTBEAT_TTL)


def snapshot() -> list[GpuState]:
    raw = _redis.hgetall(_GPU_KEY)
    return [GpuState(**json.loads(v)) for v in raw.values()]


def acquire(required_mem_gb: float = 8.0) -> Optional[int]:
    """Best-fit: smallest free-memory card that still fits the job.

    Returns a gpu_id to bind, or None if nothing fits right now (caller re-queues).
    """
    candidates = [g for g in snapshot() if g.job_id is None and g.mem_free >= required_mem_gb]
    if not candidates:
        return None
    chosen = min(candidates, key=lambda g: g.mem_free)  # tightest fit -> less fragmentation
    chosen.job_id = "__reserving__"
    report(chosen)
    return chosen.gpu_id


def bind(gpu_id: int, job_id: str) -> None:
    raw = _redis.hget(_GPU_KEY, str(gpu_id))
    if raw:
        state = GpuState(**json.loads(raw))
        state.job_id = job_id
        report(state)


def release(gpu_id: int) -> None:
    raw = _redis.hget(_GPU_KEY, str(gpu_id))
    if raw:
        state = GpuState(**json.loads(raw))
        state.job_id = None
        report(state)
