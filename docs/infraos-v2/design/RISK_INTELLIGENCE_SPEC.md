# INFRAOS V2 — Risk Intelligence: Risk Observatory Specification (Task 22)

**Routes:** `/risk`, `/risk/methodology`.
- **Risk Observatory (`risk-dashboard.tsx`, `risk-projects-table.tsx`):** Preserves `source-availability-banner`, `freshness-chip`, `basis-chip`, and `sufficiency-chip`; full-width deterministic risk register with severity bands (`severity-cards.tsx`, `category-breakdown.tsx`) and `fin-vs-phys-chart.tsx` / `portfolio-trend-chart.tsx`.
- **Risk Evidence Lens (`risk-detail-drawer.tsx`):** Slide-over inspector showing deterministic score, factor breakdown (`how-calculated-popover.tsx`), source records, timestamp, and clearly separated AI narrative (`narrative-panel.tsx`). Never alters risk thresholds or invents unsupported likelihood-impact axes.
