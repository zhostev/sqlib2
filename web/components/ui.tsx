"use client";

// Shared UI primitives (E6-1), lifted from the UI kit. China convention baked
// into pct(): RED = up/gain, GREEN = down/loss.

import React from "react";

export function pct(v: number | null | undefined, dp = 2): { text: string; cls: string } {
  if (v === null || v === undefined || Number.isNaN(v)) return { text: "—", cls: "flat" };
  const sign = v > 0 ? "+" : v < 0 ? "−" : "";
  const cls = v > 0 ? "up" : v < 0 ? "down" : "flat"; // red up, green down
  return { text: `${sign}${Math.abs(v).toFixed(dp)}%`, cls };
}

export function num(v: number | null | undefined, dp = 3): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return v.toFixed(dp);
}

export function Chip({ kind, pulse, children }: { kind: string; pulse?: boolean; children?: React.ReactNode }) {
  return (
    <span className={`chip ${kind} ${pulse ? "pulse" : ""}`}>
      <span className="d" />
      {children ?? kind}
    </span>
  );
}

export function Card({
  title,
  meta,
  children,
  action,
}: {
  title?: string;
  meta?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="card">
      {(title || meta || action) && (
        <div className="card-head">
          {title && <h3>{title}</h3>}
          {action}
          {meta && <span className="meta">{meta}</span>}
        </div>
      )}
      <div className="card-body">{children}</div>
    </div>
  );
}

export function KPI({ k, v, d, dcls }: { k: string; v: string; d?: string; dcls?: string }) {
  return (
    <div className="kpi">
      <div className="k">{k}</div>
      <div className="v mono">{v}</div>
      {d && <div className={`d ${dcls || ""}`}>{d}</div>}
    </div>
  );
}

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
      </div>
      {sub && <span className="sub">{sub}</span>}
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="empty">{children}</div>;
}
