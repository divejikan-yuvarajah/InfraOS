# INFRAOS V2 — Contractor Identity & Assignment Relationship Audit & Schema Migration Proposal

**Date:** 2026-12-04  
**Status:** **STOPPED FOR OWNER SCHEMA APPROVAL** (Zero schema changes or authorization relaxations applied)  
**Authoritative Code Inspected:**
- `apps/api/src/modules/contractors/models/contractor.model.ts`
- `apps/api/src/modules/contractors/models/contractor-assignment.model.ts`
- `apps/api/src/modules/identity/models/user.model.ts`
- `apps/api/src/modules/identity/authorization/resource-scope.ts`
- `apps/api/src/database/seeds/demo/seed-users.ts`

---

## 1. Root Cause of `MATCH_NONE` for Authenticated `CONTRACTOR` Users

1. **Current Schema Topology:**
   - `User` (`users` collection) stores `roleId`, `agencyId`, `organizationCode`, and `organizationName`, but has **no foreign key** referencing a `Contractor` document.
   - `Contractor` (`contractors` collection) represents a registered legal business entity (`registrationNumber`, `registeredByAgencyId`, `contact.email`, `business.taxId`, `status`), with **no user-account linkage**.
   - `ContractorAssignment` (`contractorAssignments` collection) links `projectId` ↔ `contractorId` ↔ `agencyId` (enforcing one `ACTIVE` `PRIMARY` per project and one `ACTIVE` `(projectId, contractorId)` pair).
2. **Server-Side Fail-Closed Enforcement (`resource-scope.ts:19-25, 78-81`):**
   - `resource-scope.ts` explicitly documents: *"An unknown relationship is match-none, never `{}`. Contractor ownership is denied: Contractor has no `userId`."*
   - Attempting to match on `User.email === Contractor.contact.email` or `User.organizationName === Contractor.name` is **unsafe** because neither field is a verified, immutable identity binding (contact emails change, multiple staff belong to one firm, and unverified string matching risks cross-company data leakage).
3. **Conclusion:** No existing legitimate, secure relational link connects an authenticated `CONTRACTOR` user to a `Contractor` organization. A dedicated, owner-approved schema relationship is genuinely required.

---

## 2. Recommended Schema Migration Proposal (Owner Approval Required)

### 2.1 Proposed Relationship & Cardinality
- **Model:** Add an optional `contractorId: Schema.Types.ObjectId | null` (`ref: "Contractor"`, `default: null`) to `User` (rather than adding a single `userId` onto `Contractor`).
- **Cardinality:** **`N : 1`** (many authenticated staff users → one `Contractor` organization; a `CONTRACTOR` user belongs to at most one `Contractor` entity at a time).
- **Why `User.contractorId` beats `Contractor.userId`:** Real infrastructure contracting firms employ multiple site engineers, quantity surveyors, and contract managers who all need scoped access to the same firm's assigned projects and submissions.

### 2.2 Data Integrity Constraints
- `User.contractorId` MUST be `null` for all roles other than `CONTRACTOR` (enforced in Mongoose `pre("validate")` and user-creation/update service).
- When `User.contractorId` is non-null, the referenced `Contractor` document MUST exist and MUST NOT be `ARCHIVED` or `BLACKLISTED` at assignment time.
- Cross-agency restriction: If `Contractor.registeredByAgencyId` is set, only `SUPER_ADMIN` or an authorized `AGENCY_OFFICER` / `GOV_ADMIN` within that agency scope may bind a `CONTRACTOR` user to that `Contractor`.

### 2.3 Authorization & Resource-Scope Rules
- In `resource-scope.ts`, for `actor.roleKey === "CONTRACTOR"`:
  - If `actor.contractorId` is `null` or invalid → continue returning **`MATCH_NONE`** (fail closed).
  - If `actor.contractorId` is valid → resolve active/historical `projectId`s via `ContractorAssignment.find({ contractorId: oid(actor.contractorId), status: { $in: ["ACTIVE", "COMPLETED"] } }).distinct("projectId")`, returning `{ _id: { $in: assignedProjectIds } }` (or `MATCH_NONE` if empty).
  - Never expose other contractors' financial records, `taxId`, or unassigned agency projects.
  - Preserve `projectWriteFilter` denial (`MATCH_NONE`) for project creation/approval; permit only explicit contractor-authorized operations (e.g., progress submissions / document uploads on assigned `ACTIVE` projects).

### 2.4 Index Requirements
- `userSchema.index({ contractorId: 1 }, { sparse: true, name: "user_contractor_id_sparse" })`
- Existing `contractorAssignments` index `{ contractorId: 1, status: 1, startDate: -1 }` already covers assignment lookup without additional write overhead.

### 2.5 Existing Record Migration & Backward Compatibility
- **Additive & Non-Breaking:** `contractorId` defaults to `null`. Existing `User` documents remain valid without mandatory backfill.
- **Controlled Backfill Script (opt-in, admin-reviewed):** Only bind existing `CONTRACTOR` users when an administrator explicitly approves a `(userId, contractorId)` mapping; never auto-bind by fuzzy name matching.
- **Demo Seed Update (post-approval):** Bind synthetic `demo.contractor@infraos.invalid` to synthetic `Alpha Civil Contractors (Synthetic)` so demo contractor dashboards render real assigned projects while unlinked contractor accounts still verify the `MATCH_NONE` empty state.

### 2.6 Rollback Plan
1. Revert `resource-scope.ts` to unconditional `MATCH_NONE` for `CONTRACTOR`.
2. Remove `contractorId` from `User` projection/JWT session claims.
3. Optional cleanup: `db.users.updateMany({ contractorId: { $exists: true } }, { $unset: { contractorId: "" } })` and drop `user_contractor_id_sparse`.

### 2.7 Required Regression Tests (Post-Approval)
- Linked `CONTRACTOR` user sees ONLY projects with an active/completed `ContractorAssignment` for their `contractorId`.
- Unlinked `CONTRACTOR` user (`contractorId: null`) receives `MATCH_NONE` (empty list, `403/404` on direct project ID).
- Cross-contractor isolation: Contractor A cannot read or submit progress on Contractor B's project even inside the same agency.
- Non-contractor user cannot be saved with a non-null `contractorId`.
- Suspended/blacklisted contractor user is denied new submissions.
