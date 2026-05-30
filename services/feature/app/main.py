"""Feature Service API (E2-1..E2-4).

Factor catalog, single-factor IC/IR (cached), and expression validation for the
"特征管理 / Factor Lab" screen.
"""

from __future__ import annotations

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from sqlib_shared.schemas import Factor

from . import analysis, cache, catalog

app = FastAPI(title="SQLib Feature Service", version="0.1.0")

# Default analysis window for catalog IC (overridable per request).
_DEF_START = "2018-01-01"
_DEF_END = "2020-12-31"


@app.get("/api/factors", response_model=list[Factor])
def list_factors(dataset: str | None = None) -> list[Factor]:
    items = catalog.load_catalog()
    if dataset:
        items = [f for f in items if f.dataset == dataset]
    return items


@app.get("/api/factors/{factor_id:path}", response_model=Factor)
def get_factor(
    factor_id: str,
    universe: str = "csi300",
    start: str = _DEF_START,
    end: str = _DEF_END,
) -> Factor:
    """Factor detail with IC/IR + monthly IC (E2-2), cached (E2-4)."""
    factor = catalog.get_factor(factor_id)
    if factor is None:
        raise HTTPException(404, "factor not found")

    cached = cache.get(factor.expression, universe, start, end)
    if cached:
        factor.ic = cached.get("ic")
        factor.rank_ic = cached.get("rank_ic")
        factor.ir = cached.get("ir")
        factor.monthly_ic = cached.get("monthly_ic", [])
        return factor

    res = analysis.compute_ic(factor.expression, universe, start, end)
    factor.ic, factor.rank_ic, factor.ir = res.ic, res.rank_ic, res.ir
    factor.monthly_ic = res.monthly_ic
    cache.put(
        factor.expression, universe, start, end,
        {"ic": res.ic, "rank_ic": res.rank_ic, "ir": res.ir, "monthly_ic": res.monthly_ic},
    )
    return factor


# --------------------------------------------------------------------------- #
# Expression validation (E2-3)
# --------------------------------------------------------------------------- #
class ExprValidate(BaseModel):
    expression: str
    universe: str = "csi300"
    start: str = _DEF_START
    end: str = _DEF_END


@app.post("/api/factors/validate")
def validate_expression(body: ExprValidate) -> dict:
    """Parse-check a custom qlib expression and try a small sample evaluation."""
    # 1) static parse via qlib's expression parser when available
    try:
        from qlib.data.ops import Operators  # noqa: F401
        from qlib.data import D  # noqa: F401
    except Exception:
        # qlib unavailable: do a shallow sanity check only
        ok = "$" in body.expression and body.expression.count("(") == body.expression.count(")")
        return {"valid": ok, "preview": [], "note": "shallow check (qlib not installed)"}

    # 2) sample evaluation through the Data Service (reuses its cache)
    try:
        res = analysis._fetch_records(body.expression, body.universe, body.start, body.end)
        preview = res[:5]
        return {"valid": True, "preview": preview}
    except Exception as exc:  # noqa: BLE001
        return {"valid": False, "error": str(exc)}


@app.post("/internal/invalidate")
def invalidate(universe: str) -> dict:
    """Called after a data sync to drop stale IC results (E2-4)."""
    return {"invalidated": cache.invalidate_universe(universe)}


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "feature"}
