"""SQLib API Gateway (E5).

Single public entry point: login, JWT+RBAC, reverse proxy to the four services,
a unified WebSocket hub, and an audit trail. The frontend targets only this.
"""

from __future__ import annotations

from fastapi import Depends, FastAPI, Request, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from . import audit, proxy
from .auth import Token, User, authenticate, current_user, enforce_rbac
from .wshub import handle as ws_handle

app = FastAPI(title="SQLib API Gateway", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten to the web origin in production
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------------------------------- #
# Auth (E5-2)
# --------------------------------------------------------------------------- #
class LoginBody(BaseModel):
    username: str
    password: str


@app.post("/auth/login", response_model=Token)
def login(body: LoginBody) -> Token:
    return authenticate(body.username, body.password)


@app.get("/auth/me", response_model=User)
def me(user: User = Depends(current_user)) -> User:
    return user


# --------------------------------------------------------------------------- #
# Audit (E5-4)
# --------------------------------------------------------------------------- #
@app.get("/api/audit")
def audit_tail(limit: int = 100, user: User = Depends(current_user)) -> list[dict]:
    return audit.tail(limit)


# --------------------------------------------------------------------------- #
# WebSocket hub (E5-3)
# --------------------------------------------------------------------------- #
@app.websocket("/ws")
async def ws(ws: WebSocket) -> None:
    await ws_handle(ws, ws.query_params.get("token"))


# --------------------------------------------------------------------------- #
# Reverse proxy (E5-1) — RBAC-guarded catch-all, audited for writes
# --------------------------------------------------------------------------- #
@app.api_route(
    "/api/{path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
)
async def gateway(path: str, request: Request, user: User = Depends(enforce_rbac)):
    resp = await proxy.forward(request, user.username)
    if request.method in {"POST", "PUT", "PATCH", "DELETE"}:
        audit.record(user.username, request.method, request.url.path, resp.status_code)
    return resp


@app.on_event("shutdown")
async def _shutdown() -> None:
    await proxy.aclose()


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "gateway"}
