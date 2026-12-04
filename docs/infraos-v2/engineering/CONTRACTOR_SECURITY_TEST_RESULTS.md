# Contractor Security Test Results

Run 2026-12-04, working tree on 5a84548. `npm run test -w @infraos/api -- tests/contractor-identity.test.ts`: exit 0, 13 passed, 0 skipped. Runs through the HTTP API against in-memory MongoDB.

| Requirement | Test |
|---|---|
| Valid membership; ended assignments readable as history | "valid membership exposes only..." |
| Multiple users in one organisation, member count | "supports multiple users..." |
| Missing relationship -> MATCH_NONE | "unlinked contractor accounts fail closed" |
| Invalid relationship / integrity report | "integrity verification reports invalid stored relationships" |
| Inactive organisation, ended assignment, deleted link re-evaluated per request (stale scope) | "re-evaluates scope on every request" |
| Unauthorized assignment and modification at API boundary | "rejects unauthorized relationship assignment and modification" |
| Cross-contractor access, both directions | "denies cross-contractor project access" |
| Cross-agency, lifecycle and role validity | "enforces agency, organisation lifecycle and role validity" |
| Audit, session end, idempotency | "records audit history, ends stale sessions" |
| Workspace endpoint denied to non-contractor roles | "denies the workspace endpoint to every non-contractor role" |
| No finance data for contractor | "does not grant finance data" |
| Registration/approval cannot set the field | "cannot be set through registration..." |
| Migration dry-run, idempotent, rollback | "migration is dry-run first..." |

Gaps: Super Admin restrictions and maker-checker are covered by the existing suites in the full backend run (unchanged), not by new contractor tests. Public registration safeguards are covered at schema level only, not by a browser test.
