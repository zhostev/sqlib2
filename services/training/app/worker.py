"""GPU worker entrypoint helpers.

Run the Celery worker on the GPU queue:

    celery -A app.worker.celery_app worker -Q gpu -c 1 --loglevel=info

Alongside it, a heartbeat loop reports each visible card's util/memory to the
GPU pool (gpu.py) so the scheduler and the frontend widget see live state.
Start the heartbeat with:  python -m app.worker
"""

from __future__ import annotations

import time

from sqlib_shared.celery_app import celery_app  # noqa: F401  (Celery -A target)

from . import gpu
from . import tasks  # noqa: F401  (registers training.run)


def _read_cards() -> list[gpu.GpuState]:
    """Read NVIDIA cards via pynvml; fall back to a single fake card for dev."""
    try:
        import pynvml

        pynvml.nvmlInit()
        out: list[gpu.GpuState] = []
        for i in range(pynvml.nvmlDeviceGetCount()):
            h = pynvml.nvmlDeviceGetHandleByIndex(i)
            mem = pynvml.nvmlDeviceGetMemoryInfo(h)
            util = pynvml.nvmlDeviceGetUtilizationRates(h)
            name = pynvml.nvmlDeviceGetName(h)
            existing = {g.gpu_id: g.job_id for g in gpu.snapshot()}
            out.append(
                gpu.GpuState(
                    gpu_id=i,
                    name=name if isinstance(name, str) else name.decode(),
                    util=float(util.gpu),
                    mem_used=mem.used / 1e9,
                    mem_total=mem.total / 1e9,
                    job_id=existing.get(i),
                )
            )
        return out
    except Exception:
        # dev fallback: one fake 24GB card so the end-to-end flow runs CPU-only
        existing = {g.gpu_id: g.job_id for g in gpu.snapshot()}
        return [gpu.GpuState(0, "FakeGPU-dev", 0.0, 0.0, 24.0, existing.get(0))]


def heartbeat(interval: float = 5.0) -> None:
    while True:
        for state in _read_cards():
            gpu.report(state)
        time.sleep(interval)


if __name__ == "__main__":
    heartbeat()
