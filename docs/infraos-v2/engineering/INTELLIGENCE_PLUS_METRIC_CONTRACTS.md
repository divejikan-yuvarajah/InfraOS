# INFRAOS V2 — Intelligence Plus Pro: Metric & Visualization Data Contracts

**Date:** 2026-12-03  
**Chart Library (Installed):** `recharts@3.11.3` via existing lazy wrappers (`apps/web/src/components/charts/lazy.tsx`) + `ChartCard` + `ChartDataTable` (tabular alternative). **No new charting libraries will be installed.**  
**Core Rule:** Every chart and metric must be derived strictly from authorized backend records. Never invent trends, growth deltas, live telemetry, or portfolio totals from a single paginated page.

---

## 1. Project Overview Data Corrections (Mandatory P1 Fixes)

| Metric / Visual | Previous Bug (`project-overview-client.tsx`) | Corrected Intelligence Plus Contract | Units & Edge-Case Behavior |
|---|---|---|---|
| **Schedule Elapsed %** | Used `new Date(project.updatedAt).getTime()` as "now" and clamped `Math.min(100, ...)` (`lines 214–222`). | Compute against explicit labeled **As-Of Date** (`actualEndDate` if `COMPLETED`, otherwise current evaluation date in `Asia/Colombo` / UTC ISO displayed in subtitle). **Do NOT clamp >100% numerically** — display exact value (e.g., `124% — 24% overdue`) while saturating the visual bar track at 100% with an explicit overrun badge. | `%` (integer); if `startDate` or `plannedEndDate` missing/invalid → `Unavailable (dates not set)`. Never equate elapsed time with physical completion. |
| **Reported Physical Progress** | Duplicated 4 times across KPI, full bar, chart, and right-column card. | Single authoritative display in Top Progress Band + paired comparison chart (`Reported` vs `Verified`). | `0–100%` (`project.physicalProgress`), explicitly labeled **Reported (unverified)**. |
| **Verified Physical Progress** | Buried as small inline chip (`line 252`). | Promoted alongside Reported Progress in Top Progress Band + paired comparison bar. | `0–100%` from `VerifiedProgressChip` inspection verification API; if no verified inspection → `Unverified (0 verified inspections)`. |
| **Financial Disbursement %** | Duplicated 3+ times; clamped at 100%. | Single Financial Progress figure in Top Band + Financial Ledger summary card. Preserve values `>100%` numerically with explicit **Over-budget** warning badge. | `%` + `LKR` (`tabular-nums`); explicitly labeled **Provisional recorded PAID** vs **Approved budget**. If `withheld: true` (lacks `finance.budget.read`) → render `Withheld (permission scoped)` without zero-filling. |
| **Geometry Metadata** | Occupied slot #2 of the top 4-card KPI strip (`"LineString · 4 points"`). | Demoted to Location & Spatial Evidence panel in lower grid (paired with optional lazy map preview when geometry exists). | GeoJSON type + coordinate count; if absent → `No geometry attached`. |

---

## 2. Six Role Dashboards — Analytic & Chart Contracts

| Role Dashboard | Analytic Visual | Chart Type | Authoritative Endpoint / Fields | Permitted Scope | Denominator & Partial-Data Rule | Empty / Unavailable / Withheld State |
|---|---|---|---|---|---|---|
| **Super Admin — Platform Intelligence Centre** | Agency & Role Distribution | Horizontal Sorted `BarChart` + `ChartDataTable` toggle | `GET /api/v1/projects/dashboard` + `GET /api/v1/admin/agencies` + `GET /api/v1/admin/users` (counts by agency/status) | `PLATFORM` | Complete platform counts; if list is paginated, label `Showing top N agencies (of total)` | Honest empty state + link to `/admin/agencies` |
| **Super Admin** | Platform Action & Governance Queue | `ActionQueue` + Audit Chronology | `GET /api/v1/admin/registrations?status=PENDING`, `GET /api/v1/admin/audit-logs`, `GET /api/v1/health` | `PLATFORM` | Point-in-time liveness only for `/health` (`Not instrumented` for historical uptime %) | Concise `No pending registrations` |
| **Gov Admin — National Portfolio Intelligence** | Portfolio Status by Agency | Stacked Horizontal `BarChart` + `ChartDataTable` | `GET /api/v1/projects/dashboard` (`statusCounts`, agency breakdown) | `ORGANIZATION` | Total projects inside org scope; exact count denominator shown in subtitle | `No projects in organization scope` |
| **Gov Admin** | Financial Allocation & Risk Distribution | Paired `BarChart` (Approved vs Recorded Paid LKR) + Risk Severity Strip | `GET /api/v1/finance/summary` + `GET /api/v1/risk/summary` | `ORGANIZATION` | Explicitly labeled `Provisional recorded PAID`; omit if `withheld` | `Financial summary unavailable` with retry |
| **Project Manager — Project Delivery Command** | Milestone & Verified Progress Tracks | `DeliveryTrackList` + `ScheduleRibbon` (time-scaled) | `GET /api/v1/projects` (scoped) + milestone counts (`plannedDate`, `status`) | `ASSIGNED_PROJECT` write / `AGENCY` read | Distinguish `Assigned to you` vs `Agency read-only` counts | If 0 assigned projects: concise explanation + `Create Draft Project` CTA (never substitute another agency) |
| **Agency Officer — Coordination Intelligence** | Work-Request Pipeline & Conflict Severity | Horizontal `BarChart` (pipeline stages) + `DonutChart` (≤4 conflict severities) | `GET /api/v1/roadsync/dashboard` (`workRequestsByStatus`, `conflictsBySeverity`) | `AGENCY` | Complete agency pipeline count; donut restricted to ≤4 severity categories with total in center | `No active spatial conflicts detected` |
| **Contractor — Delivery & Commitments** | Assigned Commitments & Payment Status | `CommitmentHeroStrip` + Milestone Progress List | `GET /api/v1/projects` (assigned) + authorized payment status | `ASSIGNED_PROJECT` | Honors `MATCH_NONE` when `Contractor.userId` is unlinked; never fabricates commitments | Honest `No projects currently linked to your contractor account` + contact agency officer guidance |
| **Inspector — Field Intelligence Centre** | Inspection Agenda & Verification Split | Mobile-first `ActionQueue` (Due / Overdue / Completed) + Paired Observed vs Verified bar | `GET /api/v1/inspections` (assigned `inspectorId`) | `ASSIGNED_INSPECTION` | Exact assigned inspection count; due/overdue computed from `scheduledDate` vs labeled as-of date | `No inspections assigned` + link to `/inspections` |

---

## 3. Universal Chart Craftsmanship Rules

1. **Height & Density:** Desktop chart height `220px–280px` (`min-h-[220px]`); never stretch short panels to match tall charts.
2. **Typography & Formatting:** All axis ticks, tooltips, and KPI values use `font-variant-numeric: tabular-nums` (`Geist Mono` for identifiers/LKR/percentages).
3. **Color Semantics:** Use existing theme-aware `--chart-1..6` tokens; reserve risk red (`--status-danger`) **exclusively** for overdue/critical/risk states, never for arbitrary categories.
4. **Accessible Tabular Equivalent:** Every `ChartCard` exposes a keyboard-accessible `Data Table` toggle (`ChartDataTable`) so screen-reader, keyboard, and touch users have 100% equivalent record access.
5. **No Over-Fetching (`ProjectDashboard`):** In Stage C, gate top-level `ProjectDashboard` queries with `enabled: effectiveView === "OVERVIEW"` so role dashboards do not fire 5 redundant overview queries on mount.
