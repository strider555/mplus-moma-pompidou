# M+ · MoMA · Centre Pompidou — Three Collections, One Alliance

A portal and M+-centric comparison hub for the MoMA–Centre Pompidou–M+
cultural alliance (Framework Agreement signed at M+, 30 October 2026),
linking the three Collection Explorers.

Live site (once Pages is enabled): https://strider555.github.io/mplus-moma-pompidou/

## Contents

- `index.html` — the hub page (static text; tables rendered by `main.js`).
- `main.js` — renders all comparison tables from the data files.
- `styles.css` — dark theme with gold accents, following the M+ Collection Explorer.
- `data/alliance.json` — alliance facts, signatories, timeline, museum identities.
- `data/comparison-3way.json` — country, region, department, decade and
  category breakdowns for all three museums, with coverage and counting notes.
- `data/shared-artists.json` — the 161 artists held by all three museums plus
  the three pairwise lists, with the matching method and its limits.

No images are displayed anywhere on this site. Every artwork link goes to
the museum's official record page.

## Data as of

- M+: 19,051 records, 1,545 artists — M+ Collection Explorer snapshot,
  source CSV downloaded from `mplusmuseum/collection-data` on 2026-10-06
  (the official repo has newer data as of 2026-10-31, not reflected here).
- MoMA: 160,622 records, 15,804 artists — MoMA collection data vendored in
  the M+ explorer, snapshot 2026-10-06.
- Centre Pompidou: 129,276 records, 8,782 artists — Navigart API (vault 15)
  multi-sweep harvest, 2026-12-12, gap 0.

## Rebuilding the data

Builders live in `../build/` (outside the pushed site):

- `build_comparison.py` (+ `region_map.py`) → `data/comparison-3way.json`
- `build_shared_artists.py` → `data/shared-artists.json`
- `verify_render.js` — runs `main.js` against the real data in Node and
  checks every rendered table (row counts, sums, spot values).

If a versioned file's contents change, bump its `?v=` in `index.html`
(`main.js`, `styles.css`, `data/*.json`) — a stale cached copy is otherwise
served, as happened on the Pompidou explorer in December 2026.
