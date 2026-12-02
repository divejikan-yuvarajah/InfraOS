# INFRAOS V2 — Role Dashboard Specifications (Phase 03 Finalists)

**Date:** 2026-12-02  
**Design System:** Civic Atlas Enterprise — Intelligence Edition (built directly on Phase 02 `apps/web/src/styles/tokens.css`).  
**Viewports Specified:** Desktop Light (`1440×900`), Desktop Dark (`1440×900`), Mobile (`390×844`).

---

## 1. Shared Visual Tokens & Typography Contract

- **Surfaces:** Canvas `var(--surface-canvas)`, Elevated Card `var(--surface-elevated)`, Subtle Row/Track `var(--surface-subtle)`, Hairline Border `1px solid var(--border-subtle)`.
- **Typography:** Primary Ink `var(--text-primary)`, Secondary `var(--text-secondary)`, Muted/Eyebrow `var(--text-tertiary)`. All numeric KPIs, counts, percentages, and timestamps MUST use `font-variant-numeric: tabular-nums`.
- **Semantic Status Pills:** Always combine background tint + accessible foreground text + label (`danger`, `warning`, `info`, `success`, `neutral`). Never use color-only indicators.
- **No Fake Data:** Every null/missing source renders `—` with its exact localized `unavailableReason`. No synthetic trend percentages or sparklines.

---

## 2. Finalist Specifications (All 6 Roles)

### 2.1 Project Manager — *Delivery Tracks* (`pm-dashboard.tsx`)
- **Header (`AtlasContextBar`):** Scope eyebrow (`scope`), title (`copy.pmTitle`), `DataFreshness` (`asOf`, `updatedAt`, `stale`), `PerspectiveSwitcher` slot, quick CTA (`+ New Project` / `/projects`).
- **Band 1 (`SignalStrip`, 4-col desktop / 2×2 mobile):** `Milestones Due ≤14d`, `Overdue` (danger highlight if > 0), `Pending Reviews`, `High/Critical Conflicts`. Clicking any cell navigates to its verified `href`.
- **Band 2 (`grid-cols-1 lg:grid-cols-12`, 8/4 split):**
  - **Left 8 cols (`DeliveryTrackList`):** `statusBars` proportional horizontal bars (`count`, `width`, clickable link to `/projects?status={status}`) + total portfolio count badge.
  - **Right 4 cols (`DecisionRail`):** Prioritized `queue` (up to 8 items, header shows `queueTotal`), badges for `overdue` / `due` / `review` / `conflict`, due date in tabular format, `partial` source notice when `!milestones || !reviews || !conflictSummary`.
- **Band 3 (12 cols, `ProjectRegisterTable`):** Compact scannable table of `recent[]` (`code` in mono, `title`, `status` badge, formatted `updatedAt`, row link to `/projects/{id}`).

### 2.2 Super Admin — *Governance Console* (`super-dashboard.tsx`)
- **Header (`AtlasContextBar`):** Platform scope eyebrow, Super Admin title, `Stored records` badge, `DataFreshness`, `PerspectiveSwitcher`, quick link to `/admin/registrations`.
- **Band 1 (`SignalStrip`, compact 4-col / 2×2 mobile):** `Pending Registrations`, `Agencies`, `Staff Accounts`, `System Health` (`Healthy` / `Unavailable` pill).
- **Band 2 (Primary Anchor — 12 cols, `GovernanceTable`):** Full-width scannable pending registrations table (`fullName`, `organizationName`, `Registration` badge, `Review →` link to `/admin/registrations`). Shows `queueUnavailable` if registrations API failed, or calm empty state if 0 pending.
- **Band 3 (`grid-cols-1 lg:grid-cols-12`, 7/5 split):**
  - **Left 7 cols (`PlatformPosturePanel`):** `mainRows` — Live `/api/v1/health` status row + `Failed Sign-Ins (7d)` tabular row linking to `/admin/system` and `/admin/audit-logs`.
  - **Right 5 cols (`EvidenceLens`):** `activity` stream of up to 6 `recentSensitiveActions` (`action`, `resourceType`, `timestamp`) linking to `/admin/audit-logs`.

### 2.3 Gov Admin — *National Portfolio Atlas* (`gov-dashboard.tsx`)
- **Header (`AtlasContextBar`):** National scope eyebrow, Gov Admin title, `Stored records` badge, `DataFreshness`, `PerspectiveSwitcher`.
- **Band 1 (`grid-cols-1 lg:grid-cols-12`, 8/4 split):**
  - **Left 8 cols (`SpatialPulsePanel`):** `mainRows` national project status distribution bars + quick spatial & executive jump-off strip (`GIS Map Explorer -> /map`, `Conflict Register -> /roadsync/conflicts`, `Finance Overview -> /finance`).
  - **Right 4 cols (`PortfolioSignalsRail`):** Vertical hairline-separated executive KPIs: `Pending Approvals`, `Critical Conflicts`, `Delayed Projects`, and `Stored PAID Expenditure (Provisional)` with explicit `helperText` or `financeUnavailable` / `financeSourceDown` fallback.
- **Band 2 (`grid-cols-1 lg:grid-cols-12`, 7/5 split):**
  - **Left 7 cols (`DecisionRail`):** Executive attention queue (pending reviews + severe conflicts) with `queueNote` disclosing partial/latest-only constraints.
  - **Right 5 cols (`CompactActivityList`):** Recent national projects linking to `/projects/{id}`.

### 2.4 Agency Officer — *Coordination Desk* (`agency-dashboard.tsx`)
- **Header (`AtlasContextBar`):** Agency-scoped eyebrow (`scopeLine` with `agencyId`), Agency Officer title, `DataFreshness`, `PerspectiveSwitcher`.
- **Band 1 (Primary Anchor — `grid-cols-1 lg:grid-cols-12`, 7/5 split):**
  - **Left 7 cols (`CoordinationQueuePanel`):** Action-first triage queue (overdue milestones + conflicts awaiting agency ack + `DRAFT` work requests) with `queueNote` and `View all -> /roadsync/work-requests`.
  - **Right 5 cols (`DeliveryTrackList`):** Work Request Pipeline (`mainRows` from `workRequests.counts.byStatus`) with `mainUnavailable` fallback.
- **Band 2 (`SignalStrip`, 4-col / 2×2 mobile):** `Conflicts Awaiting Ack`, `Coordination Needs Response`, `Work Requests`, `Milestones Due ≤14d`.
- **Band 3 (12 cols, `CompactActivityList` / Register):** Recent agency work requests (`referenceNo`, `projectTitle`, status badge, `updatedAt`, link to `/roadsync/work-requests/{id}`).

### 2.5 Contractor — *Execution Board* (`contractor-dashboard.tsx`)
- **Header (`AtlasContextBar`):** Assigned scope eyebrow, Contractor title, `Stored records` badge, `DataFreshness`, `PerspectiveSwitcher`.
- **Band 1 (`CommitmentHeroStrip`, 12 cols):** Accent-ruled hero summary elevating `Assigned Projects` count, `Reported 100% Still Open` count (with `physicalMeaning`), and the **first/next urgent milestone** from `queue[0]` (title, due date, direct deep link) — or calm "No urgent milestones" state.
- **Band 2 (`grid-cols-1 lg:grid-cols-12`, 7/5 split):**
  - **Left 7 cols (`DecisionRail`):** Chronological milestone commitments queue (`overdue` + `due`) with explicit `queueNote` (`copy.submissionsUnavailable` — honestly noting no submissions API exists).
  - **Right 5 cols (`DeliveryTrackList` + Due/Overdue summary):** Assigned project status distribution (`mainRows`) + compact `Due ≤14d` and `Overdue` tabular figures.
- **Band 3 (12 cols, `CompactActivityList`):** Recent assigned projects linking to `/projects/{id}`.

### 2.6 Inspector — *Field Brief* (`inspector-dashboard.tsx`)
- **Header (`AtlasContextBar`):** Assigned field eyebrow, Inspector title, `DataFreshness`, `PerspectiveSwitcher`, quick link to `/inspections/my`.
- **Band 1 (Primary Anchor — `grid-cols-1 lg:grid-cols-12`, 7/5 split):**
  - **Left 7 cols (`FieldAgendaList`):** Action-first inspection agenda (`queue`: Overdue -> Revisions -> Due Today -> In Progress) with `>= 44px` touch rows, clear urgency badge, inspection number, date, and direct link to `/inspections/{id}`.
  - **Right 5 cols (Stacked Rail):**
    1. `VerificationGapList` (`mainRows`): Claimed vs. Verified progress rendered as **separate labeled pills** (never merged), with `mainUnavailable` (`attentionClear` or `unavailable`).
    2. `CompactActivityList`: `Recent Decisions` (`activity`) linking to `/inspections/{id}`.
- **Band 2 (`SignalStrip`, compact 4-col / 2×2 mobile):** `Due Today`, `In Progress`, `Revisions Needed`, `Awaiting Review`.
