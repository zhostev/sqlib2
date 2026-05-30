"""Cross-service data contracts (E0-3).

Single source of truth for the shapes that flow between services and to the
frontend. Pydantic models here are exported to OpenAPI and then to TypeScript
types under ``web/types`` by CI.
"""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field


# --------------------------------------------------------------------------- #
# Enums
# --------------------------------------------------------------------------- #
class JobStatus(str, Enum):
    QUEUED = "queued"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    STOPPED = "stopped"


class ModelStage(str, Enum):
    NONE = "none"
    STAGING = "staging"
    PROD = "prod"
    ARCHIVED = "archived"


class HealthLevel(str, Enum):
    HEALTHY = "healthy"
    STALE = "stale"
    WARNING = "warning"
    ERROR = "error"


# --------------------------------------------------------------------------- #
# Training
# --------------------------------------------------------------------------- #
class TrainMetric(BaseModel):
    """One progress sample pushed during training (per epoch / iteration)."""

    epoch: int
    loss: float
    val_metric: Optional[float] = None
    lr: Optional[float] = None
    ts: datetime = Field(default_factory=datetime.utcnow)


class JobCreate(BaseModel):
    """Submit a training job. The body carries a qrun workflow YAML."""

    name: str
    qrun_yaml: str = Field(..., description="qlib qrun workflow config (YAML text)")
    gpu_count: int = 1
    priority: int = Field(0, description="higher = scheduled first")


class Job(BaseModel):
    id: str
    name: str
    status: JobStatus = JobStatus.QUEUED
    progress: float = 0.0  # 0..1
    gpu_id: Optional[int] = None
    model: Optional[str] = None  # e.g. "LightGBM_Alpha158"
    epoch: Optional[int] = None
    total_epochs: Optional[int] = None
    metrics: list[TrainMetric] = Field(default_factory=list)
    error: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


# --------------------------------------------------------------------------- #
# Model registry
# --------------------------------------------------------------------------- #
class ModelMeta(BaseModel):
    id: str
    name: str
    type: str  # LightGBM | LSTM | GATs | ...
    stage: ModelStage = ModelStage.NONE
    version: int = 1
    sharpe: Optional[float] = None
    ic: Optional[float] = None
    annual_return: Optional[float] = None
    train_job_id: Optional[str] = None
    recorder_id: Optional[str] = None  # MLflow run id
    artifact_uri: Optional[str] = None
    data_version: Optional[str] = None
    config_hash: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ModelRegister(BaseModel):
    """Internal payload posted by the Training Service after a successful run."""

    name: str
    type: str
    train_job_id: Optional[str] = None
    recorder_id: Optional[str] = None
    metrics: dict[str, float] = Field(default_factory=dict)
    data_version: Optional[str] = None
    config_hash: Optional[str] = None


class ModelCompare(BaseModel):
    """Metric diff between two model versions."""

    base: ModelMeta
    other: ModelMeta
    deltas: dict[str, Optional[float]]


# --------------------------------------------------------------------------- #
# Data & features
# --------------------------------------------------------------------------- #
class DataSource(BaseModel):
    id: str
    name: str
    universe: str  # csi300 | csi500 | csi1000
    freq: str  # 1d | 1min
    start: str
    end: str
    instruments: int = 0
    gaps: int = 0
    health: HealthLevel = HealthLevel.HEALTHY
    last_update: Optional[datetime] = None


class Factor(BaseModel):
    id: str
    name: str
    expression: str  # qlib expression
    dataset: str  # Alpha158 | Alpha360
    ic: Optional[float] = None
    rank_ic: Optional[float] = None
    ir: Optional[float] = None
    monthly_ic: list[float] = Field(default_factory=list)


# --------------------------------------------------------------------------- #
# Generic WS envelope
# --------------------------------------------------------------------------- #
class WsEvent(BaseModel):
    topic: str  # e.g. "training:<id>" | "gpu"
    type: str  # "progress" | "status" | "log" | "gpu"
    data: dict[str, Any]
    ts: datetime = Field(default_factory=datetime.utcnow)
