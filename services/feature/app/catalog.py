"""Factor catalog (E2-1).

Source of the Alpha158 / Alpha360 factor list for the "特征管理 / Factor Lab"
screen. We reflect the (name, expression) pairs straight out of qlib's handlers
so the catalog stays in sync with the library. When qlib isn't installed (dev),
we fall back to a small representative static subset so the endpoint still
returns data.
"""

from __future__ import annotations

from functools import lru_cache

from sqlib_shared.schemas import Factor

# Representative Alpha158 fields used as a dev fallback (subset of the real set).
_STATIC_ALPHA158: list[tuple[str, str]] = [
    ("KMID", "($close-$open)/$open"),
    ("KLEN", "($high-$low)/$open"),
    ("KUP", "($high-Greater($open,$close))/$open"),
    ("ROC5", "Ref($close,5)/$close"),
    ("MA5", "Mean($close,5)/$close"),
    ("MA10", "Mean($close,10)/$close"),
    ("STD5", "Std($close,5)/$close"),
    ("BETA5", "Slope($close,5)/$close"),
    ("RSQR5", "Rsquare($close,5)"),
    ("MAX5", "Max($high,5)/$close"),
    ("MIN5", "Min($low,5)/$close"),
    ("QTLU5", "Quantile($close,5,0.8)/$close"),
    ("RANK5", "Rank($close,5)"),
    ("CORR5", "Corr($close,Log($volume+1),5)"),
    ("VMA5", "Mean($volume,5)/($volume+1e-12)"),
]


def _reflect(handler_cls_path: str, module: str, dataset: str) -> list[Factor]:
    """Instantiate a qlib handler config and pull its (name, expression) fields."""
    import qlib  # noqa: F401  (ensure import works)
    from qlib.contrib.data import handler as h  # noqa: F401

    cls = getattr(__import__(module, fromlist=[handler_cls_path]), handler_cls_path)
    # qlib handlers expose get_feature_config() -> (fields, names)
    fields, names = cls.get_feature_config()
    return [
        Factor(id=f"{dataset}:{n}", name=n, expression=e, dataset=dataset)
        for n, e in zip(names, fields)
    ]


@lru_cache(maxsize=1)
def load_catalog() -> list[Factor]:
    factors: list[Factor] = []
    try:
        factors += _reflect("Alpha158", "qlib.contrib.data.handler", "Alpha158")
        factors += _reflect("Alpha360", "qlib.contrib.data.handler", "Alpha360")
    except Exception:
        # dev fallback
        factors = [
            Factor(id=f"Alpha158:{n}", name=n, expression=e, dataset="Alpha158")
            for n, e in _STATIC_ALPHA158
        ]
    return factors


def get_factor(factor_id: str) -> Factor | None:
    for f in load_catalog():
        if f.id == factor_id:
            return f
    return None
