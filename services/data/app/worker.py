"""CPU worker entrypoint for the Data Service.

    celery -A app.worker.celery_app worker -Q cpu -c 2 --loglevel=info
"""

from sqlib_shared.celery_app import celery_app  # noqa: F401  (Celery -A target)

from . import tasks  # noqa: F401  (registers data.sync)
