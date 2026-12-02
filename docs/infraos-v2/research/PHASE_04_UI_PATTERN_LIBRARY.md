# INFRAOS V2 — Phase 04 UI Pattern Library (Spatial Operations Edition)

**Date:** 2026-12-02  
**Pattern Count:** 32 reusable patterns building on Phase 02 `tokens.css` and Phase 03 `intelligence-primitives.tsx`.

---

## A. ProjectTrace Portfolio Explorer & Forms (P01–P07)
| ID | Pattern | Sources | INFRAOS Civic Atlas Expression |
|---|---|---|---|
| **P01** | **Portfolio Explorer Header & Signal Strip** | v0, Linear, Phase 03 | Compact `AtlasContextBar` + connected 3–4 cell count/status strip (from loaded/API totals only, never fabricated) above full-width table. |
| **P02** | **High-Density Operational DataTable** | IBM Carbon, shadcn | Full-width `DataTable` with `comfortable`/`compact` density toggle, monospace project codes, right-aligned tabular dates/progress, and semantic `StatusBadge`. |
| **P03** | **Evidence Lens Quick-View Drawer** | Attio, v0, Radix | Slide-over right inspector (`420px`) displaying authorized `ProjectSummary` fields (code, agency, status, physical/financial progress, planned dates, deep links) without leaving `/projects`. |
| **P04** | **URL-Synced Faceted Filter Bar** | Vercel, shadcn | Single-row horizontal filter bar (search, status, type, sort, page size, reset) strictly bound to `serializeProjectListParams`. |
| **P05** | **Sectioned Enterprise Form Rail** | Stripe, GOV.UK | Grouped form sections (`Identity`, `Organizations`, `Infrastructure`, `Location/Geometry`, `Schedule`, `Finance`) with top validation summary and duplicate-submit lock. |
| **P06** | **Maker-Checker Review Desk** | GOV.UK, Procore | Split evidence + decision action bar preserving existing server-enforced review transitions and audit notes. |
| **P07** | **Honest Progress Pair Cell** | Procore, GOV.UK | Show physical vs. financial (or claimed vs. verified) as separate compact micro-bars/chips; never merge into an invented composite %. |

## B. Project Studio & Delivery Timeline (P08–P13)
| ID | Pattern | Sources | INFRAOS Civic Atlas Expression |
|---|---|---|---|
| **P08** | **Persistent Project Context Bar** | Linear, Procore | Sticky top studio header displaying project code (mono), title, `StatusBadge`, agency, last updated, authorized primary actions, and role-gated `ProjectRecordTabs`. |
| **P09** | **Asymmetric Studio Overview (`8/4`)** | Linear, Attio | Left 8-col Delivery Tracks + Key Milestones; right 4-col Metadata Inspector + Spatial/Related Record Links. |
| **P10** | **Planned vs. Actual Milestone Track** | Procore, Primavera | Dual-row visual bar distinguishing baseline planned window from actual completion date + overdue/incomplete semantic tags. |
| **P11** | **Interactive Schedule Scale & Today Line** | Linear, Procore | Scrollable timeline with date scale controls, crisp vertical `Today` marker, and contextual milestone selection without bypassing API validation. |
| **P12** | **Conditional Dependency Indicator** | Linear | Render predecessor/successor badges strictly when real dependency records exist in the payload. |
| **P13** | **Harmonized Child Studio Shell** | Civic Atlas | Consistent `ProjectContextBar` + `PanelShell` framing across `finance`, `inspections`, `risk`, `progress`, `activity`, and `review` child pages. |

## C. RoadSync Coordination Hub (P14–P19)
| ID | Pattern | Sources | INFRAOS Civic Atlas Expression |
|---|---|---|---|
| **P14** | **Coordination Hub Operational Header** | Palantir, Phase 03 | Replaces legacy dark `mission-control` chrome with Civic Atlas `AtlasContextBar`, range selector (`7d`/`30d`/`90d`/`12m`), refresh, CSV export, and `PartialScanBanner`. |
| **P15** | **Coverage Indicator Banner** | Palantir, GOV.UK | Preserves `PartialScanBanner` distinguishing complete scan, partial capped scan, unavailable source, and stale data. |
| **P16** | **Work Request Register** | IBM Carbon, shadcn | Clean full-width register (`Ref No`, `Category`, `Agency`, `Project`, `Planned Window`, `Priority`, `Conflict/Coord Status`) with conditional map jump when geometry exists. |
| **P17** | **Guided Geometry Work Request Wizard** | Stripe, MapLibre | Clean multi-section form with integrated MapLibre corridor/point picker, clear validation errors, and zero changes to detection logic. |
| **P18** | **Agency Coordination Desk** | Linear, Attio | Action-first queue highlighting affected agencies, acknowledgement SLAs, current stances, and explicit next authorized action. |
| **P19** | **Approvals & Audit Trail Panel** | GOV.UK, Datadog | Chronological decision trail preserving maker-checker rules and immutable history entries. |

## D. RoadSync Conflict Intelligence Lab (P20–P25)
| ID | Pattern | Sources | INFRAOS Civic Atlas Expression |
|---|---|---|---|
| **P20** | **3-Pane Conflict Investigation Workspace** | Autodesk, Palantir | Desktop: Left **Conflict Evidence Stack** (affected requests/agencies/factors) + Center **Spatial Investigation Canvas** (`ConflictMap`) + Right **Resolution Desk** (status, acks, authorized actions). |
| **P21** | **Schedule Overlap Ribbon** | Primavera, Procore | Bottom full-width parallel date tracks (`ScheduleOverlapChart`) visualizing temporal overlap between conflicting work requests. |
| **P22** | **Scenario Comparison Matrix** | Primavera, Datadog | Side-by-side comparison of **Current Recorded Baseline** vs. **Proposed Simulation Run(s)** with explicit `SIMULATED — NOT APPLIED` disclosure badge. |
| **P23** | **Lever Composer Rail** | Palantir, Stripe | Structured lever builder (`shift`, `hours`, `ghost`, `replay`) respecting `MAX_LEVERS` and date validation without altering production schedules. |
| **P24** | **Structured AI Advisor Card** | Datadog, GOV.UK | Clearly labeled advisory recommendations with evidence references, limitations banner, and human-in-the-loop handoff to Scenario Lab (never authoritative government decisions). |
| **P25** | **Optimistic Concurrency & Stale Conflict Toast** | Stripe, Radix | Preserves `version` conflict handling (`409` stale toast + automatic refresh) and accessible live regions. |

## E. InfraMap Spatial Intelligence Studio (P26–P32)
| ID | Pattern | Sources | INFRAOS Civic Atlas Expression |
|---|---|---|---|
| **P26** | **Full-Height Immersive Map Canvas** | ArcGIS Calcite, MapLibre | Edge-to-edge full-viewport map inside `AppShell` without wrapping the map in decorative cards or forcing page scroll. |
| **P27** | **Spatial Layer Dock (Collapsible Left)** | Kepler.gl, Calcite | Unified collapsible left dock (`Layers`, `Filters`, `Saved Views`, `Data Health`) with visibility toggles, opacity sliders, and explicit hidden/empty/unavailable states. |
| **P28** | **Edge-Docked Map Toolbar** | Calcite, MapLibre | Compact toolbar for search, zoom, reset north, fit bounds, basemap light/dark switch, and fullscreen — zero decorative/non-functional buttons. |
| **P29** | **Infrastructure Feature Inspector (Right Drawer)** | Calcite, Palantir | Resizable right-side `FeatureDrawer` showing authorized properties, geometry summary, source, last update, and deep links without resetting map camera on close. |
| **P30** | **Map <-> List & Hover/Select Synchronization** | Palantir, MapLibre | Distinct visual states for hovered vs. selected features, synchronized with search/list results and capped-dataset disclosure. |
| **P31** | **Theme-Safe Cartographic Palette** | Carto, Civic Atlas | Light & dark basemap switching with high-contrast infrastructure category strokes/symbols; never CSS-inverts the WebGL canvas. |
| **P32** | **Mobile GIS Bottom Sheet & List Fallback** | Calcite, WCAG 2.2 | Preserves `BottomSheet` with `mapPaddingForSheet` snap points + keyboard-accessible list fallback on `390px`/`320px` viewports. |
