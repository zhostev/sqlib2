# SQLib Design System

A design system for **SQLib** — an AI-driven quantitative trading & capital-pool
management platform for the Chinese A-share market, built on top of
[Microsoft qlib](https://github.com/microsoft/qlib). SQLib wraps qlib's research
pipeline (data → features → models → training → backtest → live capital pool) in
a complete, GPU-accelerated management console.

> This design system is **net-new**. The product's existing frontend is a thin
> Next.js + Material-UI scaffold with no real visual identity; the goal here was
> to establish a cohesive, professional "quant terminal" language the platform
> can grow into. We took the latitude the brief allowed ("不需要完全拘泥于 qlib")
> and designed forward.

---

## 1. Product context

SQLib is a management console for the full quantitative-investment lifecycle. It
operationalizes qlib's research workflow for a team running a real **capital pool
(资金池)** that trades Chinese equities (CSI 300 / CSI 500 / CSI 1000 universes).

The platform is organized around the qlib pipeline:

| Surface | Purpose | qlib concept |
| --- | --- | --- |
| **Capital Pool** (资金池) | Live overview: NAV, P&L, positions, exposure, drawdown | portfolio / account |
| **Data Management** (数据管理) | Ingest, validate, and version market data (OHLCV, 1d/1min) | `qlib.data`, data health checks |
| **Feature / Factor Lab** (特征管理) | Build & inspect alpha factors and handlers | Alpha158 / Alpha360, expression engine |
| **Model Management** (模型管理) | Register, version, and compare forecast models | Model Zoo (LightGBM, XGBoost, LSTM, GATs, TFT…) |
| **Training Tasks** (训练任务) | Submit and monitor GPU training jobs | `qrun` workflow, RL/SL training |
| **Backtest & Evaluation** (效果评估) | Signal analysis (IC, rank IC), portfolio backtest, risk | report / analysis module |

Core domain vocabulary lifted from the source: **trading strategies**
(mean-reversion, momentum, pair-trading), **risk management** (max drawdown, stop
loss), **performance metrics** (Sharpe / Sortino / Calmar ratio, annualized
return, information ratio), **IC / Rank IC**, **Alpha158 / Alpha360** datasets,
YAML workflow configs, and ECharts-based reporting.

### Sources used (explore these to build better SQLib designs)

- **microsoft/qlib** — https://github.com/microsoft/qlib — the upstream
  AI quant platform. Read the README and `docs/` for the pipeline concepts,
  model zoo, and metric definitions. *(Python library — no frontend; consulted
  for domain language and workflow structure.)*
- **zhostev/sqlibplat** — https://github.com/zhostev/sqlibplat — the existing
  SQLib frontend scaffold (`quant-trading-platform/`, Next.js + MUI) and backend.
  This is where the product name **SQLib Platform**, the page structure (Config,
  Data, Model, Evaluation), and the ECharts choice came from. A read-only copy of
  the scaffold lives in `_source_reference/` in this project.
- Related repos seen in the same org (not directly used, but relevant if you
  extend this): `zhostev/sqlib`, `zhostev/quantbackend`, `zhostev/qlib_t`.

The reader is encouraged to browse these repositories to ground any new design
work in the real data shapes, metric names, and workflow steps.

---

## 2. Content fundamentals (voice & copy)

SQLib speaks like a **precise quant tool for professionals**, not a consumer
fintech app. The audience is quants, PMs, and ML engineers who already know the
domain. Copy is bilingual-friendly (CN + EN) because qlib's ecosystem and the
A-share context are Chinese.

- **Tone:** precise, factual, understated. State numbers; don't editorialize.
  "Sharpe 1.99 · MaxDD −8.2%" not "Amazing performance! 🚀". No hype.
- **Person:** address the user with imperatives for actions ("Submit job",
  "Run backtest", "提交训练"), neutral third-person for system state
  ("Job queued", "Data healthy"). Avoid "we"; rarely "you".
- **Casing:** **Title Case** for nav, page titles, and primary buttons
  ("Capital Pool", "Run Backtest"). **Sentence case** for descriptions, helper
  text, and table cells. **UPPERCASE + letter-spacing** only for small eyebrow
  labels / column headers ("ANNUALIZED RETURN", "MODEL").
- **Bilingual labels:** primary nav and section headers may pair EN + CN, e.g.
  "Capital Pool 资金池", "Training Tasks 训练任务". Body stays in one language.
- **Numerics are first-class.** Always monospace, always tabular, always with a
  sign and unit where it matters: `+2.34%`, `−8.21%`, `1.996`, `¥48.2M`,
  `IC 0.043`. Percentages to 2 dp, ratios to 3 dp, currency abbreviated (K/M/B).
- **Status language:** short, lowercase verbs/adjectives in chips — `running`,
  `queued`, `completed`, `failed`, `healthy`, `stale`.
- **Emoji:** **none.** This is a professional trading tool. Status is conveyed by
  color + icon + text, never emoji.
- **Time:** explicit and absolute (`2024-03-15 09:30`), relative only as a
  secondary hint ("2m ago"). Markets are time-critical — never be vague.

Examples (good):
> "Backtest complete · CSI300 · 2018–2023 · Ann. return +17.8% · Sharpe 1.99 · MaxDD −8.2%"
> "GPU 0 · 84% · 23.1 / 24 GB · LightGBM_Alpha158 · epoch 42/100"
> "Data health: 4,812 instruments · 0 gaps · last update 2024-03-15"

---

## 3. Visual foundations

The aesthetic is a **dark "quant terminal"** — dense, calm, data-forward,
engineered. It should feel closer to a Bloomberg/trading desk than a marketing
site.

### Color
- **Layered dark surfaces**, not flat black. Five ink tiers (`--bg-0`…`--bg-4`)
  build depth; `--bg-0` is the canvas, cards sit on `--bg-2`, hovers lift to
  `--bg-3`. Depth comes from **surface tier + hairline border**, not heavy shadow.
- **Brand accent is azure** (`--accent #3B82F6`), evolved from the scaffold's
  `#3498db`. It is deliberately **neither red nor green** so it never collides
  with P&L semantics. A **cyan** secondary (`--cyan #22D3EE`) is used for data-viz
  series and subtle highlights.
- **⚠️ Market color convention is INVERTED (China):** **RED = up / gain (涨)**,
  **GREEN = down / loss (跌)**. `--up` is red `#F6465D`, `--down` is green
  `#16C784`. This is correct and intentional for an A-share platform — do not
  swap it to Western convention.
- **Amber** (`--gpu #F5A623`) signals compute / GPU utilization and warnings.
- Every strong color has a `-ghost` tint (≈14% alpha) for chip fills, active
  rows, and selection states.

### Typography
- **Space Grotesk** — display headings, the wordmark, and big stat numerals.
  Technical, geometric, distinctive.
- **IBM Plex Sans** — all UI text, labels, tables, body. Engineered heritage,
  excellent at small dense sizes.
- **IBM Plex Mono** — every numeric: tickers, prices, metrics, table figures,
  code, config. Tabular figures (`tnum`) are on so columns align.
- Hierarchy via weight + size, tight tracking on large display sizes
  (−0.02em). See the semantic scale in `colors_and_type.css`.

> **Font substitution flag:** the source product shipped no brand typeface (OS
> stack / Roboto via MUI). Space Grotesk + IBM Plex Sans/Mono are a deliberate
> choice loaded from **Google Fonts CDN**. If SQLib adopts an official typeface,
> swap the three `--font-*` vars and (optionally) self-host into `fonts/`.

### Spacing & layout
- **4px grid** throughout (`--sp-*`). Dense by default — this is an information
  tool; whitespace is earned, not lavish.
- **Fixed left sidebar** (≈240px) for primary nav; a top bar for context
  (universe selector, account, search). Content area is a scrolling region with
  comfortable max widths for forms, full-bleed for tables/charts.
- Tables and charts are central. Tables are dense (36–40px rows), right-aligned
  monospace numerics, sticky headers.

### Surfaces, borders & radii
- **Tight, technical radii**: `--r-md 7px` for buttons/inputs/chips, `--r-lg 10px`
  for cards/panels. Nothing pill-shaped except true pills (tags, toggles).
- **Cards**: `--bg-2` fill + `1px solid --line-2` border, `--r-lg`, minimal
  shadow. Hover lifts the border to `--line-3` and/or surface to `--bg-3`.
- **Borders do the heavy lifting** for separation; hairlines (`--line-1`) divide
  table rows and list items.

### Shadows & elevation
- Shadows are **subtle** in dark UI. Cards are nearly flat; only floating layers
  (menus, popovers, modals) get real shadow (`--shadow-pop` / `--shadow-lg`).
- **Focus** uses an azure glow ring (`--focus-ring`), never a shifted layout.
  Active/live elements (a running job, a live price) may carry a soft accent glow.

### Motion
- **Fast and functional.** `--dur 180ms` with `--ease`. Fades and small
  transl/scale; **no bounces, no playful overshoot** (one gentle `--ease-out` for
  popovers/menus is the exception). Live data updates with a brief value-flash
  (red/green tint) rather than animation.

### Interaction states
- **Hover:** surface lifts one tier (`--bg-2`→`--bg-3`) and/or border brightens;
  text/icon buttons gain `--accent-ghost` background. Never underline-on-hover
  except inline links.
- **Press:** subtle darken / 1px inset feel — `--bg-4`; no large scale change.
- **Active/selected:** `--accent-ghost` fill + a 2px azure left/under indicator;
  text goes `--fg-1`.
- **Disabled:** `--fg-3` text, reduced opacity, no border emphasis.
- **Focus-visible:** `--focus-ring` azure glow.

### Imagery & texture
- Largely **chrome-free** — the data *is* the imagery. No stock photos. Charts
  (ECharts-style line/area/bar/heatmap) carry the visual weight, drawn with
  `--accent`, `--cyan`, and the up/down palette.
- Acceptable texture: faint grid lines on chart backgrounds, subtle hairline
  separators, an optional very-low-opacity dot/grid pattern on empty hero areas.
- **No gradients as decoration**, especially no blue→purple. A single subtle
  vertical darken on the sidebar or a faint accent glow behind a hero metric is
  the limit. Transparency/blur is reserved for overlay scrims and sticky bar
  backdrops (subtle `backdrop-filter`), not as a style flourish.

---

## 4. Iconography

- **Icon set:** [Lucide](https://lucide.dev) (`lucide@latest` via CDN). Clean
  1.5px stroke, rounded joins, geometric — it matches SQLib's technical-but-calm
  tone and pairs well with IBM Plex.
  - **Substitution flag:** the source scaffold used **Material Icons** (via MUI,
    e.g. `ExpandMoreIcon`). Lucide is a deliberate substitution toward a lighter,
    more modern stroke style. If SQLib standardizes on Material, swap the CDN; the
    usage rules below still apply.
- **Format:** inline SVG via the Lucide web font/JS, or copied SVGs. **Never**
  hand-draw bespoke pictograms or use emoji as icons.
- **Sizing:** 16px in dense UI (table actions, chips), 18–20px in nav and
  buttons, 24px for empty-state / section headers. Stroke stays 1.5–2px.
- **Color:** icons inherit text color — `--fg-2` at rest, `--fg-1` or `--accent`
  when active/hovered. Status icons take their status color.
- **Common glyphs:** `database`, `layers` / `function-square` (factors),
  `box` / `boxes` (models), `cpu` (GPU/compute), `play` / `square` (job control),
  `line-chart` / `candlestick-chart`, `wallet` (capital pool), `trending-up`,
  `shield` (risk), `activity`, `settings`, `search`, `chevron-*`.
- **Unicode** is used sparingly for true symbols only: arrows ▲ ▼ for up/down,
  `±`, `·` separators, `→`. Currency uses `¥`.
- **Logo / wordmark:** SQLib has no existing logo. A geometric monogram mark
  (stacked bars forming an "S"/signal motif) + "SQLib" wordmark in Space Grotesk
  lives in `assets/` (`logo.svg`, `logo-mark.svg`). Treat these as a starting
  proposal, not a finalized brand mark.

---

## 5. Index / manifest

Root files:
- **`README.md`** — this file. Product context, voice, visual foundations, iconography.
- **`colors_and_type.css`** — the single source of truth for color, type, spacing,
  radii, shadow, and motion tokens. Import this in every SQLib artifact.
- **`SKILL.md`** — Agent-Skill manifest for using this system in Claude Code.

Folders:
- **`assets/`** — logo, monogram mark, favicon. Brand visual assets.
- **`fonts/`** — (optional self-hosting target; fonts currently load from Google CDN).
- **`preview/`** — small spec cards rendered in the Design System tab
  (palette, type, spacing, components). One concept per card.
- **`ui_kits/sqlib-platform/`** — the platform UI kit: `index.html` (interactive
  click-through console) + JSX components (sidebar, top bar, KPI cards, data table,
  job monitor, charts, etc.) + its own `README.md`.
- **`_source_reference/`** — read-only copy of the original Next.js + MUI scaffold
  from `zhostev/sqlibplat`, kept for reference. Not part of the design system.

### How to use
1. Read this README and `colors_and_type.css`.
2. For mocks/slides/prototypes, copy `colors_and_type.css` + needed `assets/` into
   your file and build static HTML using the tokens and the UI-kit components.
3. For production work, lift the tokens and component structure; ground data
   shapes and metric names in the qlib / sqlibplat sources linked above.
