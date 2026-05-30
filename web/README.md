# SQLib Web (E6)

Next.js console for SQLib, styled with the SQLib design system and wired to the
gateway. Replaces the old MUI scaffold.

```bash
cp .env.local.example .env.local     # point at the gateway (default :8000)
npm install
npm run dev                          # http://localhost:3000  (login: admin/admin)
```

## Structure
```
app/
  layout.tsx · providers.tsx       root: design tokens + React Query
  globals.css · colors_and_type.css  design system (tokens are the single source)
  login/                            JWT login
  console/                          authed shell (sidebar + topbar + GPU widget)
    data/        Data Management (E6-3) — sources, health, live sync status
    factors/     Factor Lab (E6-4)      — list + IC/IR + monthly-IC chart
    models/      Model Management (E6-5)— Model Zoo, stage, metrics
    training/    Training Tasks (E6-6)  — queue + LIVE loss curve, submit, stop
lib/
  api.ts        fetch client + JWT + 401→login
  auth via api.ts (token in localStorage)
  ws.ts         unified WebSocket hook (one socket, many topics, auto-reconnect)
  hooks.ts      React Query hooks per service
  types.ts      contracts mirroring sqlib_shared.schemas
components/
  Shell.tsx · ui.tsx · Charts.tsx
```

## Conventions
- Everything goes through the gateway (`NEXT_PUBLIC_GATEWAY_URL`). One WebSocket
  to `/ws` multiplexes training/data topics.
- China market colors: `pct()` in `components/ui.tsx` returns red for gains, green
  for losses. Monthly-IC and loss charts follow the same palette.
- All numerics use IBM Plex Mono (tokens) with tabular figures.
