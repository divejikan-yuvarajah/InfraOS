# INFRAOS V2 — Dashboard Metric Registry (Phase 03)

**Date:** 2026-12-02  
**Audit Method:** Direct static inspection of all 6 production dashboard hooks and mappers under `apps/web/src/lib/projects/dashboard/`.  
**Hard Rule:** Every metric rendered on any Phase 03 dashboard MUST appear in **Section 1 (Verified Supported Metrics)**. Metrics in **Section 2 (Unsupported / Do Not Fabricate)** MUST NOT be rendered with synthetic or inferred values.

---

## 1. Verified Supported Metrics by Role

### 1.1 Project Manager (`use-pm-dashboard.ts` -> `PmDashboardModel`)
| Metric / Element | Field / Source | API Source | Scope | Fallback / Unavailable State | Target Route |
|---|---|---|---|---|---|
| Milestones Due (≤14d) | `data.milestones.dueWithin14Days` | `GET /api/v1/projects/dashboard` | `data.scope` (server-enforced) | `null` -> renders `—` + partial notice | `/projects/{id}/milestones` or `/projects` |
| Overdue Milestones | `data.milestones.overdue` | `GET /api/v1/projects/dashboard` | `data.scope` | `null` -> renders `—` + partial notice | `/projects/{id}/milestones` or `/projects` |
| Pending Reviews | `data.reviews.pending` | `GET /api/v1/projects/dashboard` | `data.scope` | `null` -> renders `—` + partial notice | `/projects/reviews` |
| Critical / High Conflicts | `conflictSummary.criticalHigh` | `GET /api/v1/roadsync/conflicts/summary` | Server-scoped | `null` -> renders `—` + partial notice | `/roadsync/conflicts` |
| Priority Action Queue | `overdue` + `due` milestones, pending `reviews`, open `conflicts` (`ackStatus === "pending"`) | Dashboard + RoadSync records (`page=1&limit=3`) | Server-scoped (capped at `QUEUE_LIMIT = 8`, total in `queueTotal`) | Empty state if 0 items | Item-specific deep links |
| Portfolio Status Distribution | `statusBars[]` (`status`, `count`, `width`) | `GET /api/v1/projects/dashboard` | `data.counts` | Hidden/empty when `total === 0` | `/projects?status={status}` |
| Recent Projects Register | `recent[]` (`id`, `title`, `code`, `status`, `updatedAt`) | `GET /api/v1/projects/dashboard` | Server-scoped | Empty state when `isEmpty` | `/projects/{id}` |
| Data Freshness & Scope | `asOf`, `scope`, `updatedAt`, `stale`, `partial` | Query metadata + payload | Server-enforced | `stale` banner on refresh error | Inline header |

### 1.2 Super Admin (`use-super-dashboard.ts` -> `RoleDashboardModel`)
| Metric / Element | Field / Source | API Source | Scope | Fallback / Unavailable State | Target Route |
|---|---|---|---|---|---|
| Pending Registrations | `registrations.counts.pending` | `fetchAdminRegistrations({ status: "PENDING", limit: 5 })` | Platform-wide (Super Admin) | `null` -> `copy.unavailable` | `/admin/registrations` |
| Total Agencies | `agencies.data.total` | `fetchAgencies({ page: 1 })` | Platform-wide | `null` -> `copy.unavailable` | `/admin/agencies` |
| Staff Accounts | `users.data.total` | `fetchAdminUsers({ page: 1 })` | Platform-wide | `null` -> `copy.unavailable` | `/admin/users` |
| System Health Probe | `health.isSuccess ? healthOk : healthDown` | `GET /api/v1/health` | Platform health | `undefined` -> `copy.unavailable` | `/admin/system` |
| Pending Registration Queue | `registrations.items` filtered `status === "PENDING"` (`fullName`, `organizationName`) | `fetchAdminRegistrations` | Platform-wide (up to `QUEUE_LIMIT`) | `queueUnavailable` when source fails | `/admin/registrations` |
| Failed Sign-Ins (7d) | `governance.failedLoginCount7d` | `fetchAdminGovernance()` | Platform-wide | `null` -> `copy.unavailable` | `/admin/audit-logs` |
| Recent Sensitive Actions | `governance.recentSensitiveActions` (up to 6: `action`, `resourceType`, `timestamp`) | `fetchAdminGovernance()` | Platform-wide | Empty list if none / unavailable | `/admin/audit-logs` |

### 1.3 Gov Admin (`use-gov-dashboard.ts` -> `RoleDashboardModel`)
| Metric / Element | Field / Source | API Source | Scope | Fallback / Unavailable State | Target Route |
|---|---|---|---|---|---|
| Pending Approvals / Reviews | `data.reviews.pending` | `GET /api/v1/projects/dashboard` | National (`data.scope`) | `null` -> `copy.reviewsUnavailable` | `/projects/reviews` |
| Critical / High Conflicts | `conflictSummary.criticalHigh` | `GET /api/v1/roadsync/conflicts/summary` | National | `null` -> `copy.conflictsUnavailable` | `/roadsync/conflicts` |
| Delayed Projects | `data.counts.delayed` | `GET /api/v1/projects/dashboard` | National | Always present when dashboard loads | `/projects?status=DELAYED` |
| Stored PAID Expenditure (Provisional) | `formatLkrMinor(data.finance.storedPaidAmountMinor, locale)` | `GET /api/v1/projects/dashboard` | National (`coverage.finance`) | `null` -> `financeUnavailable` (withheld) or `financeSourceDown` | `/finance` |
| Executive Attention Queue | Pending `reviews` + severe `conflictRecords` | Dashboard + RoadSync records (`page=1&limit=3`) | National (up to `QUEUE_LIMIT`) | `queueNote` discloses missing sources or latest-only cap | `/projects/{id}/review`, `/roadsync/conflicts/{id}` |
| National Project Status Breakdown | `projectStatusRows(data, copy)` | `GET /api/v1/projects/dashboard` | National | Empty when `counts.total === 0` | `/projects?status={status}` |
| Recent National Projects | `recentProjectsActivity(data, copy)` | `GET /api/v1/projects/dashboard` | National | Empty when `isEmpty` | `/projects/{id}` |

### 1.4 Agency Officer (`use-agency-dashboard.ts` -> `RoleDashboardModel`)
| Metric / Element | Field / Source | API Source | Scope | Fallback / Unavailable State | Target Route |
|---|---|---|---|---|---|
| Conflicts Awaiting Ack | `conflictSummary.needsMyAck` | `GET /api/v1/roadsync/conflicts/summary` | Agency-scoped (server-enforced) | `null` -> `copy.conflictsUnavailable` | `/roadsync/conflicts` |
| Coordination Needs Response | `coordSummary.needsMyResponse` | `fetchHubSummary()` | Agency-scoped | `null` -> `copy.unavailable` | `/roadsync/coordination` |
| Work Requests Total | `workRequests.total` | `fetchWorkRequests("page=1&limit=6")` | Agency-scoped | `null` -> `copy.unavailable` | `/roadsync/work-requests` |
| Milestones Due (≤14d) | `data.milestones.dueWithin14Days` | `GET /api/v1/projects/dashboard` | Agency-scoped | `null` -> `copy.milestonesUnavailable` | `/projects` |
| Agency Coordination Queue | Overdue milestones + conflicts needing ack + `DRAFT` work requests | Dashboard + RoadSync conflicts + Work Requests | Agency-scoped (up to `QUEUE_LIMIT`) | `queueNote` discloses partial sources | Deep links to milestone / conflict / work request |
| Work Request Pipeline by Status | `workRequests.counts.byStatus` (`status`, `count`, `width`) | `fetchWorkRequests` | Agency-scoped | `mainUnavailable` when source fails | `/roadsync/work-requests` |
| Recent Work Requests | `workRequests.workRequests[]` (`referenceNo`, `projectTitle`, `status`, `updatedAt`) | `fetchWorkRequests` | Agency-scoped | Empty when `isEmpty` | `/roadsync/work-requests/{id}` |

### 1.5 Contractor (`use-contractor-dashboard.ts` -> `RoleDashboardModel`)
| Metric / Element | Field / Source | API Source | Scope | Fallback / Unavailable State | Target Route |
|---|---|---|---|---|---|
| Assigned Projects | `data.assignedToYou ?? data.counts.total` | `GET /api/v1/projects/dashboard` | Assigned-only (server-enforced) | Always present when dashboard loads | `/projects` |
| Milestones Due (≤14d) | `data.milestones.dueWithin14Days` | `GET /api/v1/projects/dashboard` | Assigned-only | `null` -> `copy.milestonesUnavailable` | `/projects` |
| Overdue Milestones | `data.milestones.overdue` | `GET /api/v1/projects/dashboard` | Assigned-only | `null` -> `copy.milestonesUnavailable` (+ `plannedMeaning` helper) | `/projects` |
| Reported 100% Still Open | `data.physical.reportedAt100StillNotCompleted` | `GET /api/v1/projects/dashboard` | Assigned-only | Always present (+ `physicalMeaning` helper) | `/projects` |
| Milestone Commitment Queue | `milestoneQueue(data, copy)` (overdue + due milestones) | `GET /api/v1/projects/dashboard` | Assigned-only (up to `QUEUE_LIMIT`) | `queueNote: copy.submissionsUnavailable` (explicitly states no submissions API exists) | `/projects/{id}/milestones` |
| Assigned Project Status Breakdown | `projectStatusRows(data, copy)` | `GET /api/v1/projects/dashboard` | Assigned-only | Empty when `counts.total === 0` | `/projects?status={status}` |
| Recent Assigned Projects | `recentProjectsActivity(data, copy)` | `GET /api/v1/projects/dashboard` | Assigned-only | Empty when `isEmpty` | `/projects/{id}` |

### 1.6 Inspector (`use-inspector-dashboard.ts` -> `RoleDashboardModel`)
| Metric / Element | Field / Source | API Source | Scope | Fallback / Unavailable State | Target Route |
|---|---|---|---|---|---|
| Inspections Due Today | `my.today.length` | `fetchMyWork()` (`/api/v1/inspections/my`) | Assigned inspector | Always present when `my` loads | `/inspections/my` |
| Inspections In Progress | `my.inProgress.length` | `fetchMyWork()` | Assigned inspector | Always present | `/inspections/my` |
| Revisions Required | `my.revisions.length` | `fetchMyWork()` | Assigned inspector | Always present | `/inspections/my` |
| Awaiting Review | `summary.counts.awaitingReview` | `fetchSummary({})` (`/api/v1/inspections/summary`) | Server-scoped | `null` -> `copy.unavailable` | `/inspections` |
| Field Inspection Agenda | Deduplicated `my.overdue` -> `my.revisions` -> `my.today` -> `my.inProgress` | `fetchMyWork()` | Assigned inspector (up to `QUEUE_LIMIT`) | Empty when 0 active assignments | `/inspections/{id}` |
| Verification Gaps (Claimed vs. Verified) | `summary.verificationGaps[]` (`claimedPercent`, `verifiedPercent`, `projectTitle`) | `fetchSummary({})` | Server-scoped | `attentionClear` if 0 gaps; `unavailable` if summary fails | `/inspections/{id}` |
| Recent Inspection Decisions | `my.recentDecisions[]` (`title`, `inspectionNo`, `status`, `inspectionDate`) | `fetchMyWork()` | Assigned inspector | Empty when `isEmpty` | `/inspections/{id}` |

---

## 2. Unsupported Metrics — Explicitly Excluded (Do Not Fabricate)

The following metrics **do not exist** in the current backend payloads and **must never be invented or faked** in Phase 03 production dashboards:

1. **Historical Period-over-Period Trend Deltas (`+12% vs last month`, sparklines)** — none of the 6 dashboard endpoints return historical time-series arrays.
2. **Contractor Document/Progress Submission Queue** — `use-contractor-dashboard.ts` explicitly documents: *"No data source exists for required submissions or progress updates, so that is said plainly."*
3. **Real-Time Security Alert / SIEM Threat Score** — `use-super-dashboard.ts` explicitly documents: *"There is no security-alert feed, so security shows real failed sign-ins and sensitive actions only."*
4. **Live Server CPU / Memory / Latency Telemetry** — `/api/v1/health` returns a boolean/status probe only, not infrastructure telemetry.
5. **Budget Allocation / Committed vs. Disbursed Variance Ratios** — `data.finance` on the dashboard payload exposes `storedPaidAmountMinor` (provisional PAID total) only; full financial breakdowns live on `/finance`.
6. **Regional / District GeoJSON Polygon Counts on `/dashboard`** — `GET /api/v1/projects/dashboard` does not return per-district GeoJSON coordinates; spatial exploration links directly to `/map` and `/roadsync/conflicts`.
7. **Combined Claimed/Verified Progress Score** — `use-inspector-dashboard.ts` enforces that claimed and verified progress are always shown separately and never merged.
