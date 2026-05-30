"""Training callback hooks (E4-2) — the core "research lib -> online service" graft.

qlib's trainers run to completion before returning, so to stream per-epoch loss
to the frontend we inject callbacks. We do this WITHOUT editing qlib source:

  * tree models (LightGBM/XGBoost): pass a native ``callbacks=[...]`` into the
    underlying booster via qlib model's ``fit`` kwargs.
  * neural models (LSTM/GATs/TFT via pytorch): subclass the qlib model and wrap
    its per-epoch loop, or monkey-patch its logger hook, emitting one sample per
    epoch.

Every callback funnels into ``emit(metric)``, which:
  1. appends the metric to the job store (for reconnect/replay), and
  2. publishes a live "progress" event to Redis -> WS hub -> browser.

Cooperative cancellation: each emit checks ``is_stop_requested`` and raises
``StopTraining`` so a Stop button truly interrupts the worker.
"""

from __future__ import annotations

from typing import Callable

from sqlib_shared import jobstore, progress
from sqlib_shared.schemas import TrainMetric


class StopTraining(Exception):
    """Raised inside a training loop when the user requested a stop."""


def make_emitter(job_id: str, total_epochs: int) -> Callable[[int, float, float | None], None]:
    """Return an ``emit(epoch, loss, val_metric)`` closure bound to a job."""

    def emit(epoch: int, loss: float, val_metric: float | None = None) -> None:
        if jobstore.is_stop_requested(job_id):
            raise StopTraining(f"job {job_id} stop requested")
        metric = TrainMetric(epoch=epoch, loss=float(loss), val_metric=val_metric)
        jobstore.append_metric(job_id, metric, total_epochs)
        progress.publish(
            f"training:{job_id}",
            "progress",
            {
                "epoch": epoch,
                "total_epochs": total_epochs,
                "loss": metric.loss,
                "val_metric": metric.val_metric,
                "progress": min(1.0, epoch / max(1, total_epochs)),
            },
        )

    return emit


# --------------------------------------------------------------------------- #
# LightGBM / XGBoost native callback
# --------------------------------------------------------------------------- #
def lightgbm_callback(emit: Callable[[int, float, float | None], None]):
    """A LightGBM ``callbacks=`` entry that reports validation loss per round.

    Usage (in the qrun adapter):
        model.fit(dataset, callbacks=[lightgbm_callback(emit)])
    qlib's LGBModel forwards **kwargs into ``lgb.train``.
    """

    def _cb(env) -> None:  # env: lightgbm.callback.CallbackEnv
        loss = env.evaluation_result_list[0][2] if env.evaluation_result_list else float("nan")
        emit(env.iteration + 1, loss, None)

    _cb.order = 10  # run after metric eval
    return _cb


# --------------------------------------------------------------------------- #
# PyTorch per-epoch hook (LSTM / GATs / TFT ...)
# --------------------------------------------------------------------------- #
def wrap_pytorch_model(model, emit: Callable[[int, float, float | None], None]):
    """Monkey-patch a qlib pytorch model so each epoch reports its loss.

    qlib pytorch models expose a ``train_epoch`` (or similar) method inside
    ``fit``. We wrap it to emit after each epoch. The exact attribute name varies
    by model; ``_EPOCH_METHODS`` lists the known ones. Falls back to a no-op wrap
    (training still runs, just without live curve) if none match — log a warning.
    """
    _EPOCH_METHODS = ("train_epoch", "_train_epoch", "fit_epoch")
    state = {"epoch": 0}

    for name in _EPOCH_METHODS:
        original = getattr(model, name, None)
        if original is None or not callable(original):
            continue

        def patched(*args, _orig=original, **kwargs):
            result = _orig(*args, **kwargs)
            state["epoch"] += 1
            # qlib epoch methods commonly return the mean train loss
            loss = float(result) if isinstance(result, (int, float)) else float("nan")
            emit(state["epoch"], loss, None)
            return result

        setattr(model, name, patched)
        return model

    # No known hook found — training proceeds, but without a live loss curve.
    import logging

    logging.getLogger(__name__).warning(
        "no epoch hook found on %s; live loss curve disabled for this model type",
        type(model).__name__,
    )
    return model
