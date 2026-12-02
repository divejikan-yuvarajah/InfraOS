# INFRAOS V2 — Dashboard Data Contracts & Preservation Guardrails (Phase 03)

**Date:** 2026-12-02  
**Objective:** Preserve 100% of existing API endpoints, React Query cache keys, RBAC/agency-scope enforcement, localization (`en`, `si`, `ta`), and unit-test contracts while upgrading dashboard UI composition.

---

## 1. Existing Hook & Query-Key Contracts (Do Not Break)

| Role | Entry Component | Hook / Mapper | React Query Keys (Shared Cache — Preserve Exactly) |
|---|---|---|---|
| **Project Manager** | `apps/web/src/components/dashboard/pm/pm-dashboard-container.tsx` -> `pm-dashboard.tsx` | `usePmDashboard()` / `mapPmDashboard()` | `["projects", "dashboard", epoch]`, `["roadsync", "conflicts-summary", epoch]`, `["roadsync", "conflicts-top", epoch]` |
| **Super Admin** | `apps/web/src/components/dashboard/super/super-dashboard.tsx` | `useSuperDashboard(locale)` / `mapSuperDashboard()` | `["projects", "dashboard", epoch]`, `["admin", "registrations", "dashboard", epoch]`, `["admin", "agencies", "dashboard", epoch]`, `["admin", "users", "dashboard", epoch]`, `["system", "health-probe"]`, `["admin", "governance", "dashboard", epoch]` |
| **Gov Admin** | `apps/web/src/components/dashboard/gov/gov-dashboard.tsx` | `useGovDashboard(locale)` / `mapGovDashboard()` | `["projects", "dashboard", epoch]`, `["roadsync", "conflicts-summary", epoch]`, `["roadsync", "conflicts-top", epoch]` |
| **Agency Officer** | `apps/web/src/components/dashboard/agency/agency-dashboard.tsx` | `useAgencyDashboard(locale, agencyId)` / `mapAgencyDashboard()` | `["projects", "dashboard", epoch]`, `["roadsync", "conflicts-summary", epoch]`, `["roadsync", "conflicts-top", epoch]`, `["roadsync", "coordination-summary", epoch]`, `["roadsync", "work-requests", "agency-officer", epoch]` |
| **Contractor** | `apps/web/src/components/dashboard/contractor/contractor-dashboard.tsx` | `useContractorDashboard(locale)` / `mapContractorDashboard()` | `["projects", "dashboard", epoch]` |
| **Inspector** | `apps/web/src/components/dashboard/inspector/inspector-dashboard.tsx` | `useInspectorDashboard(locale)` / `mapInspectorDashboard()` | `["inspections", "my", "dashboard", epoch]`, `["inspections", "summary", "dashboard", epoch]` |

---

## 2. View-Model Contracts & Architectural Strategy

### 2.1 Why Phase 03 Requires Zero Backend Changes
All 6 dashboard hooks already return rich, strongly typed, pure view models (`PmDashboardModel` and `RoleDashboardModel`) with:
- Server-enforced scope (`eyebrow` / `scope`)
- Explicit freshness (`asOf`, `updatedAt`, `stale`)
- Nullable KPI values with localized `unavailableReason` and `helperText`
- Prioritized `queue` items with `statusLabel`, `statusVariant`, `dueDate`, and `href`
- Primary breakdown rows (`statusBars` / `mainRows` with proportional `width`, optional `badge`, `unavailableText`)
- Chronological `recent` / `activity` streams

### 2.2 Composition Architecture (Distinct Role Workspaces, Shared Primitives)
Instead of routing all 5 non-PM roles through a single rigid `RoleDashboard` -> `DashboardLayout` vertical stack, Phase 03 will:
1. Keep `PmDashboardModel`, `RoleDashboardModel`, `PmDashboardState`, `RoleDashboardState`, and all 6 `use-*-dashboard.ts` hooks **100% backward-compatible** (all existing unit tests remain green without deleting or weakening assertions).
2. Add a clean set of **Civic Atlas Intelligence Edition** shared dashboard primitives under `apps/web/src/components/dashboard/primitives/` (or sibling modules in `components/dashboard/`):
   - `AtlasContextBar` (header with scope eyebrow, role title, `DataFreshness`, perspective switcher slot, role-specific quick actions)
   - `SignalStrip` (hairline-separated 4-metric bar with `tabular-nums`, honest-null fallback, 2×2 mobile grid)
   - `DeliveryTrackList` (proportional horizontal status/pipeline bars with right-aligned counts and filter links)
   - `DecisionRail` (prioritized queue rail with urgency badges, due dates, partial-source note, and `View all` link)
   - `GovernanceTable` (full-width scannable exception/approval table for Super Admin)
   - `EvidenceLens` (system health + 7d failed sign-ins + recent sensitive actions)
   - `VerificationGapList` (claimed vs. verified split display for Inspector)
   - `CompactActivityList` (scannable recent records/decisions stream)
   - `DashboardStateView` (unified `loading` skeleton, `forbidden`, `error` with retry, and `empty` state handling)
3. Give each of the 6 role components its **own distinct layout composition**:
   - `pm-dashboard.tsx` -> **Delivery Tracks** (`SignalStrip` + `8/4` Delivery Tracks & Decision Rail + Full-width Compact Project Register)
   - `super-dashboard.tsx` -> **Governance Console** (Compact `SignalStrip` + Full-width `GovernanceTable` primary anchor + `7/5` System/Security Status & Evidence Lens below)
   - `gov-dashboard.tsx` -> **National Portfolio Atlas** (`8/4` National Status & Spatial Pulse + Portfolio Signals & Executive Queue Rail + Full-width Recent National Portfolio Register)
   - `agency-dashboard.tsx` -> **Coordination Desk** (Action-first `7/5` Coordination Queue Desk + Work Request Pipeline companion + Compact `SignalStrip` & Recent Work Requests below)
   - `contractor-dashboard.tsx` -> **Execution Board** (Hero Assignment & Next Commitment Strip + `7/5` Milestone Commitments & Assigned Status Breakdown + Recent Assigned Projects)
   - `inspector-dashboard.tsx` -> **Field Brief** (Agenda-first `7/5` Grouped Inspection Schedule with 44px touch targets + Verification Gaps & Recent Decisions Rail + Compact Today/Progress Summary)

---

## 3. Security, Privacy & Localization Guardrails

- **No Client-Side Scope Filtering**: Agency, contractor, and inspector scopes remain strictly server-enforced via JWT and backend query filtering.
- **Role-Based Perspective Switcher**: Preserved identically inside `AtlasContextBar` for authorized roles (`PerspectiveSwitcher`).
- **Localization (`en`, `si`, `ta`)**: All visible labels use existing `getDashboardCopy(locale)` keys or cleanly added localized keys across all 3 locales—zero hardcoded English-only strings in shared role components.
- **Protected Pages Untouched**: Zero edits to `/`, `/login`, `/register`, `/signup`, `/forgot-password`, `/reset-password` or `/si/*`, `/ta/*` public/auth routes.
- **Zero New Dependencies**: Uses existing Tailwind CSS, Lucide icons (if already installed) or inline minimal SVGs, and Phase 02 `tokens.css` variables.
