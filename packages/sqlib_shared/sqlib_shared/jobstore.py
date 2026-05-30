"""Job state store (E0-4 / E4-3).

The API process and the worker process are separate, so job state must live in
shared storage. Production target is PostgreSQL (see DATABASE_URL); for the
scaffold we use Redis hashes so the end-to-end flow runs with one dependency.

Swap ``_client`` / the get/save bodies for a SQLAlchemy repository without
changing call sites.
"""

from __future__ import annotations

from typing import Optional

import redis

from . import settings
from .schemas import Job, JobStatus, TrainMetric

_redis: redis.Redis | None = None
_KEY = "sqlib:job:{id}"
_INDEX = "sqlib:jobs"  # sorted set by created_at for listing


def _client() -> redis.Redis:
    global _redis
    if _redis is None:
        _redis = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)
    return _redis


def save(job: Job) -> Job:
    r = _client()
    r.set(_KEY.format(id=job.id), job.model_dump_json())
    r.zadd(_INDEX, {job.id: job.created_at.timestamp()})
    return job


def get(job_id: str) -> Optional[Job]:
    raw = _client().get(_KEY.format(id=job_id))
    return Job.model_validate_json(raw) if raw else None


def list_jobs(limit: int = 100) -> list[Job]:
    ids = _client().zrevrange(_INDEX, 0, limit - 1)
    out: list[Job] = []
    for jid in ids:
        job = get(jid)
        if job:
            out.append(job)
    return out


def update_status(
    job_id: str,
    status: JobStatus,
    *,
    gpu_id: Optional[int] = None,
    error: Optional[str] = None,
    model: Optional[str] = None,
) -> Optional[Job]:
    job = get(job_id)
    if job is None:
        return None
    job.status = status
    if gpu_id is not None:
        job.gpu_id = gpu_id
    if error is not None:
        job.error = error
    if model is not None:
        job.model = model
    from datetime import datetime

    job.updated_at = datetime.utcnow()
    return save(job)


def append_metric(job_id: str, metric: TrainMetric, total_epochs: int) -> Optional[Job]:
    job = get(job_id)
    if job is None:
        return None
    job.metrics.append(metric)
    job.epoch = metric.epoch
    job.total_epochs = total_epochs
    job.progress = min(1.0, metric.epoch / max(1, total_epochs))
    return save(job)


def is_stop_requested(job_id: str) -> bool:
    """Cooperative cancellation flag set by the stop endpoint."""
    return _client().get(f"sqlib:job:{job_id}:stop") == "1"


def request_stop(job_id: str) -> None:
    _client().set(f"sqlib:job:{job_id}:stop", "1", ex=60 * 60)
