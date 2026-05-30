FROM python:3.11-slim

WORKDIR /app
ENV PYTHONUNBUFFERED=1

COPY packages/sqlib_shared /pkg/sqlib_shared
RUN pip install --no-cache-dir /pkg/sqlib_shared \
    && pip install --no-cache-dir fastapi "uvicorn[standard]" celery redis pyyaml
# Add real data deps in a prod image: pip install pyqlib pandas numpy

COPY services/data/app /app/app

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
