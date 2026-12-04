# Contractor Migration Plan

## Schema change
Additive only: optional `User.contractorId` (default null) and sparse index `user_contractor_id_sparse`. Existing users stay valid without backfill. Index creation: `ensureContractorLinkIndex()` or Mongoose autoIndex on the target environment (owner decides for deployed data).

## Backfill (verified mapping only)
Input: owner-verified JSON array of `{ userEmail, contractorRegistrationNumber, reason }`. Nothing is matched by name or email similarity. Per row: user exists, has CONTRACTOR role, not DISABLED; contractor exists, ACTIVE, registered by the user's own agency. A user already linked to a different contractor is reported as a conflict and left unchanged. Re-running is a no-op (`already_linked`).

## Commands (apps/api)
- Dry run (default): `npm run db:migrate:contractor-links -w @infraos/api -- --mapping links.json`
- Commit: add `--commit`. Refused unless the database is the approved dev/test target (seed guard).
- Verify: `-- --verify` (read-only; exit 1 if any stored link is invalid).
- Rollback: `-- --rollback a@x,b@y [--commit]` (dry-run by default; audited).

## Rollback
1. Unlink named accounts with `--rollback`. 2. Revert `resource-scope.ts` to MATCH_NONE for CONTRACTOR if the feature must be disabled. 3. Optional: `$unset contractorId` and drop `user_contractor_id_sparse`.

## Audit evidence
Commit writes one audit row per change and bumps credentialEpoch (ends sessions).

## Execution status
Run only inside the automated test suite against an in-memory MongoDB replica set (`contractor-identity.test.ts`: dry-run, idempotent commit, conflict, verified-mapping-only, rollback, integrity verify). Not run against Atlas or any deployed data. No standalone local mongod was started.
