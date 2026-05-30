"""MLflow registry wrapper (E3-1).

MLflow is the system of record for heavy artifacts (the pickled qlib model) and
run lineage. This module is the only place that talks to MLflow, so the rest of
the service stays decoupled from it. mlflow is imported lazily so the API process
imports cleanly without it.

The Training Service already saves the model into an MLflow run (see
adapters/qrun.py ``R.save_objects``). Here we read that run's artifact URI and
metrics, and promote the run into MLflow's Model Registry for stage tracking.
"""

from __future__ import annotations

from typing import Optional

from sqlib_shared import settings


def fetch_run(recorder_id: str) -> dict:
    """Read artifact URI + metrics for a finished training run.

    Returns {} if MLflow is unavailable (scaffold/dev) so registration degrades
    gracefully to metadata-only.
    """
    try:
        import mlflow

        mlflow.set_tracking_uri(settings.MLFLOW_TRACKING_URI)
        client = mlflow.tracking.MlflowClient()
        run = client.get_run(recorder_id)
        return {
            "artifact_uri": run.info.artifact_uri,
            "metrics": dict(run.data.metrics),
        }
    except Exception:
        return {}


def promote(name: str, recorder_id: str, stage: str) -> Optional[str]:
    """Register the run's model under ``name`` and move it to ``stage``.

    Returns the MLflow model version string, or None when MLflow is unavailable.
    """
    try:
        import mlflow

        mlflow.set_tracking_uri(settings.MLFLOW_TRACKING_URI)
        model_uri = f"runs:/{recorder_id}/model.pkl"
        mv = mlflow.register_model(model_uri, name)
        client = mlflow.tracking.MlflowClient()
        client.transition_model_version_stage(
            name=name, version=mv.version, stage=stage.capitalize()
        )
        return str(mv.version)
    except Exception:
        return None
