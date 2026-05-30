"""Single-factor IC / IR analysis (E2-2).

Decoupled from qlib's internals: we ask the Data Service for the factor values
and the forward-return label over the universe, then compute the cross-sectional
IC per day in pandas. This keeps the Feature Service free of a qlib data
dependency and reuses the Data Service's cache.

  IC      = mean over days of Pearson corr(factor_t, fwd_return_t) across stocks
  Rank IC = same with Spearman (rank) correlation
  IR      = mean(daily_IC) / std(daily_IC)
  monthly_ic = daily IC averaged per calendar month (for the bar chart)

The forward-return label matches qlib's convention: next-day return
``Ref($close,-2)/Ref($close,-1)-1``.
"""

from __future__ import annotations

import os
from dataclasses import dataclass

import httpx

DATA_SERVICE_URL = os.environ.get("DATA_SERVICE_URL", "http://data:8000")
_LABEL = "Ref($close,-2)/Ref($close,-1)-1"  # next-day return


@dataclass
class ICResult:
    ic: float | None
    rank_ic: float | None
    ir: float | None
    monthly_ic: list[float]
    months: list[str]


def _fetch_records(expression: str, universe: str, start: str, end: str) -> list[dict]:
    resp = httpx.post(
        f"{DATA_SERVICE_URL}/internal/features",
        json={
            "instruments": universe,
            "fields": [expression, _LABEL],
            "start": start,
            "end": end,
            "freq": "day",
        },
        timeout=60,
    )
    resp.raise_for_status()
    return resp.json().get("records", [])


def compute_ic(expression: str, universe: str, start: str, end: str) -> ICResult:
    """Compute IC/IR/monthly-IC. Returns empty metrics if data is unavailable."""
    try:
        records = _fetch_records(expression, universe, start, end)
        if not records:
            return ICResult(None, None, None, [], [])

        import pandas as pd

        df = pd.DataFrame(records)
        cols = [c for c in df.columns if c not in ("datetime", "instrument")]
        factor_col, label_col = cols[0], cols[1]
        df["datetime"] = pd.to_datetime(df["datetime"])
        df = df.dropna(subset=[factor_col, label_col])

        # daily cross-sectional correlations
        daily = df.groupby("datetime").apply(
            lambda g: pd.Series(
                {
                    "ic": g[factor_col].corr(g[label_col], method="pearson"),
                    "rank_ic": g[factor_col].corr(g[label_col], method="spearman"),
                }
            )
        )
        daily = daily.dropna()
        if daily.empty:
            return ICResult(None, None, None, [], [])

        ic = float(daily["ic"].mean())
        rank_ic = float(daily["rank_ic"].mean())
        std = float(daily["ic"].std())
        ir = float(ic / std) if std else None

        monthly = daily["ic"].groupby(daily.index.to_period("M")).mean()
        return ICResult(
            ic=round(ic, 4),
            rank_ic=round(rank_ic, 4),
            ir=round(ir, 4) if ir is not None else None,
            monthly_ic=[round(float(v), 4) for v in monthly.values],
            months=[str(p) for p in monthly.index],
        )
    except Exception:
        return ICResult(None, None, None, [], [])
