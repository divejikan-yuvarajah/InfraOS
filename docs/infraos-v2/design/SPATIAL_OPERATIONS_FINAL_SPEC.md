# INFRAOS V2 — Spatial Operations Edition Final Implemented Specification (Phase 04B)

**Date:** 2026-12-02  
**Foundation:** Civic Atlas Enterprise (`tokens.css` + Phase 03 `intelligence-primitives.tsx`).

---

## 1. Final Implemented Workspace Architecture

1. **ProjectTrace — Portfolio Explorer (`/projects`):**
   - Full-width server-paginated `DataTable` with `comfortable`/`compact` density toggle, URL-synced filters (`serializeProjectListParams`), active filter chips with one-click clear, honest `Showing X–Y of Z` range counts, `InfraMap` shortcut, and accessible slide-over **Evidence Lens** (`ProjectQuickViewDrawer`) on authorized `ProjectSummary` rows.
2. **ProjectTrace — Project Studio (`/projects/[id]/*`):**
   - Unified persistent sticky **Project Context Bar** (`RecordHeader` + `ProjectRecordTabs`) across all 9 child routes (`overview`, `milestones`, `progress`, `timeline`, `activity`, `inspections`, `finance`, `risk`, `review`), preserving role-gated tabs, asymmetric `8/4` Overview, `VerifiedProgressChip`, and `InfraMap` jump-off.
3. **RoadSync — Coordination Hub (`/roadsync*`):**
   - Replaced legacy dark navy gradients, glassmorphism, and heavy shadows in `mission-control-roadsync-dashboard.css` with Civic Atlas Enterprise semantic tokens (`--surface`, `--background`, `--border`, `--text`, `--primary`), connected hairline KPI strip, full `[data-app-theme="dark"]` parity, and preserved `PartialScanBanner` Coverage Indicator.
4. **RoadSync — Conflict Intelligence Lab (`/roadsync/conflicts/[id]` & `/lab`):**
   - Upgraded `conflict-dossier.tsx` from a 2-column layout to the full **3-Pane Conflict Intelligence Lab** (`xl:grid-cols-12`):
     - **Left (`xl:col-span-3`) — Conflict Evidence Stack:** Record code, `BandPill`, severity score, Party A/B refs & agencies, temporal overlap interval, and GeoJSON evidence download.
     - **Center (`xl:col-span-6`) — Spatial Investigation Canvas & Tabs:** MapLibre `ConflictMap` + related-features toggle + 10 keyboard-accessible deep tabs.
     - **Right (`xl:col-span-3`) — Resolution Desk:** Live `StatusPill`, `AckSegments`, `SlaChip`, authorized Acknowledge action, Scenario Lab & Advisor links, and coordination jump-off.
     - **Bottom (12 cols) — Schedule Overlap Ribbon:** Persistent `ScheduleOverlapChart` displaying parallel work intervals and temporal overlap, with honest "Planned schedule intervals unavailable" fallback when dates are missing.
   - Upgraded `scenario-lab.tsx` and `mission-control-roadsync-lab.css` with persistent **`SIMULATED — NOT APPLIED`** disclaimer badge and tokenized comparison tables.
5. **InfraMap — Spatial Intelligence Studio (`/inframap`):**
   - Edge-docked full-height MapLibre GL JS canvas with collapsible Spatial Layer Dock (`.im-side`), keyboard- and pointer-resizable Feature Inspector (`ResizeHandle`, `340–520px`, `FeatureDrawer`), mobile `BottomSheet` with `mapPaddingForSheet`, `SavedViews`, `DataHealth`, `CommandPalette`, and full Civic Atlas light/dark token parity without CSS canvas inversion.
