"""Training Service API (E4-3, E4-4).

REST for submit / list / control; WebSocket for live per-epoch progress.
Mounted behind the gateway in production; runs standalone for local dev.
"""

from __future__ import annotations

import asyncio
import uuid

import redis.asyncio as aioredis
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect

from sqlib_shared import jobstore, progress, settings
from sqlib_shared.schemas import Job, JobCreate, JobStatus

from . import gpu
from .tasks import run_training

app = FastAPI(title="SQLib Training Service", version="0.1.0")


# --------------------------------------------------------------------------- #
# REST
# --------------------------------------------------------------------------- #
@app.post("/api/training/jobs", response_model=Job)
def submit_job(body: JobCreate) -> Job:
    job = Job(id=uuid.uuid4().hex[:12], name=body.name, status=JobStatus.QUEUED)
    jobstore.save(job)
    run_training.apply_async(
        args=[job.id, body.qrun_yaml],
        kwargs={"required_mem_gb": 8.0 * max(1, body.gpu_count)},
        priority=body.priority,
    )
    return job


@app.get("/api/training/jobs", response_model=list[Job])
def list_jobs() -> list[Job]:
    return jobstore.list_jobs()


@app.get("/api/training/jobs/{job_id}", response_model=Job)
def get_job(job_id: str) -> Job:
    job = jobstore.get(job_id)
    if job is None:
        raise HTTPException(404, "job not found")
    return job


@app.delete("/api/training/jobs/{job_id}", response_model=Job)
def stop_job(job_id: str) -> Job:
    job = jobstore.get(job_id)
    if job is None:
        raise HTTPException(404, "job not found")
    jobstore.request_stop(job_id)  # cooperative; worker raises StopTraining
    return job


@app.get("/api/gpu")
def gpu_status() -> list[dict]:
    return [
        {
            "gpu_id": g.gpu_id,
            "name": g.name,
            "util": g.util,
            "mem_used": g.mem_used,
            "mem_total": g.mem_total,
            "job_id": g.job_id,
        }
        for g in gpu.snapshot()
    ]


# --------------------------------------------------------------------------- #
# WebSocket — live training progress (E4-4)
# --------------------------------------------------------------------------- #
@app.websocket("/ws/training/{job_id}")
async def ws_training(ws: WebSocket, job_id: str) -> None:
    await ws.accept()
    topic = f"training:{job_id}"

    # 1) replay recent buffered events so a (re)connecting client catches up
    for event in progress.replay(topic):
        await ws.send_json(event)

    # 2) live subscribe
    r = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
    pubsub = r.pubsub()
    await pubsub.subscribe(progress.channel(topic))
    try:
        while True:
            msg = await pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
            if msg and msg.get("data"):
                await ws.send_text(msg["data"])
            else:
                await asyncio.sleep(0.05)
    except WebSocketDisconnect:
        pass
    finally:
        await pubsub.unsubscribe(progress.channel(topic))
        await r.aclose()


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "training"}
