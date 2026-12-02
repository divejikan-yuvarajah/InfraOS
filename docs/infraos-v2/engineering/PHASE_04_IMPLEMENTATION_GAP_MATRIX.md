# INFRAOS V2 — Phase 04 Implementation Gap Matrix (Phase 04B Audit)

**Date:** 2026-12-02  
**Audit Scope:** Line-by-line comparison of all 5 approved Phase 04 finalists (`five-workspace-finalists.html`) against the actual implemented React components in `apps/web/src/components/`.

---

## 1. Gap Classification Matrix

| Workspace | Approved Feature / Visual Pattern | Route | Source Component | Phase 04A Status | Phase 04B Action |
|---|---|---|---|---|---|
| **Portfolio Explorer** | Full-width server-paginated register (`DataTable`) + density toggle | `/projects` | `projects-page-client.tsx` | Existing functionality preserved | Retained + verified |
| **Portfolio Explorer** | Slide-over Evidence Lens Quick-View Drawer (`Escape` close, focus management, zero extra fetches) | `/projects` | `project-quick-view-drawer.tsx` | **Fully implemented** | Verified with 2 unit tests + live authenticated browser capture |
| **Portfolio Explorer** | Active filter chips + honest `Showing X–Y of Z` count + InfraMap link | `/projects` | `projects-page-client.tsx` | **Fully implemented** | Verified |
| **Portfolio Explorer** | Create / Edit / Review grouped forms & maker-checker workflows | `/projects/new`, `/[id]/edit`, `/reviews` | `project-create-form.tsx`, `project-edit-form.tsx`, `review-queue-client.tsx` | Existing functionality preserved | Harmonized via `RecordHeader` + `tokens.css` |
| **Project Studio** | Persistent sticky `Project Context Bar` across all 9 child routes | `/projects/[id]/*` | `project-record-tabs.tsx`, `record-ui.tsx` | **Fully implemented** | Verified across child routes |
| **Project Studio** | Asymmetric `8/4` Overview + strictly separated Physical / Verified / Financial progress | `/projects/[id]/overview` | `project-overview-client.tsx` | Existing functionality preserved | Verified `lg:col-span-8` / `lg:col-span-4` + `VerifiedProgressChip` |
| **Project Studio** | Planned vs. Actual Milestone & Timeline views | `/projects/[id]/milestones`, `/timeline` | `project-milestones-client.tsx`, `project-timeline-client.tsx` | Existing functionality preserved | Verified |
| **RoadSync Hub** | Civic Atlas semantic header, connected KPI strip, zero dark-navy gradient/glassmorphism | `/roadsync` | `command-center.tsx`, `mission-control-roadsync-dashboard.css` | Styling changes only (Phase 04A) | Verified action-first `Attention` rail + `PartialScanBanner` + live capture |
| **RoadSync Hub** | Work request register, geometry wizard, coordination & approvals | `/roadsync/work-requests*`, `/coordination*`, `/approvals` | `work-requests-list-client.tsx`, `coordination-hub.tsx`, `approvals-queue.tsx` | Existing functionality preserved | Verified |
| **Conflict Lab** | **3-Pane Investigation Workspace** (Left Evidence Stack + Center MapLibre Canvas + Right Resolution Desk) | `/roadsync/conflicts/[id]` | `conflict-dossier.tsx` | **Not implemented** (was 2-col map + 10-tab stack) | **IMPLEMENTING IN PHASE 04B** — adding persistent Left Evidence Stack + Center Map/Tabs + Right Resolution Desk |
| **Conflict Lab** | **Bottom Expandable Schedule Overlap Ribbon** | `/roadsync/conflicts/[id]` | `conflict-dossier.tsx` (`ScheduleOverlapChart`) | **Partially implemented** (buried inside Overview tab) | **IMPLEMENTING IN PHASE 04B** — elevating into dedicated full-width bottom Schedule Overlap Ribbon with honest missing-interval fallback |
| **Conflict Lab** | `SIMULATED — NOT APPLIED` disclaimer + tokenized Scenario Comparison Matrix | `/roadsync/conflicts/[id]/lab` | `scenario-lab.tsx`, `mission-control-roadsync-lab.css` | **Fully implemented** | Verified with `roadsync-isolation.test.ts` write-spy |
| **InfraMap Studio** | Full-height MapLibre canvas, collapsible Layer Dock, keyboard-resizable `FeatureDrawer` (`340–520px`), `BottomSheet`, `SavedViews`, `DataHealth`, `CommandPalette` | `/inframap` | `inframap-workspace.tsx`, `feature-drawer.tsx`, `mission-control-inframap.css` | Existing functionality preserved + Civic Atlas light/dark tokenization | Verified zero canvas inversion + live authenticated browser capture |
| **Live E2E** | Authenticated multi-role browser testing against isolated local MongoDB | All routes | Isolated `MongoMemoryServer` harness | **Not implemented** (deferred in Phase 03/04A) | **RESOLVING IN PHASE 04B** — isolated `127.0.0.1` `MongoMemoryServer` + Express API + Next.js + Chrome headless capture |

---

## 2. Unsupported by Current Data Contracts (Explicitly Not Fabricated)

1. **Automated Cost / Carbon Savings in Scenario Lab:** Backend simulator returns severity/overlap deltas only; no financial or carbon figures are invented.
2. **Inferred Project Dependencies / Critical Path:** Rendered strictly when backend dependency records exist (`projects-dependencies`).
3. **Full-Portfolio Client-Side Filtering on `/projects`:** Server-paginated; counts always display `Showing X–Y of Z`.
