"""Celery base (E0-4).

A single Celery app shared by all services. Tasks are routed to resource-tagged
queues so GPU work lands only on GPU workers:

    worker (cpu): -Q cpu      backtest, data ETL, IC calc
    worker (gpu): -Q gpu      model training / inference
"""

from __future__ import annotations

from celery import Celery
from kombu import Queue

from . import settings

celery_app = Celery(
    "sqlib",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
)

celery_app.conf.update(
    task_acks_late=True,  # re-queue if a worker dies mid-task
    task_reject_on_worker_lost=True,
    worker_prefetch_multiplier=1,  # one long task at a time per gpu worker
    task_track_started=True,
    result_extended=True,
    task_queues=(
        Queue("cpu", routing_key="cpu"),
        Queue("gpu", routing_key="gpu"),
    ),
    task_default_queue="cpu",
    task_default_routing_key="cpu",
)

# Tasks register themselves via @celery_app.task; import side-effects happen in
# each service's worker entrypoint (e.g. services/training/app/tasks.py).
