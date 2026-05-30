// Mirrors sqlib_shared.schemas. In CI these are generated from the gateway's
// OpenAPI (E0-3); hand-written here for the scaffold.

export type JobStatus = "queued" | "running" | "completed" | "failed" | "stopped";
export type ModelStage = "none" | "staging" | "prod" | "archived";
export type HealthLevel = "healthy" | "stale" | "warning" | "error";

export interface TrainMetric {
  epoch: number;
  loss: number;
  val_metric?: number | null;
  ts: string;
}

export interface Job {
  id: string;
  name: string;
  status: JobStatus;
  progress: number;
  gpu_id?: number | null;
  model?: string | null;
  epoch?: number | null;
  total_epochs?: number | null;
  metrics: TrainMetric[];
  error?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ModelMeta {
  id: string;
  name: string;
  type: string;
  stage: ModelStage;
  version: number;
  sharpe?: number | null;
  ic?: number | null;
  annual_return?: number | null;
  train_job_id?: string | null;
  created_at: string;
}

export interface DataSource {
  id: string;
  name: string;
  universe: string;
  freq: string;
  start: string;
  end: string;
  instruments: number;
  gaps: number;
  health: HealthLevel;
  last_update?: string | null;
}

export interface Factor {
  id: string;
  name: string;
  expression: string;
  dataset: string;
  ic?: number | null;
  rank_ic?: number | null;
  ir?: number | null;
  monthly_ic: number[];
}

export interface Gpu {
  gpu_id: number;
  name: string;
  util: number;
  mem_used: number;
  mem_total: number;
  job_id?: string | null;
}

export interface WsEvent {
  topic: string;
  type: "progress" | "status" | "log" | "gpu";
  data: Record<string, any>;
  ts: string;
}
