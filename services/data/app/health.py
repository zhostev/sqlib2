"""Data health check (E1-4).

Wraps qlib's data-health logic into a structured verdict the frontend renders as
a healthy / stale / warning chip. qlib ships ``qlib.cli.data.check_data_health``;
we run a pragmatic subset (gaps, staleness, instrument count) and degrade
gracefully when qlib/data isn't present.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta

from sqlib_shared.schemas import HealthLevel

from . import provider

# A daily source older than this is "stale".
_STALE_AFTER = timedelta(days=5)


@dataclass
class HealthReport:
    health: HealthLevel
    gaps: int
    instruments: int
    last_update: str | None
    detail: str


def check(universe: str, freq: str, start: str, end: str) -> HealthReport:
    try:
        provider.init()
        from qlib.data import D

        cal = D.calendar(start_time=start, end_time=end, freq="day" if freq == "1d" else freq)
        n_inst = provider.instruments_count(universe)
        last = str(cal[-1]) if len(cal) else None

        gaps = _count_gaps(cal)
        stale = _is_stale(last)
        level = (
            HealthLevel.WARNING if gaps > 0
            else HealthLevel.STALE if stale
            else HealthLevel.HEALTHY
        )
        detail = f"{n_inst} instruments · {gaps} gaps · last {last}"
        return HealthReport(level, gaps, n_inst, last, detail)
    except Exception as exc:  # qlib/data unavailable -> unknown, surfaced as warning
        return HealthReport(HealthLevel.WARNING, 0, 0, None, f"health check unavailable: {exc}")


def _count_gaps(calendar) -> int:
    """Count missing business days inside the covered range (rough heuristic)."""
    if len(calendar) < 2:
        return 0
    gaps = 0
    for prev, cur in zip(calendar[:-1], calendar[1:]):
        delta = (cur - prev).days
        # >4 day jump that isn't a normal weekend/holiday cluster
        if delta > 4:
            gaps += 1
    return gaps


def _is_stale(last: str | None) -> bool:
    if not last:
        return True
    try:
        last_dt = datetime.fromisoformat(last.split(" ")[0])
        return (datetime.utcnow() - last_dt) > _STALE_AFTER
    except Exception:
        return False
