---
name: sqlib-design
description: Use this skill to generate well-branded interfaces and assets for SQLib, the AI-driven quant trading & capital-pool management platform built on Microsoft qlib, either for production or throwaway prototypes/mocks/etc. Contains essential design guidelines, colors, type, fonts, assets, and UI kit components for prototyping.
user-invocable: true
---

Read the `README.md` file within this skill, and explore the other available files.

Key files:
- `README.md` — product context, content voice, visual foundations, iconography, and a manifest.
- `colors_and_type.css` — the single source of truth for color, type, spacing, radii, shadow, and motion tokens. Import this in every SQLib artifact.
- `assets/` — logo, monogram mark, favicon.
- `preview/` — small spec cards illustrating each token group and component.
- `ui_kits/sqlib-platform/` — an interactive, high-fidelity recreation of the SQLib
  console (sidebar, top bar, KPI cards, data tables, training job monitor, SVG charts).
  Lift components from here.

Critical conventions:
- **China A-share color convention is inverted:** RED = up / gain (涨), GREEN = down /
  loss (跌). Never swap to Western convention.
- Dark "quant terminal" aesthetic: layered ink surfaces, azure brand accent, tight
  technical radii, IBM Plex Mono for all numerics, no emoji, no decorative gradients.

If creating visual artifacts (slides, mocks, throwaway prototypes, etc), copy assets
out and create static HTML files for the user to view. If working on production code,
copy assets and read the rules here to become an expert in designing with this brand.

If the user invokes this skill without any other guidance, ask them what they want to
build or design, ask some questions, and act as an expert designer who outputs HTML
artifacts _or_ production code, depending on the need.
