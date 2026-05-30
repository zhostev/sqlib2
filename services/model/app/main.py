"""Model Service API (E3-2, E3-3).

Owns the Model Zoo: lists/details for the frontend "模型管理" screen, stage
transitions, version comparison, and the internal registration endpoint that the
Training Service calls after a successful run.
"""

from __future__ import annotations

import uuid

from fastapi import FastAPI, HTTPException

from sqlib_shared import modelstore
from sqlib_shared.schemas import (
    ModelCompare,
    ModelMeta,
    ModelRegister,
    ModelStage,
)

from . import registry

app = FastAPI(title="SQLib Model Service", version="0.1.0")

_METRIC_FIELDS = ("sharpe", "ic", "annual_return")


# --------------------------------------------------------------------------- #
# Public — Model Zoo
# --------------------------------------------------------------------------- #
@app.get("/api/models", response_model=list[ModelMeta])
def list_models() -> list[ModelMeta]:
    return modelstore.list_models()


@app.get("/api/models/compare", response_model=ModelCompare)
def compare(base_id: str, other_id: str) -> ModelCompare:
    # declared before /api/models/{model_id} so "compare" isn't matched as an id
    base = modelstore.get(base_id)
    other = modelstore.get(other_id)
    if base is None or other is None:
        raise HTTPException(404, "model not found")
    deltas: dict[str, float | None] = {}
    for f in _METRIC_FIELDS:
        b, o = getattr(base, f), getattr(other, f)
        deltas[f] = (o - b) if (b is not None and o is not None) else None
    return ModelCompare(base=base, other=other, deltas=deltas)


@app.get("/api/models/{model_id}", response_model=ModelMeta)
def get_model(model_id: str) -> ModelMeta:
    m = modelstore.get(model_id)
    if m is None:
        raise HTTPException(404, "model not found")
    return m


@app.post("/api/models/{model_id}/stage", response_model=ModelMeta)
def set_stage(model_id: str, stage: ModelStage) -> ModelMeta:
    """Promote/demote a model. Promoting to prod archives the previous prod sibling."""
    m = modelstore.get(model_id)
    if m is None:
        raise HTTPException(404, "model not found")
    if m.recorder_id and stage in (ModelStage.STAGING, ModelStage.PROD):
        registry.promote(m.name, m.recorder_id, stage.value)
    updated = modelstore.set_stage(model_id, stage)
    return updated  # type: ignore[return-value]


# --------------------------------------------------------------------------- #
# Internal — registration from Training Service (E3-1)
# --------------------------------------------------------------------------- #
@app.post("/internal/models", response_model=ModelMeta)
def register(body: ModelRegister) -> ModelMeta:
    run = registry.fetch_run(body.recorder_id) if body.recorder_id else {}
    metrics = {**run.get("metrics", {}), **body.metrics}
    model = ModelMeta(
        id=uuid.uuid4().hex[:12],
        name=body.name,
        type=body.type,
        version=modelstore.next_version(body.name),
        stage=ModelStage.STAGING,  # new runs land in staging
        sharpe=metrics.get("sharpe"),
        ic=metrics.get("ic"),
        annual_return=metrics.get("annual_return"),
        train_job_id=body.train_job_id,
        recorder_id=body.recorder_id,
        artifact_uri=run.get("artifact_uri"),
        data_version=body.data_version,
        config_hash=body.config_hash,
    )
    return modelstore.save(model)


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "model"}
