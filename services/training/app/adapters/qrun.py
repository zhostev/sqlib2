"""qrun adapter (E4-1) — wrap qlib's workflow into a cancellable, observable run.

Mirrors what ``qrun workflow.yaml`` does, but driven by Python so we can inject
the training callbacks (callbacks.py) and report progress. qlib is imported
lazily inside ``run_qrun`` so this module (and the API process) import cleanly on
machines without qlib installed.
"""

from __future__ import annotations

from typing import Any, Callable

import yaml

from . import callbacks


def parse_total_epochs(cfg: dict[str, Any]) -> int:
    """Best-effort epoch count for progress %, from the model kwargs."""
    model_kwargs = cfg.get("task", {}).get("model", {}).get("kwargs", {})
    for key in ("n_epochs", "num_epochs", "epochs", "max_epoch", "num_boost_round"):
        if key in model_kwargs:
            return int(model_kwargs[key])
    return 100  # sane default for the progress bar


def run_qrun(
    qrun_yaml: str,
    *,
    job_id: str,
    emit: Callable[[int, float, float | None], None],
    on_model,
) -> dict[str, Any]:
    """Execute one qrun config end to end.

    Returns a dict of result metadata (recorder id, metrics) for registration.
    ``on_model(model, recorder)`` is called after training so the caller can hand
    the artifact to the Model Service.
    """
    # Lazy qlib imports — keep the service importable without qlib present.
    import qlib
    from qlib.utils import init_instance_by_config
    from qlib.workflow import R

    from sqlib_shared import settings

    cfg = yaml.safe_load(qrun_yaml)
    qlib_init = cfg.get("qlib_init", {"provider_uri": settings.QLIB_PROVIDER_URI,
                                      "region": settings.QLIB_REGION})
    qlib.init(**qlib_init)

    task = cfg["task"]
    model = init_instance_by_config(task["model"])
    dataset = init_instance_by_config(task["dataset"])

    # --- inject the live-progress callback by model family -------------------
    model_type = type(model).__name__.lower()
    fit_kwargs: dict[str, Any] = {}
    if "lgb" in model_type or "lightgbm" in model_type or "xgb" in model_type:
        fit_kwargs["callbacks"] = [callbacks.lightgbm_callback(emit)]
    else:
        # pytorch family — wrap epoch loop in place
        model = callbacks.wrap_pytorch_model(model, emit)

    experiment = cfg.get("experiment_name", "sqlib_training")
    with R.start(experiment_name=experiment):
        model.fit(dataset, **fit_kwargs)
        R.save_objects(**{"model.pkl": model})
        recorder = R.get_recorder()
        on_model(model, recorder)
        return {
            "recorder_id": recorder.id,
            "experiment": experiment,
            "model_type": type(model).__name__,
        }
