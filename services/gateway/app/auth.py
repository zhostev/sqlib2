"""Auth: JWT issue/verify + minimal RBAC (E5-2).

Two roles for P1: ``admin`` (read+write) and ``viewer`` (read-only). Write
methods (POST/PUT/PATCH/DELETE) require admin. RBAC is refined in P4.

Users are a static map from env for the scaffold; replace with a real user store
behind the same ``authenticate`` call.
"""

from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

_SECRET = os.environ.get("JWT_SECRET", "dev-secret-change-me")
_ALGO = "HS256"
_TTL_HOURS = 12

# scaffold users: "user:password:role" entries, comma-separated, from env
_DEFAULT_USERS = "admin:admin:admin,viewer:viewer:viewer"
_USERS: dict[str, tuple[str, str]] = {}
for entry in os.environ.get("SQLIB_USERS", _DEFAULT_USERS).split(","):
    u, p, r = entry.split(":")
    _USERS[u] = (p, r)

_bearer = HTTPBearer(auto_error=True)
_WRITE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str


class User(BaseModel):
    username: str
    role: str


def authenticate(username: str, password: str) -> Token:
    rec = _USERS.get(username)
    if rec is None or rec[0] != password:
        raise HTTPException(401, "invalid credentials")
    role = rec[1]
    payload = {
        "sub": username,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=_TTL_HOURS),
    }
    return Token(access_token=jwt.encode(payload, _SECRET, algorithm=_ALGO), role=role)


def decode(token: str) -> User:
    try:
        payload = jwt.decode(token, _SECRET, algorithms=[_ALGO])
        return User(username=payload["sub"], role=payload["role"])
    except jwt.PyJWTError as exc:
        raise HTTPException(401, f"invalid token: {exc}") from exc


def current_user(creds: HTTPAuthorizationCredentials = Depends(_bearer)) -> User:
    return decode(creds.credentials)


def enforce_rbac(request: Request, user: User = Depends(current_user)) -> User:
    """Gate write methods behind the admin role (E5-2)."""
    if request.method in _WRITE_METHODS and user.role != "admin":
        raise HTTPException(403, "viewer role is read-only")
    return user
