# Contractor Identity Implementation Report

Date: 2026-12-04. Base commit 5a84548 on feature/infraos-v2-phase07-release-readiness (uncommitted working tree).

## Design decision
The N:1 `User.contractorId` proposal in CONTRACTOR_IDENTITY_RELATIONSHIP_AUDIT.md did not conflict with the domain requirements. It was implemented as proposed.

## What was implemented
- `User.contractorId` (ObjectId, ref Contractor, default null) plus sparse index `user_contractor_id_sparse` (`user.model.ts`).
- `contractor-scope.ts`: resolves scope on every request from User.contractorId -> Contractor (must exist and be ACTIVE) -> ContractorAssignment (ACTIVE and COMPLETED). Unlinked, invalid or inactive links resolve to MATCH_NONE. `resource-scope.ts` readProject/listProjects use it.
- Admin link/unlink: `POST /api/v1/admin/users/:id/contractor` (permission `user.update`; self-assignment refused; role, agency and organisation-lifecycle validated; audit row written; credentialEpoch bumped so stale sessions end). Registration, provisioning and role-assignment payloads cannot set the field.
- `GET /api/v1/contractors/me/workspace`: server-scoped payload for the Contractor workspace. Finance is reported as unavailable (contractor role has no finance permission).
- Admin UI: `contractor-membership-panel.tsx` in the Admin Users page (organisation select, current membership, confirm on change, error messages).
- Contractor workspace UI (`contractor-dashboard.tsx`): context bar, signal strip, project delivery register (reported vs verified kept separate), commitment timeline, action queue, financial summary (honest unavailable), status and milestone distributions. Distinct states for unlinked, invalid link and inactive organisation.
- Seeds: `seed-contractor-accounts.ts` (5 synthetic non-login accounts: 2 in Alpha, 1 Beta, 1 in suspended Delta, 1 unlinked) and a SUSPENDED organisation SYNTH/DELTA-001; Beta overdue and upcoming milestones.

## Not done / limits
- Outstanding submissions: the platform has no contractor submission register, so the workspace shows "not available" rather than a number.
- Payments: contractor accounts have no finance permission; no payment figures are shown. Exposing contractor-specific payments would need a new permission and a scoped finance read, which needs owner approval.
- Workspace copy is English only; Sinhala and Tamil strings for the new component are not yet added.
- Seeded contractor accounts cannot sign in (non-login hash), so a populated Contractor session in a real browser needs a disposable fixture with a known password.

## Update 2026-12-04 (Buildathon Baseline Pass)
- Added narrowly scoped `contractor.payment.read` permission in `packages/shared-types/src/permissions.ts` and `SYSTEM_ROLE_PERMISSIONS.CONTRACTOR`.
- Updated `contractor-workspace.service.ts` to return own-organisation `ProjectPayment` summary and allowlisted items (no `decisionNote`, `createdBy`, `approvedBy`, `paidBy`, or `agencyId`); general `finance.*` endpoints remain `403`.
- Updated `contractor-dashboard.tsx` to render the `Authorised Payment Summary` and full `EN`/`SI`/`TA` localization via `workspace-messages.ts`.
- Verified live in headless Chrome CDP across populated Alpha (`1920`–`320px`, `EN`/`SI`/`TA`), Unlinked, and Suspended Delta states.
