# Training API image (CPU). The GPU worker uses a CUDA base — see compose.
FROM python:3.11-slim AS api

WORKDIR /app
ENV PYTHONUNBUFFERED=1

# install shared lib + service
COPY packages/sqlib_shared /pkg/sqlib_shared
COPY services/training/pyproject.toml /app/pyproject.toml
RUN pip install --no-cache-dir /pkg/sqlib_shared \
    && pip install --no-cache-dir fastapi "uvicorn[standard]" celery redis httpx pyyaml

COPY services/training/app /app/app

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
