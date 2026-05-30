"""Reverse proxy / BFF (E5-1).

Forwards a request to the resolved downstream service and returns its response.
Adds the authenticated user as a header so downstream services can trust it
(they sit on the private network and are not exposed publicly).
"""

from __future__ import annotations

import httpx
from fastapi import HTTPException, Request, Response

from . import config

# Hop-by-hop headers that must not be forwarded.
_STRIP = {"host", "content-length", "connection", "transfer-encoding"}
_client = httpx.AsyncClient(timeout=120.0)


async def forward(request: Request, user_name: str) -> Response:
    target = config.resolve(request.url.path)
    if target is None:
        raise HTTPException(404, "no route for path")

    url = f"{target}{request.url.path}"
    headers = {k: v for k, v in request.headers.items() if k.lower() not in _STRIP}
    headers["X-SQLib-User"] = user_name
    body = await request.body()

    try:
        resp = await _client.request(
            request.method,
            url,
            params=request.query_params,
            content=body,
            headers=headers,
        )
    except httpx.RequestError as exc:
        # downstream down / timeout -> 502 with a clean message (no stack leak)
        raise HTTPException(502, f"upstream unavailable: {exc.__class__.__name__}") from exc

    out_headers = {
        k: v for k, v in resp.headers.items()
        if k.lower() not in {"content-length", "transfer-encoding", "connection"}
    }
    return Response(content=resp.content, status_code=resp.status_code, headers=out_headers)


async def aclose() -> None:
    await _client.aclose()
