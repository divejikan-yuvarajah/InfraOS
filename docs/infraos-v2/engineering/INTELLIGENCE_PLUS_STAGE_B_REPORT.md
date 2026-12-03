# INFRAOS V2 — Civic Atlas Intelligence Plus Pro: Stage B Completion Report

**Date:** 2026-12-03  
**Branch:** `feature/infraos-v2-phase07-release-readiness` (building on `d20bf6b`)  
**Scope:** Application Shell & Topbar Refinement, Backend Permission Remediation (3 P1 Bugs), and Comprehensive Idempotent Demo Seed Enhancement.

---

## 1. Stage B.1 — Backend Permission Remediation & Role-Operation-Resource Matrix

All changes were verified strictly at the server boundary without wildcard privileges, without weakening maker-checker or audit invariants, and with all 7 optional operational mutations (`project.delete`, `milestone.delete`, `roadsync.work_request.cancel`, `document.update`, `document.restrict`, `inspection.assign`, `asset.conversion.approve`) remaining **disabled** on `SUPER_ADMIN`.

| Role | Operation | Resource | Intended Policy | Prior Backend Behavior (Bug) | Remediated Behavior & File | Verification |
|---|---|---|---|---|---|---|
| `SUPER_ADMIN` | Read / Restore / Delete (`ARCHIVED`) | DocTrace `DRAFT`, `ARCHIVED`, `SENSITIVE` docs owned by others | Platform governance read + `canRestore`/`canDelete` on archived docs (`canEdit: false`, `canRestrict: false`) | `STAFF_ADMIN` omitted `SUPER_ADMIN` (`document-access.ts:34`), blocking read and making `canRestore`/`canDelete` unreachable | Added `"SUPER_ADMIN"` to `STAFF_ADMIN` (`document-access.ts:34`); `writeScope` still excludes `SUPER_ADMIN` so `canEdit`/`canRestrict` remain `false` | **PASS** — `documents-access.test.ts` (full role×agency×status×confidentiality matrix + explicit `SUPER_ADMIN` caps assertions) |
| `SUPER_ADMIN` | Read coordination record | `CoordinationRequest` (`resource-scope.ts:393`) | Platform read when live `roadsync.coordination.read` grant is held | Hard-coded `403 FORBIDDEN` (`resource-scope.ts:400`) | Generalized live MongoDB `superAdminHasGrant(actor, "roadsync.coordination.read")`; fails closed `403` if grant revoked | **PASS** — `resource-scope.test.ts` + `permission-authorization.test.ts` |
| `SUPER_ADMIN` | Read citizen issue status | `CitizenIssue` (`resource-scope.ts:415`) | Platform read when live `citizen_issue.read` grant is held (status-only projection, no private PII) | Fell through to `MATCH_NONE` (`404`) | Live `superAdminHasGrant(actor, "citizen_issue.read")` + platform scope check; returns `{ id, status }` only | **PASS** — `resource-scope.test.ts` |
| `GOV_ADMIN` | List & read citizen issues | `CitizenIssue` (`issue.service.ts:14`, `resource-scope.ts:415`) | Scoped to own agency + active descendants (`scope.agencyIds`), never unrestricted | Fell through to `{ _id: { $in: [] } }` (`0` issues) | Added `GOV_ADMIN` to `scope.agencyIds` filter in `issue.service.ts:19` and `resource-scope.ts:442` | **PASS** — `type-check:api`, `lint:api`, `resource-scope.test.ts` |

---

## 2. Stage B.2 — Comprehensive Idempotent Demo Seed Enhancement

Isolated disposable local `MongoMemoryReplSet` only (zero Atlas contact):

- **`apps/api/src/database/seeds/demo/seed-phase11-demo.ts`:** Fixed agency lookup (`DEMO_RDA`/`DEMO_WATER`/`DEMO_ELEC` with fallback to `RDA`/`NWSDB`/`CEB`) so citizen issues (`ISS-DEMO-0001..0003`) and routing rules map to their true operational agencies instead of falling back to `DEMO_MINISTRY`.
- **`apps/api/src/database/seeds/demo/seed-operational-coverage.ts`:**
  - Added 2 review-queue showcase projects (`INF-REV-001` `SUBMITTED`, `INF-REV-002` `UNDER_REVIEW`) so `/projects/reviews` and approval queues have real actionable records.
  - Added paired RoadSync `Conflict` (`SCHEDULE_OVERLAP`, `HIGH` & `MEDIUM`) + `CoordinationRequest` (`PENDING`) records linked to real seeded `WorkRequest` IDs (repairing empty coordination & dangling conflict coverage).
  - Added 3 additional append-only `AuditLog` entries (`role.permissions.updated`, `user.status.updated`, `project.approved`) so Super Admin's `Recent sensitive actions` panel displays genuine governance events.
- **`apps/api/src/database/seeds/demo/reset-demo.ts`:** Extended demo reset to cleanly remove `INF-REV-001`/`INF-REV-002`, demo `Conflict`/`CoordinationRequest`, `REG-DEMO-*`, `demo:alert:*`, and `demo:notice:*` while preserving core system roles.
- **Verification:** `NODE_ENV=test npm run test --workspace=@infraos/api -- tests/seed.demo.test.ts tests/seed.core.test.ts` — **`2/2` files, `6/6` tests PASSED** (including double-run idempotency and clean reset).

---

## 3. Stage B.3 — Application Shell, Topbar & Accessibility Refinement

- **Sidebar Truncation Resolved (`apps/web/src/components/shell/app-shell.tsx`):** Widened expanded desktop sidebar from `w-60` (`240px`) to `w-64` (`256px`), eliminating `Finance & Resourc...` truncation while preserving `w-16` collapsed rail and existing graphite `#14202D`/`#0C1420` tokens (`contrast.test.ts` `55/55` PASS).
- **Duplicate Skip-to-Content Removed (`app-shell.tsx`):** Removed duplicate `<a href="#workspace-main">` inside `AppShell` and bound `<main id={MAIN_CONTENT_ID}>` (`main-content`) to the single root keyboard-accessible skip link in `layout.tsx`.
- **Duplicate Title Suffix Fixed (`apps/web/src/app/dashboard/page.tsx`):** Changed `"Workspace · INFRAOS"` → `"Workspace"` so `layout.tsx` template `"%s · INFRAOS"` renders `"Workspace · INFRAOS"` instead of `"Workspace · INFRAOS · INFRAOS"`.
- **Realtime vs API Distinction (`shell-copy.ts`, `connection-status.tsx`):** Replaced misleading `"Offline"` label with `"Realtime paused"` (`"Live updates"` / `"Realtime reconnecting"`) with explicit tooltip clarifying REST API availability.
- **Protected Pages:** Zero modifications to `/`, `/login`, `/signup`, `/register`, `/forgot-password`, `/reset-password`, or `/si/*`, `/ta/*` equivalents.
