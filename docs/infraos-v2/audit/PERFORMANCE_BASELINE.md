# INFRAOS V2 — Performance & Bundle Baseline

> **Phase:** 01 (Task 04.5) | **Measured Date:** 2026-12-01/02 | **Build:** `npm run build:web` (Next.js `16.4.6`, webpack, Node `v24.10.0`)  
> **Honesty Notice:** Only directly measured production-build bundle metrics are reported below. Core Web Vitals (LCP, INP, CLS) are **not yet measured** (requires live Chromium/Playwright run) and are explicitly marked unmeasured.

## 1. Measured Client Bundle Baseline (Gzipped First Load JS)
- **Shared `rootMainFiles`:** **131.8 KB** (4 chunks)
- **Chart Libraries (`recharts`) in Shared Root Bundle:** **No (`false`)** — properly code-split to chart routes only.
- **10 Heaviest Routes (Gzipped First Load JS):**
  1. `/projects/[id]/overview` — **607.3 KB**
  2. `/contractors/[id]/edit` — **602.6 KB**
  3. `/contractors/[id]` — **579.0 KB**
  4. `/inframap` — **540.7 KB**
  5. `/roadsync/work-requests/[id]` — **529.5 KB**
  6. `/roadsync/conflicts/[id]/coordination/new` — **529.3 KB**
  7. `/roadsync/conflicts/[id]/lab` — **529.3 KB**
  8. `/projects/[id]/edit` — **517.6 KB**
  9. `/projects/[id]/milestones` — **517.6 KB**
  10. `/projects/[id]/progress` — **517.6 KB**

## 2. Root Causes of Heavy Routes (>500 KB)
- MapLibre (`maplibre-gl`) eagerly imported on project/roadsync/contractor/inframap client bundles instead of dynamic lazy-loading when the map tab/panel mounts.
- Large monolith client components (650–1,133 lines) bundling forms, drawers, and secondary tabs together.
- Legacy CSS (`mission-control*.css` ~180 KB, `civic-atlas-command.css` 29.5 KB) loaded alongside Tailwind v4.

## 3. Proposed Performance Budgets (Phases 02–07)
- **Shared Root JS:** Keep `<= 145 KB` gzipped (no >10% regression; `recharts` and `maplibre-gl` strictly forbidden in root).
- **Heavy Routes (>500 KB):** Target **>= 20% reduction** (bring `/projects/[id]/overview` and `/contractors/[id]*` below `480 KB` via dynamic imports for MapLibre/Recharts and monolith splitting).
- **Lab & Field Core Web Vitals (Target once measured):** LCP `<= 2.5s`, INP `<= 200ms`, CLS `<= 0.1` at p75; report lab Lighthouse/Playwright numbers separately from real-user telemetry.
