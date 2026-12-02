# INFRAOS V2 — Phase 04 Data Contracts & Query Key Preservation

**Date:** 2026-12-02  
**Hard Rule:** Zero backend API contract changes, zero schema changes, zero new npm dependencies, zero client-side security bypassing.

---

## 1. ProjectTrace (`apps/web/src/components/projects/`)

| Route | Component | API & Query Key Contract (Preserve Exactly) | Security & Integrity Guardrails |
|---|---|---|---|
| `/projects` | `projects-page-client.tsx` | `fetchProjects(toProjectListRequest(state))` · `projectListQueryKey(epoch, userId, roleKey, qs)` | URL-synced `ProjectListState`; server-side pagination/filtering; never run client-side "all" filter over partial page |
| `/projects/new` | `project-create-page-client.tsx`, `project-create-form.tsx` | Existing create mutation & validation schema | Duplicate-submit protection; no fake autosave/draft persistence |
| `/projects/[id]/edit` | `project-edit-page-client.tsx`, `project-edit-form.tsx` | Existing update mutation & validation | Preserve mandatory fields, geometry picker, and role checks |
| `/projects/reviews` | `review-queue-client.tsx` | Existing review queue API | Preserve maker-checker & role-gated approval transitions |
| `/projects/[id]/*` | `project-record-tabs.tsx`, `project-overview-client.tsx`, `project-milestones-client.tsx`, `project-timeline-client.tsx`, `project-progress-client.tsx`, `project-activity-client.tsx`, `project-review-client.tsx` | Existing per-project hooks & `canLinkTimeline`, `hintInspections`, `canHintFinance`, `canHintRisk` | Keep physical, financial, claimed, and verified progress strictly separated; never fabricate actual dates |

## 2. RoadSync Hub & Conflict Lab (`apps/web/src/components/roadsync/`)

| Route | Component | API & Query Key Contract (Preserve Exactly) | Security & Integrity Guardrails |
|---|---|---|---|
| `/roadsync` & `/roadsync/dashboard/brief` | `command-center.tsx`, `dashboard-brief.tsx` | `fetchOverview`, `fetchDashMap`, `fetchCalendar`, `fetchDashAgencies`, `dashboardCsvPath` · `keys.key("dash-*", qs)` | Preserve `PartialScanBanner`, `STALE_MS`, widget visibility store, CSV export; never invent avoided conflicts or savings |
| `/roadsync/work-requests*` | `work-requests-list-client.tsx`, `work-request-detail-client.tsx`, `work-request-wizard.tsx` | Existing work-request list/detail/create APIs & `workRequestQueryKey` | Preserve geometry validation, schedule rules, and agency scope |
| `/roadsync/coordination*`, `/roadsync/approvals`, `/roadsync/history` | `coordination-hub.tsx`, `negotiation-room.tsx`, `approvals-queue.tsx`, `resolution-archive.tsx` | Existing coordination & approval APIs | Preserve approval gates & immutable audit history |
| `/roadsync/conflicts`, `/roadsync/conflicts/[id]` | `conflict-inbox.tsx`, `conflict-dossier.tsx`, `conflict-map.tsx` | `fetchDossier`, `fetchRecordMap`, `fetchConflictCoordination`, `fetchCachedAdvisor` + optimistic-concurrency `version` mutations | Preserve `409` stale handling, partial-scan warnings, and agency permissions |
| `/roadsync/conflicts/[id]/lab`, `/advisor` | `scenario-lab.tsx`, `advisor-tab.tsx`, `schedule-advisor.tsx` | `runSimulation`, `saveScenario`, `removeScenario`, `fetchScenarios`, `fetchCachedAdvisor` | Clearly distinguish simulated outcomes from real records; never fabricate cost/carbon savings; never bypass approval to apply schedules |

## 3. InfraMap (`apps/web/src/components/inframap/`)

| Route | Component | API & Query Key Contract (Preserve Exactly) | Security & Integrity Guardrails |
|---|---|---|---|
| `/inframap` | `inframap-workspace.tsx`, `inframap-map.tsx`, `inframap-deck.tsx`, `filter-panel.tsx`, `feature-drawer.tsx`, `bottom-sheet.tsx` | `fetchLayers`, `fetchFacets`, `fetchFeatureDetail`, `fetchConflictEvidence`, `fetchExposure`, `fetchNearby`, `fetchSearch` · `useViewportData` | Preserve MapLibre GL JS engine, lazy-loaded chunks (`CommandPalette`, `MapBrief`, `DataHealth`, `PerfHud`), URL state (`serializeViewState`), `mapPaddingForSheet`, capped-result disclosures, and authorized GeoJSON properties |
