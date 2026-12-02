# INFRAOS V2 — InfraMap Spatial Intelligence Studio Specification (Task 16)

**Route Covered:** `/inframap` (`inframap-workspace.tsx`, `inframap-map.tsx`, `inframap-deck.tsx`, `filter-panel.tsx`, `feature-drawer.tsx`, `bottom-sheet.tsx`, `mission-control-inframap.css`).

1. **Immersive Full-Height GIS Workspace:**
   - Edge-to-edge full-viewport MapLibre GL JS canvas inside `AppShell` (`calc(100dvh - var(--topbar-height))`), zero outer decorative cards, zero page-level vertical scrolling.
2. **Edge-Docked Map Toolbar:**
   - Compact single-row top bar: `SearchBox`, quick filter/preset count badge, basemap selector (Light / Dark / Satellite where supported), Fit Bounds, Reset North, Saved Views (`SavedViewsDialog`), Data Health (`DataHealth`), and Fullscreen. Every button maps to a real existing handler.
3. **Collapsible Left Spatial Layer Dock (`LayerDeck` + `FilterPanel`):**
   - Tabbed dock (`Layers`, `Filters`, `Legend`) with infrastructure category groups (Projects, Work Requests, Conflicts, Assets), visibility checkboxes, opacity sliders, explicit `Hidden` / `Empty` / `Unavailable` / `Capped` states, and `AppliedChips` filter summary.
4. **Resizable Right Infrastructure Inspector (`FeatureDrawer` + `ResizeHandle`):**
   - Displays authorized feature properties (name, infrastructure type, monospace ID, responsible agency, status, geometry summary, source, last updated, deep links to Project Studio / RoadSync Dossier).
   - Closing the inspector preserves current map center/zoom; mobile (`< 640px`) uses snap-point `BottomSheet` with `mapPaddingForSheet`.
5. **Theme & Performance Integrity:**
   - Uses authentic light/dark MapLibre basemap styles without CSS canvas inversion; preserves lazy-loaded `CommandPalette`, `MapBrief`, `DataHealth`, and `PerfHud` dynamic chunks and single-instance MapLibre cleanup.
