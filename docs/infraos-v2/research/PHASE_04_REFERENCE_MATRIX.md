# INFRAOS V2 — Phase 04 UI Reference Matrix (Spatial Operations Edition)

**Date:** 2026-12-02  
**Design Direction:** Civic Atlas Enterprise — Spatial Operations Edition  
**Scope:** Tasks 12–16 (`ProjectTrace Portfolio Explorer`, `Project Studio`, `RoadSync Coordination Hub`, `RoadSync Conflict Intelligence Lab`, `InfraMap Spatial Intelligence Studio`).  
**Totals:** 26 reviewed references (7 v0/shadcn/Vercel, 11 construction/infrastructure/GIS, 8 operational/a11y).  
**Compliance:** Pattern extraction only. Zero proprietary source code, branding, or replacement map engines imported.

---

## 1. v0, shadcn & Modern React UI References (7 Sources)

| # | Reference | URL | Date | Access | Observed Pattern | Target INFRAOS Module | Adaptation Decision |
|---|---|---|---|---|---|---|---|
| 1 | **v0 Project Management Template** | https://v0.app/templates/project-management-tool-jBAGLWqPzC1 | 2026-12-02 | Public index | Full-width operational table paired with slide-over detail drawer & view-mode tabs | ProjectTrace Portfolio Explorer | Adopt table-first + slide-over Evidence Lens; omit unsupported view switches |
| 2 | **v0 Templates & Dashboards** | https://v0.app/templates/dashboards | 2026-12-02 | Public index | Hairline metric strips above operational registers, restrained 1px dividers | RoadSync Coordination Hub | Reuse Phase 03 `SignalStrip` above coordination queue |
| 3 | **v0 Design Systems Guide** | https://v0.app/docs/design-systems-2 | 2026-12-02 | Public docs | Tokenized semantic surfaces (`canvas`/`surface`/`muted`) shared across modules | All 5 Workspaces | Express all Phase 04 styles strictly via `tokens.css` variables |
| 4 | **shadcn/ui Blocks** | https://ui.shadcn.com/blocks | 2026-12-02 | Public docs | Data-table toolbar with column visibility, faceted filters, pagination bar | ProjectTrace & RoadSync Registers | Harmonize existing TanStack `DataTable` toolbar & density toggle |
| 5 | **shadcn/ui Components (Sheet/Tabs/Dialog)** | https://ui.shadcn.com/docs/components | 2026-12-02 | Public docs | Accessible Radix slide-over drawers, sticky underline tabs, keyboard-trapped modals | Project Studio, Conflict Lab | Apply to Project Quick-View drawer & Conflict Dossier tabs |
| 6 | **Vercel Geist Design System** | https://vercel.com/geist/introduction | 2026-12-02 | Public docs | Crisp monospace IDs, strict `tabular-nums`, zero decorative drop shadows | All 5 Workspaces | Use `font-mono` for project/conflict/work-request codes |
| 7 | **Vercel Web Interface Guidelines** | https://vercel.com/design/guidelines | 2026-12-02 | Public docs | Predictable URL-synced filter state, non-destructive drawers, reduced-motion respect | ProjectTrace, InfraMap | Preserve URL state (`serializeProjectListParams`, `serializeViewState`) |

---

## 2. Construction, Project Management & Geospatial / GIS References (11 Sources)

| # | Reference | URL | Date | Access | Observed Pattern | Target INFRAOS Module | Adaptation Decision |
|---|---|---|---|---|---|---|---|
| 8 | **ArcGIS Calcite Workspace Application** | https://developers.arcgis.com/calcite-design-system/sample-code/app-workspace-application/ | 2026-12-02 | Public docs/search | Full-height shell with left action bar, collapsible tool dock, central map, right inspector | InfraMap Spatial Intelligence Studio | Adapt to MapLibre + existing `LayerDeck` & `FeatureDrawer` (no ArcGIS SDK) |
| 9 | **ArcGIS Calcite Map with Sidebar & Overlay** | https://developers.arcgis.com/calcite-design-system/sample-code/app-map-with-sidebar/ | 2026-12-02 | Public docs/search | Compact floating legend & basemap pill that never obscures center map canvas | InfraMap, Conflict Lab Map | Keep controls docked to edges; collapsible on tablet/mobile |
| 10 | **ArcGIS Calcite Bookmarks Viewer** | https://developers.arcgis.com/calcite-design-system/sample-code/app-bookmarks-viewer/ | 2026-12-02 | Public docs | Saved spatial viewpoints with instant camera jump & rename/delete | InfraMap Saved Views | Harmonize existing `SavedViewsDialog` with Civic Atlas chrome |
| 11 | **MapLibre GL JS Examples & API** | https://maplibre.org/maplibre-gl-js/docs/examples/ | 2026-12-02 | Public docs | Native GeoJSON source updates, `setLayoutProperty`, `fitBounds` with padding for sheets | InfraMap, ConflictMap | Preserve existing MapLibre engine & `mapPaddingForSheet` math |
| 12 | **Kepler.gl Layer Dock** | https://kepler.gl/ | 2026-12-02 | Public docs/search | Tabbed collapsible Layer Dock (`Layers`, `Filters`, `Legend`) with opacity & ordering | InfraMap Layer Dock | Refine existing `LayerDeck` + `FilterPanel` into clean Spatial Layer Dock |
| 13 | **Carto / Mapbox Cartographic Systems** | https://carto.com/ | 2026-12-02 | Public showcase | Distinct light/dark basemaps, high-contrast vector strokes, zero CSS canvas inversion | InfraMap & ConflictMap | Keep authentic light/dark basemap switching; never CSS-invert canvas |
| 14 | **Linear Projects & Timeline** | https://linear.app/docs/projects | 2026-12-02 | Public docs | Persistent project header bar + inline status/progress + clean horizontal timeline | Project Studio | Elevate `ProjectRecordTabs` into persistent Project Context Bar |
| 15 | **Linear Project Dependencies** | https://linear.app/docs/project-dependencies | 2026-12-02 | Public docs | Subtle connector cues only where real dependency records exist | Project Studio Timeline | Show dependencies strictly when backend records exist |
| 16 | **Procore Construction Schedule** | https://www.procore.com/project-management/schedule | 2026-12-02 | Public product/search | Dual baseline (planned) vs. actual bars, "Today" vertical status line, side-panel drill-down | Project Studio Milestones & Timeline | Clearly separate planned vs. actual dates and claimed vs. verified % |
| 17 | **Autodesk Construction Cloud** | https://construction.autodesk.com/ | 2026-12-02 | Public product | Clash/conflict dossier pairing spatial view, affected disciplines, and approval status | RoadSync Conflict Intelligence Lab | Adopt 3-pane Conflict Evidence + Map + Resolution Desk layout |
| 18 | **Oracle Primavera / Smartsheet** | https://www.oracle.com/construction-engineering/ | 2026-12-02 | Public product | Parallel schedule overlap tracks & scenario comparison tables (baseline vs. shifted) | Conflict Lab & Scenario Lab | Build Schedule Overlap Ribbon & side-by-side Scenario Comparison Matrix |

---

## 3. Operational Intelligence, Data Tables & Accessibility References (8 Sources)

| # | Reference | URL | Date | Access | Observed Pattern | Target INFRAOS Module | Adaptation Decision |
|---|---|---|---|---|---|---|---|
| 19 | **Palantir Foundry Workshop Map & Best Practices** | https://www.palantir.com/docs/foundry/workshop-widgets/map | 2026-12-02 | Public docs/search | Split-view map <-> table selection sync, explicit data provenance & partial coverage flags | InfraMap, RoadSync, Conflict Lab | Synchronize selection without resetting camera on close; keep `PartialScanBanner` |
| 20 | **IBM Carbon Data Table Usage** | https://carbondesignsystem.com/components/data-table/usage/ | 2026-12-02 | Public docs/search | Compact/comfortable row density toggle, clear sort headers, non-wrapping numeric cells | ProjectTrace & RoadSync Tables | Preserve density toggle & enforce `tabular-nums` alignment |
| 21 | **Attio Modular Record Views** | https://attio.com/ | 2026-12-02 | Public product | Hairline-separated metadata inspector rails alongside dense record lists | ProjectTrace Quick-View, Project Studio | Use clean key-value definition rows in contextual drawers |
| 22 | **Stripe Operational Forms & Tables** | https://stripe.com/ | 2026-12-02 | Public product | Grouped multi-section enterprise forms with inline validation summary & submit lock | Project Create/Edit, Work Request Wizard | Group forms cleanly with duplicate-submit protection |
| 23 | **Supabase Studio** | https://supabase.com/ | 2026-12-02 | Public product | Quiet-light & deep-slate dark mode parity, crisp 1px borders, clean empty states | All 5 Workspaces | Maintain Phase 02/03 light & dark parity |
| 24 | **Grafana & Datadog Incident Investigation** | https://www.datadoghq.com/ | 2026-12-02 | Public product | Structured evidence timeline + severity DNA + explicit "simulation vs. live" badges | Conflict Lab & Scenario Lab | Prominently badge simulated outputs as non-production scenarios |
| 25 | **GOV.UK Service Patterns** | https://design-system.service.gov.uk/patterns/ | 2026-12-02 | Public docs | Unambiguous error summaries, plain-language partial-coverage notices, maker-checker clarity | Review Queue, Forms, RoadSync | Preserve maker-checker disclosures & honest missing-data labels |
| 26 | **WCAG 2.2 AA & Radix UI** | https://www.w3.org/TR/WCAG22/ | 2026-12-02 | Public standard | Focus traps, `aria-current="page"`, keyboard map-list fallback, 44px mobile touch targets | All 5 Workspaces | Verify keyboard navigation & mobile bottom-sheet ergonomics |
