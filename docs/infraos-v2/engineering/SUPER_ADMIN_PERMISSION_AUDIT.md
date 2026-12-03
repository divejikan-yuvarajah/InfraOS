# INFRAOS V2 — Super Admin Permission & Authorization Audit

**Date:** 2026-12-03  
**Branch / HEAD:** `feature/infraos-v2-phase07-release-readiness` (`d20bf6b`, `origin/main` at `797c2d3`)  
**Stage:** Stage A (Read-Only Audit — zero production policy changes made without owner approval)

---

## 1. Authoritative Policy Sources

- **System role grants & metadata:** `apps/api/src/modules/identity/seed/system-role-permissions.ts` (`SYSTEM_ROLE_PERMISSIONS`, `SYSTEM_ROLE_META`)
- **Role ceiling & hard policy blocks:** `apps/api/src/modules/identity/admin-roles/admin-role.policy.ts` (`BLOCKED`, `FROZEN_GRANTS`, `SUPER_ADMIN_GOVERNANCE`, `grantCeiling`, `decideGrantUpdate`)
- **Additive Super Admin sync:** `apps/api/src/modules/identity/seed/sync-super-admin-permissions.ts` (`planSuperAdminSync`, `syncSuperAdminPermissions`)
- **Route permission middleware:** `apps/api/src/modules/identity/authorization/require-permission.ts` (`requirePermission`, `requireAnyPermission` — live MongoDB lookup; wildcards `*` rejected)
- **Resource scope filters:** `apps/api/src/modules/identity/authorization/resource-scope.ts` (`resolveResourceScope`, `projectReadFilter`, `projectWriteFilter`, `readConflict`, `readCoordination`, `readCitizenIssue`)
- **Frontend guards & nav:** `apps/web/src/components/auth/route-access-guard.tsx` (auth check only), `apps/web/src/components/auth/workspace-nav.ts` (UI role hints; server enforces all authorization)

---

## 2. Cross-Role Capability Matrix

| Domain / Capability | `SUPER_ADMIN` (`PLATFORM`) | `GOV_ADMIN` (`ORGANIZATION`) | `AGENCY_OFFICER` (`AGENCY`) | `PROJECT_MANAGER` (`ASSIGNED_PROJECT` write / `AGENCY` read) | `CONTRACTOR` (`ASSIGNED_PROJECT`) | `INSPECTOR` (`ASSIGNED_INSPECTION`) | `CITIZEN` (`PUBLIC`) |
|---|---|---|---|---|---|---|---|
| **IAM: Roles & Permissions** | Read + Manage (exclusive) | Read only (`BLOCKED`) | Denied | Denied | Denied | Denied | Denied |
| **Agencies & System Health** | Read + Manage (exclusive) | Read only (`FROZEN`) | Read own | Read own | Denied | Denied | Denied |
| **Users & Registrations** | Platform-wide read/review (cannot provision new `SUPER_ADMIN`) | Org-scoped read/review (cannot provision `SUPER_ADMIN`/`GOV_ADMIN`) | Denied | Denied | Denied | Denied | Self registration only |
| **Audit Logs & Security Alerts** | Platform-wide read + export | Org-scoped read | Denied | Denied | Denied | Denied | Denied |
| **Projects** | Platform-wide CRUD + submit/approve/hold/cancel/complete/publish (no `project.delete`) | Org-scoped CRUD + approve + `project.delete` | Agency create/update/submit (no approve) | Agency read; writes narrowed to `{ agencyId, managerId }` | Blocked in `resource-scope.ts:21` (`MATCH_NONE` — no `Contractor.userId`) | Read assigned inspection projects only | Public released only |
| **Milestones** | Create/read/update (no `milestone.delete`) | Create/read/update/delete | Agency create/read/update | Assigned project create/read/update | Read assigned | Read assigned | Public summary only |
| **RoadSync Work Requests & Conflicts** | Create/read/update work requests (no `cancel`); conflict read/recalculate; national resolution via `resolution.routes.ts:75` | Org CRUD + `cancel` + `conflict.resolve` + `coordination.create`/`respond` | Agency CRUD + acknowledge | Assigned project work requests | Denied | Denied | Denied |
| **Finance (Budgets, Expenses, Payments)** | **Read & export only** (`BLOCKED` from approve/reject/create/verify) | Org read + approve budgets/payments + verify expenses (maker-checker enforced) | Agency read + create/submit | Assigned project create/submit | Denied | Denied | Denied |
| **Inspections** | **Read only** (`BLOCKED` from submit/verify/reject) | Org read + assign/verify/reject | Agency read + assign | Assigned project assign | Denied | Assigned submit/verify/reject | Denied |
| **Assets & Maintenance** | Read/create/update + maintenance create/update (no `asset.conversion.approve`) | Org full + `asset.conversion.approve` | Agency create/update | Assigned create/update | Denied | `asset.read` | Denied |
| **DocTrace Documents** | Upload/read/download/delete/process/ask — **BUG: blocked on others' `DRAFT`/`ARCHIVED`/`SENSITIVE` docs** | Org full + `document.update`/`restrict` | Agency upload/read/download | Assigned project docs | Upload/read assigned | Upload/ask assigned | Issue attachment upload |
| **Risk Intelligence** | Read + request recalculation (`BLOCKED` from `risk.resolve`) | Read + request + `risk.resolve` | Agency read + request | Assigned read | Denied | Denied | Denied |
| **Citizen Issues** | Platform-wide read/assign/update/close (`FROZEN_GRANTS`) | **BUG: `issueScopeFilter` returns 0 issues** | Agency assigned issues | Agency assigned issues | Denied | Denied | Create + track own |
| **AI Copilot & Admin** | Platform Copilot + `ai.manage` | Org Copilot | Agency Copilot | Assigned Copilot | Denied | Assigned Copilot | Denied |

---

## 3. Genuine Bugs & Gaps Identified (Requiring Stage B Fix / Owner Decision)

| Priority | File & Lines | Exact Defect | Proposed Stage B Resolution | Requires Policy Change? |
|---|---|---|---|---|
| **P1 (Bug)** | `apps/api/src/modules/documents/document-access.ts:34,72-76,107-112,127-141` | `STAFF_ADMIN = ["GOV_ADMIN", "AGENCY_OFFICER"]` omits `SUPER_ADMIN`. `documentAccess` and `documentReadFilter` block `SUPER_ADMIN` from reading any `DRAFT`, `ARCHIVED`, or `SENSITIVE` document owned by another user — making `SUPER_ADMIN`'s own `canRestore` (line 139) and `canDelete` (line 140) unreachable! | Include `SUPER_ADMIN` in `documentAccess` / `documentReadFilter` / `writeScope` for platform-wide governance read/restore/delete while preserving audit logging and secret redaction. | **No** — repairs broken existing `canRestore`/`canDelete` intent. |
| **P1 (Bug)** | `apps/api/src/modules/identity/authorization/resource-scope.ts:400,424-429` | Legacy helper `readCoordination` explicitly returns `403 FORBIDDEN` for `SUPER_ADMIN` (contradicting `SYSTEM_ROLE_PERMISSIONS.SUPER_ADMIN` `roadsync.coordination.read` and `resolution.routes.ts:75`). `readCitizenIssue` returns `MATCH_NONE` for both `SUPER_ADMIN` and `GOV_ADMIN`. | Align `readCoordination` and `readCitizenIssue` with `scope.kind === "platform"` (`{}`) and `scope.kind === "agencies"` so legacy helpers cannot regress platform/org visibility. | **No** — aligns stale helper with authoritative role grants. |
| **P1 (Bug)** | `apps/api/src/modules/issues/issue.service.ts:14-23` | `issueScopeFilter` handles `platform` (`SUPER_ADMIN`) and `AGENCY_OFFICER`/`PROJECT_MANAGER`, but `GOV_ADMIN` (`scope.kind === "agencies"`) falls through to `return { _id: { $in: [] } }`, hiding **all** citizen issues from `GOV_ADMIN` despite `citizen_issue.*` grants. | Handle `scope.kind === "agencies"` (`assignedAgency: { $in: scope.agencyIds }`) for `GOV_ADMIN`. | **No** — repairs unintended fallthrough bug. |
| **P2 (Owner Decision)** | `apps/api/src/modules/identity/seed/system-role-permissions.ts` | `SUPER_ADMIN` currently lacks `project.delete`, `milestone.delete`, `roadsync.work_request.cancel`, `document.update`, `document.restrict`, `inspection.assign`, `asset.conversion.approve` (none are in `BLOCKED.SUPER_ADMIN`). | **Keep omitted by default** unless owner explicitly approves granting specific operational mutations to `SUPER_ADMIN` (preserving separation between platform governance and agency operational approvals). | **Yes** — requires explicit owner decision. |
| **P2 (Structural)** | `apps/api/src/modules/identity/authorization/resource-scope.ts:21,187,207` | `Contractor` schema has no `userId` link, so `CONTRACTOR` role resolves to `MATCH_NONE` on project queries. | Documented schema limitation; do **not** relax authorization or bypass `MATCH_NONE` in Stage B without separate schema-migration approval. Show honest assigned-contractor empty state + authorized next steps. | **Yes** (if adding `Contractor.userId` later). |

---

## 4. Non-Negotiable Security Invariants (MUST NOT Be Weakened)

1. **Policy Hard Blocks (`admin-role.policy.ts:10-22`):** `SUPER_ADMIN` MUST remain blocked from `inspection.submit`/`verify`/`reject`, `progress.submit`, `finance.payment.approve`/`reject`, `finance.budget.approve`, `finance.expense.create`/`verify`, `roadsync.conflict.resolve`, and `risk.resolve`.
2. **Governance Self-Lockout Guard (`admin-role.policy.ts:92-97,128-132`):** `SUPER_ADMIN` cannot revoke `role.read`, `role.manage`, `permission.read`, or `permission.manage` from itself.
3. **Financial Maker-Checker (`budget.service.ts:99`, `payment.gates.ts:89-92`, `payment.service.ts:181`):** Creator/requester can NEVER approve, verify, or reject their own budget revision, expense, or payment; all mutations run inside MongoDB transactions with allowlisted audit snapshots.
4. **Project Review Separation (`review.policy.ts:25-27`):** Submitter cannot `APPROVE`, `REJECT`, or `RETURN_FOR_CHANGES` on their own project submission.
5. **Admin User Creation Ceiling (`admin-user.service.ts:35-43`):** Neither `SUPER_ADMIN` nor `GOV_ADMIN` can create a `SUPER_ADMIN` via API; `GOV_ADMIN` cannot create `GOV_ADMIN`.
6. **Zero Wildcard Permissions & Zero Perspective Impersonation:** `requirePermission` rejects `*`; switching dashboard perspectives in the topbar changes UI view layout only and NEVER alters JWT identity, backend scope, or role grants.

---

## 5. Planned Stage B Super Admin Automated Tests

- **Positive tests:** `SUPER_ADMIN` reads all agencies' projects, child routes, finance ledgers, RoadSync conflicts/coordination, citizen issues, and DocTrace `DRAFT`/`ARCHIVED`/`SENSITIVE` documents (including `canRestore`/`canDelete` on archived docs).
- **Negative tests:** `SUPER_ADMIN` receives `403 FORBIDDEN` on direct API calls to `finance.payment.approve`, `finance.budget.approve`, `finance.expense.verify`, `inspection.submit`, `risk.resolve`, `roadsync.conflict.resolve`, self-revoking governance grants, and provisioning a new `SUPER_ADMIN`.
- **Cache isolation tests:** Switching accounts/roles invalidates React Query cache cleanly with zero cross-agency or cross-role leakage.
