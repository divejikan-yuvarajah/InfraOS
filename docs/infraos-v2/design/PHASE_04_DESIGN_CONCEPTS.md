# INFRAOS V2 — Phase 04 Design Concepts: 10 Alternatives & 5 Finalists

**Date:** 2026-12-02  
**Evaluation Rubric (§7):** Operational Workflow Suitability (25) · Visual Craftsmanship & Hierarchy (20) · Interaction Quality (15) · Infrastructure & Geospatial Suitability (15) · Data Integrity & Clarity (10) · Accessibility & Responsiveness (10) · Performance & Maintainability (5) = **100 Marks** (Target ≥ 85/100).

---

## 1. ProjectTrace — Portfolio Explorer (`/projects`)

- **Alternative 1A (Selected Finalist — 92/100): Table-First Explorer + Slide-Over Evidence Lens**
  - Compact `AtlasContextBar` + URL-synced horizontal filter bar + full-width `DataTable` (monospace code, status pill, separate physical/financial progress, agency, planned end) + on-demand right-side **Evidence Lens Quick-View Drawer** (`420px`) displaying authorized `ProjectSummary` details without losing table scroll/filter position.
- **Alternative 1B (Rejected — 76/100): Card Grid Mosaic + Persistent Left Filter Sidebar**
  - Wastes horizontal width, lowers scannable project density from ~12 rows to 4 cards, and hides tabular date/progress comparison.
- **Rubric (1A):** Workflow `23/25`, Craft `19/20`, Interaction `14/15`, Infra/GIS `13/15`, Integrity `10/10`, A11y `9/10`, Perf `4/5` = **92/100**.

---

## 2. ProjectTrace — Project Studio (`/projects/[id]/*`)

- **Alternative 2A (Selected Finalist — 93/100): Persistent Project Context Bar + Asymmetric 8/4 Studio**
  - Sticky unified **Project Context Bar** (code, title, status, agency, edit/review CTAs, role-gated `ProjectRecordTabs`) anchored across all 9 child routes. Overview uses `8/4` Delivery Tracks + Milestones vs. Metadata & Spatial Links; Timeline/Milestones highlight planned vs. actual tracks with Today line.
- **Alternative 2B (Rejected — 78/100): Separate Page Headers per Child Route + Vertical Accordion**
  - Feels disconnected when switching between Overview, Milestones, Timeline, Finance, and Risk; forces users to re-orient on every tab.
- **Rubric (2A):** Workflow `24/25`, Craft `19/20`, Interaction `14/15`, Infra/GIS `13/15`, Integrity `10/10`, A11y `9/10`, Perf `4/5` = **93/100**.

---

## 3. RoadSync — Coordination Hub (`/roadsync*`)

- **Alternative 3A (Selected Finalist — 91/100): Civic Atlas Spatial Coordination Console**
  - Replaces legacy dark `mission-control-roadsync-dashboard.css` with calm Civic Atlas `AtlasContextBar`, `PartialScanBanner` Coverage Indicator, compact `SignalStrip`, `7/5` Priority Coordination Queue + Work Request Pipeline, and clean Work Requests / Approvals registers.
- **Alternative 3B (Rejected — 75/100): 12-Widget Bento Grid**
  - Reproduces legacy Mission Control overload, fragments user attention across 12 competing boxes, and degrades poorly on 768px/390px viewports.
- **Rubric (3A):** Workflow `23/25`, Craft `18/20`, Interaction `14/15`, Infra/GIS `13/15`, Integrity `10/10`, A11y `9/10`, Perf `4/5` = **91/100**.

---

## 4. RoadSync — Conflict Intelligence Lab (`/roadsync/conflicts*`)

- **Alternative 4A (Selected Finalist — 94/100): 3-Pane Map-First Investigation Studio + Schedule Overlap Ribbon + Scenario Comparison Matrix**
  - Dossier (`/roadsync/conflicts/[id]`): Left **Conflict Evidence Stack** (parties, agencies, severity DNA) + Center **Spatial Investigation Canvas** (`ConflictMap`) + Right **Resolution Desk** (acks, stances, authorized actions) + Bottom **Schedule Overlap Ribbon** (`ScheduleOverlapChart`), with collapsible panels on tablet/mobile.
  - Scenario Lab (`/roadsync/conflicts/[id]/lab`): Left **Lever Composer Rail** + Right **Side-by-Side Scenario Comparison Matrix** (Recorded Baseline vs. Simulated Run(s), prominent `SIMULATED — NOT APPLIED` badge).
- **Alternative 4B (Rejected — 77/100): Single-Column Tabbed Form**
  - Forces investigators to flip back and forth between map, evidence, and schedule overlap instead of inspecting spatial and temporal proof simultaneously.
- **Rubric (4A):** Workflow `24/25`, Craft `19/20`, Interaction `14/15`, Infra/GIS `15/15`, Integrity `10/10`, A11y `8/10`, Perf `4/5` = **94/100**.

---

## 5. InfraMap — Spatial Intelligence Studio (`/inframap`)

- **Alternative 5A (Selected Finalist — 94/100): Full-Height Edge-Docked GIS Studio (Calcite + Kepler Grammar on MapLibre)**
  - Edge-to-edge full-height MapLibre canvas inside `AppShell`, compact top Map Toolbar (search, basemap light/dark, bounds, saved views, data health), collapsible left **Spatial Layer Dock** (layers, opacity, presets, filters), resizable right **Infrastructure Inspector** (`FeatureDrawer` on desktop, `BottomSheet` on mobile) that preserves camera on close.
- **Alternative 5B (Rejected — 74/100): Map Embedded Inside Carded Dashboard Layout**
  - Wastes 35% of viewport on outer margins/cards, triggers double vertical scrollbars, and cramps spatial inspection.
- **Rubric (5A):** Workflow `24/25`, Craft `19/20`, Interaction `14/15`, Infra/GIS `15/15`, Integrity `9/10`, A11y `8/10`, Perf `5/5` = **94/100**.

---

## Summary Comparison

| # | Workspace Finalist | Selected Alternative | Rubric Score |
|---|---|---|---:|
| 1 | ProjectTrace — Portfolio Explorer | 1A: Table-First + Slide-Over Evidence Lens | **92 / 100** |
| 2 | ProjectTrace — Project Studio | 2A: Persistent Project Context Bar + 8/4 Studio | **93 / 100** |
| 3 | RoadSync — Coordination Hub | 3A: Civic Atlas Spatial Coordination Console | **91 / 100** |
| 4 | RoadSync — Conflict Intelligence Lab | 4A: 3-Pane Investigation + Overlap Ribbon + Scenario Matrix | **94 / 100** |
| 5 | InfraMap — Spatial Intelligence Studio | 5A: Full-Height Edge-Docked GIS Studio (MapLibre) | **94 / 100** |
