"""Gateway routing table (E5-1).

Maps public path prefixes to downstream service base URLs. The frontend only ever
talks to the gateway; the gateway fans requests out to the right service.
"""

from __future__ import annotations

import os

DATA_URL = os.environ.get("DATA_SERVICE_URL", "http://data-api:8000")
FEATURE_URL = os.environ.get("FEATURE_SERVICE_URL", "http://feature:8000")
MODEL_URL = os.environ.get("MODEL_SERVICE_URL", "http://model:8000")
TRAINING_URL = os.environ.get("TRAINING_SERVICE_URL", "http://training-api:8000")

# Longest-prefix wins (checked in order). Internal-only paths are NOT mapped, so
# they can't be reached from the public edge.
ROUTES: list[tuple[str, str]] = [
    ("/api/data", DATA_URL),
    ("/api/factors", FEATURE_URL),
    ("/api/models", MODEL_URL),
    ("/api/training", TRAINING_URL),
    ("/api/gpu", TRAINING_URL),
]


def resolve(path: str) -> str | None:
    for prefix, url in ROUTES:
        if path == prefix or path.startswith(prefix + "/"):
            return url
    return None
