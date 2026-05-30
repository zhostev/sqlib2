# SQLib Platform — UI Kit

A high-fidelity, interactive recreation of the **SQLib** quant trading & capital-pool
management console. It demonstrates the SQLib design language (see the root
`README.md` and `colors_and_type.css`) applied to the full qlib research pipeline.

This is a **design kit**, not production code: interactions are faked with mock
data and local state. Use the components as pixel-accurate, reusable building
blocks for mocks and prototypes.

## Run it
Open `index.html`. It loads React 18 + Babel from CDN, the design tokens
(`../../colors_and_type.css`), and Lucide icons. A small inline loader fetches the
`.jsx` modules **in order**, concatenates them, and transforms once — this avoids
the out-of-order execution race you get from multiple `<script type="text/babel" src>`
tags. If you add a module, add it to the `files` array in `index.html`.

## Screens (click the sidebar)
**Trading**
- **Capital Pool** (资金池) — NAV vs benchmark curve, KPI strip, sector allocation
  donut, live holdings table with signal strength bars. *(default)*
- **Strategy Management** (策略管理) — capital allocation across live strategies;
  pause / resume / deploy, per-strategy Sharpe & allocation bars.
- **Live Trading** (实盘交易 / 订单执行) — **live** real-time positions with ticking
  prices & value-flash, intraday NAV, order blotter; cancel working orders.
- **Risk Control** (风控) — exposure-limit utilization bars, risk alerts feed, and
  toggleable stop-loss / circuit-breaker rules.

**Research**
- **Data Management** (数据管理) — data-source table with health checks; click
  **Sync** to simulate a re-ingest + health refresh.
- **Factor Lab** (特征管理) — Alpha158/360 factor list; select a factor to see its
  qlib expression, IC/IR stats, and monthly-IC bar chart.
- **Model Management** (模型管理) — model zoo table with stage chips, Sharpe/IC/return.
- **Training Tasks** (训练任务) — **live** GPU job queue: progress animates, the
  running job's loss curve updates; Stop / Restart / Start jobs.

**Backtest**
- **Backtest** (回测) — configure & launch a portfolio backtest (model, strategy,
  universe, topk/n_drop, cost, period, benchmark) and browse a runs history; click
  **Run Backtest** to simulate a run, then click any completed run to open its P&L.
- **Returns & P&L** (收益损失) — post-backtest analysis for a run: KPI strip, equity
  curve, daily P&L bars, underwater drawdown, trade log, and sector return attribution.
- **Backtest & Evaluation** (效果评估) — performance chart with Cumulative / Excess /
  Drawdown toggle, monthly IC, and risk-metric readout.

**System**
- **Config Management** (配置管理) — qrun workflow editor: section forms (general /
  data handler / model / strategy & backtest) that drive a **live syntax-highlighted
  YAML preview**, plus a git-style Diff view, version history, validate, and copy.

## Files
| File | Contents |
| --- | --- |
| `index.html` | Shell + module loader + CDN deps |
| `kit.css` | Layout & component CSS built on the design tokens |
| `mock.jsx` | All mock data + a deterministic series generator |
| `widgets.jsx` | `Icon`, `Btn`, `Chip`, `KPI`, `Card`, `ProgressBar`, `Search`, `Segmented`, `pct()` |
| `charts.jsx` | SVG charts: `LineChart`, `BarChart`, `Donut`, `Sparkline`, `SignalBar` |
| `shell.jsx` | `Sidebar`, `TopBar`, nav config |
| `screens-a.jsx` | Capital Pool, Data Management, Factor Lab |
| `screens-b.jsx` | Model Management, Training Tasks, Evaluation |
| `screens-c.jsx` | Backtest, Returns & P&L |
| `screens-d.jsx` | Strategy Management, Live Trading, Risk Control |
| `screens-e.jsx` | Config Management (qrun YAML editor) |
| `app.jsx` | Routing shell, renders the active screen (Backtest → Returns flow) |

## Conventions baked in
- **China market colors:** red = up/gain (涨), green = down/loss (跌). See `pct()`
  in `widgets.jsx` and the `.up` / `.down` classes.
- All numerics use IBM Plex Mono with tabular figures.
- Icons are Lucide; the `Icon` component swaps a `data-lucide` placeholder for an SVG.
- Charts are hand-built SVG (no chart lib) so the kit is self-contained; in
  production SQLib uses ECharts (`echarts-for-react`) — match these visuals.

## Designed width
~1440px desktop. The grids are dense; below ~1100px the KPI rows get tight (this
is an internal desktop tool, not a responsive marketing site).
