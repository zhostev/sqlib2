"use client";

// Unified WebSocket hook (E6-2). One socket to the gateway's /ws hub; subscribe
// to many topics. Reconnects with backoff so a dropped connection self-heals.

import { useEffect, useRef, useState } from "react";
import { GATEWAY_WS, getToken } from "./api";
import type { WsEvent } from "./types";

export function useWsTopic(
  topic: string | null,
  onEvent: (ev: WsEvent) => void,
) {
  const [connected, setConnected] = useState(false);
  const cbRef = useRef(onEvent);
  cbRef.current = onEvent;

  useEffect(() => {
    if (!topic) return;
    const token = getToken();
    if (!token) return;

    let ws: WebSocket | null = null;
    let closed = false;
    let retry = 0;
    let timer: ReturnType<typeof setTimeout>;

    const connect = () => {
      ws = new WebSocket(`${GATEWAY_WS}/ws?token=${encodeURIComponent(token)}`);
      ws.onopen = () => {
        retry = 0;
        setConnected(true);
        ws?.send(JSON.stringify({ subscribe: topic }));
      };
      ws.onmessage = (e) => {
        try {
          cbRef.current(JSON.parse(e.data) as WsEvent);
        } catch {
          /* ignore non-JSON frames */
        }
      };
      ws.onclose = () => {
        setConnected(false);
        if (closed) return;
        retry += 1;
        timer = setTimeout(connect, Math.min(1000 * retry, 8000)); // backoff
      };
      ws.onerror = () => ws?.close();
    };
    connect();

    return () => {
      closed = true;
      clearTimeout(timer);
      ws?.close();
    };
  }, [topic]);

  return { connected };
}
