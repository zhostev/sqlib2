"""Training Celery task (E4-1, E4-3, E4-5).

Routed to the ``gpu`` queue so only GPU workers pick it up. Lifecycle:

    queued -> (acquire GPU) -> running -> [emit per-epoch progress] -> completed
                                       \-> StopTraining -> stopped
                                       \-> Exception   -> failed

Registers the trained model with the Model Service on success.
"""

from __future__ import annotations

import os
import traceback

from sqlib_shared import jobstore, progress
from sqlib_shared.celery_app import celery_app
from sqlib_shared.schemas import JobStatus

from . import gpu
from .adapters import qrun
from .adapters.callbacks import StopTraining, make_emitter


def _register_model(job_id: str, recorder, result: dict) -> None:
    """Hand the artifact to the Model Service (E3-1).

    Kept as a thin HTTP call so Training stays decoupled from the registry impl.
    """
    import httpx

    model_api = os.environ.get("MODEL_SERVICE_URL", "http://model:8000")
    job = jobstore.get(job_id)
    try:
        httpx.post(
            f"{model_api}/internal/models",
            json={
                "name": job.name if job else job_id,
                "type": result.get("model_type", "unknown"),
                "train_job_id": job_id,
                "recorder_id": result.get("recorder_id"),
            },
            timeout=10,
        )
    except Exception:  # registration is best-effort; don't fail the whole job
        traceback.print_exc()


@celery_app.task(bind=True, name="training.run", queue="gpu")
def run_training(self, job_id: str, qrun_yaml: str, required_mem_gb: float = 8.0):
    # --- acquire a GPU or re-queue -----------------------------------------
    gpu_id = gpu.acquire(required_mem_gb)
    if gpu_id is None:
        # nothing fits right now — retry shortly (keeps the job 'queued')
        raise self.retry(countdown=15, max_retries=240)
    gpu.bind(gpu_id, job_id)
    os.environ["CUDA_VISIBLE_DEVICES"] = str(gpu_id)

    jobstore.update_status(job_id, JobStatus.RUNNING, gpu_id=gpu_id)
    progress.publish(f"training:{job_id}", "status",
                     {"status": "running", "gpu_id": gpu_id})

    total_epochs = qrun.parse_total_epochs(__import__("yaml").safe_load(qrun_yaml))
    emit = make_emitter(job_id, total_epochs)

    try:
        result = qrun.run_qrun(
            qrun_yaml,
            job_id=job_id,
            emit=emit,
            on_model=lambda model, recorder: _register_model(job_id, recorder, {
                "model_type": type(model).__name__,
                "recorder_id": recorder.id,
            }),
        )
        jobstore.update_status(job_id, JobStatus.COMPLETED, model=result.get("model_type"))
        progress.publish(f"training:{job_id}", "status", {"status": "completed"})
        return result

    except StopTraining:
        jobstore.update_status(job_id, JobStatus.STOPPED)
        progress.publish(f"training:{job_id}", "status", {"status": "stopped"})
        return {"stopped": True}

    except Exception as exc:  # noqa: BLE001
        err = "".join(traceback.format_exception(type(exc), exc, exc.__traceback__))
        jobstore.update_status(job_id, JobStatus.FAILED, error=str(exc))
        progress.publish(f"training:{job_id}", "log", {"line": err[-2000:]})
        progress.publish(f"training:{job_id}", "status", {"status": "failed"})
        raise

    finally:
        gpu.release(gpu_id)
