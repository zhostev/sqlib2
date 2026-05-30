# SQLib

AI-driven quantitative trading & capital-pool (资金池) management platform for the
Chinese A-share market, built on top of [Microsoft qlib](https://github.com/microsoft/qlib).

SQLib wraps qlib's research pipeline (data → features → models → training →
backtest → live capital pool) in a service-oriented, GPU-accelerated management
console.

## Documentation

- **`doc/index.html`** — 功能与设计方案 (functionality & architecture proposal):
  qlib servitization/decoupling, the eight domain services, APIs, tech stack, roadmap.
- **`doc/p1-backlog.html`** — P1 development task breakdown (8 epics, 41 tasks).
- **`design-system/`** — the SQLib design system (dark "quant terminal" tokens,
  UI kit, preview cards). `design-system/project/colors_and_type.css` is the
  single source of truth for color/type/spacing.

## Repository layout

```
packages/sqlib_shared/   shared contracts + task/progress/job/model/data plumbing (E0)
services/gateway/         API Gateway: reverse proxy, JWT+RBAC, WS hub, audit (E5)
services/data/            Data Service: qlib provider, sources, sync, health, features (E1)
services/feature/         Feature Service: factor catalog, IC/IR, expression validation (E2)
services/training/        Training Service: async qrun, GPU scheduling, live progress (E4)
services/model/           Model Service: MLflow registry, Model Zoo, stage/versioning (E3)
web/                      Next.js console: design system + Research screens (E6)
docker-compose.yml        local stack: infra + gateway + data·feature·training·model
doc/                      design proposal + backlog (HTML)
design-system/            SQLib design system
```

**P1 is fully scaffolded** — E0 infra, E1 Data, E2 Feature, E3 Model, E4
Training, E5 Gateway/Auth, and E6 frontend. The Next.js console (`web/`) uses the
SQLib design tokens and talks only to the **gateway** (`:8000`), which
authenticates (JWT + admin/viewer RBAC), reverse-proxies to the four services,
multiplexes live events over one WebSocket, and audits writes. The four Research
screens (data / factors / models / training) are wired to real APIs, with a live
loss curve and GPU widget on the training screen. See `web/README.md`.

## Run it end to end (via the gateway)

Requires Docker + the NVIDIA Container Toolkit for real GPUs (runs CPU-only via a
FakeGPU dev fallback otherwise). Everything goes through the gateway on `:8000`.

```bash
docker compose up --build      # infra + gateway + data/feature/training/model

# 1) log in (scaffold users: admin/admin, viewer/viewer)
TOKEN=$(curl -s localhost:8000/auth/login \
  -H 'content-type: application/json' \
  -d '{"username":"admin","password":"admin"}' | python -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')

# 2) submit a training job (qrun config) — proxied to the Training Service
curl -X POST localhost:8000/api/training/jobs \
  -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' \
  -d "{\"name\":\"lgb-a158\",\"qrun_yaml\":$(python -c 'import json;print(json.dumps(open("services/training/examples/lightgbm_alpha158.yaml").read()))')}"

# 3) watch live per-epoch loss over the unified hub (one socket, many topics):
#      ws://localhost:8000/ws?token=$TOKEN   then send {"subscribe":"training:<job_id>"}

# 4) other surfaces, all behind the gateway:
curl -H "authorization: Bearer $TOKEN" localhost:8000/api/gpu          # GPU pool
curl -H "authorization: Bearer $TOKEN" localhost:8000/api/models       # Model Zoo
curl -H "authorization: Bearer $TOKEN" localhost:8000/api/factors      # factor catalog
curl -H "authorization: Bearer $TOKEN" localhost:8000/api/data/sources # data sources
```

Direct per-service ports (`:8001`–`:8004`) remain exposed for debugging; in
production only the gateway is public.

## Architecture in one paragraph

Workers stay stateless: they run qlib via thin **adapters**
(`services/training/app/adapters/`) and publish per-epoch metrics to a Redis
channel. The FastAPI WebSocket endpoint subscribes and forwards to the browser,
with a replay buffer so reconnecting clients catch up. Job state lives in shared
storage (Redis in the scaffold; PostgreSQL in production). GPU cards are tracked
in a Redis-backed pool with best-fit scheduling. The single most invasive graft —
streaming a live loss curve out of qlib — is isolated in
`adapters/callbacks.py` (LightGBM native callback + a PyTorch epoch-loop wrapper),
so qlib source is never modified.
