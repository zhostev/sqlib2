"""Model metadata store (E3-2).

Mirrors ``jobstore``: Redis-backed for the scaffold, swap for a SQLAlchemy
repository in production without touching call sites. MLflow holds the heavy
artifacts and run lineage (registry.py); this store holds the lightweight,
queryable Model-Zoo metadata the frontend lists.

Versioning: models are keyed by ``name``; registering the same name again bumps
``version`` and supersedes the previous row as the "latest" for that name.
"""

from __future__ import annotations

from typing import Optional

import redis

from . import settings
from .schemas import ModelMeta, ModelStage

_redis: redis.Redis | None = None
_KEY = "sqlib:model:{id}"
_INDEX = "sqlib:models"  # sorted set by created_at
_NAME_VER = "sqlib:model:ver:{name}"  # latest version counter per name


def _client() -> redis.Redis:
    global _redis
    if _redis is None:
        _redis = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)
    return _redis


def next_version(name: str) -> int:
    return int(_client().incr(_NAME_VER.format(name=name)))


def save(model: ModelMeta) -> ModelMeta:
    r = _client()
    r.set(_KEY.format(id=model.id), model.model_dump_json())
    r.zadd(_INDEX, {model.id: model.created_at.timestamp()})
    return model


def get(model_id: str) -> Optional[ModelMeta]:
    raw = _client().get(_KEY.format(id=model_id))
    return ModelMeta.model_validate_json(raw) if raw else None


def list_models(limit: int = 200) -> list[ModelMeta]:
    ids = _client().zrevrange(_INDEX, 0, limit - 1)
    out: list[ModelMeta] = []
    for mid in ids:
        m = get(mid)
        if m:
            out.append(m)
    return out


def set_stage(model_id: str, stage: ModelStage) -> Optional[ModelMeta]:
    m = get(model_id)
    if m is None:
        return None
    # at most one prod model per name: demote the current prod sibling
    if stage == ModelStage.PROD:
        for sib in list_models():
            if sib.name == m.name and sib.stage == ModelStage.PROD and sib.id != model_id:
                sib.stage = ModelStage.ARCHIVED
                save(sib)
    m.stage = stage
    return save(m)
