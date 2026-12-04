# INFRAOS V2 — Demo Seed Coverage Matrix & Showcase Plan

**Date:** 2026-12-03  
**Entrypoint:** `apps/api/src/database/seeds/demo/seed-demo.ts` (`seedDemoData`) + `apps/api/src/database/seeds/demo/seed-operational-coverage.ts` + `apps/api/src/database/seeds/demo/verify-demo.ts`  
**Database Safety:** Disposable isolated local `MongoMemoryReplSet` / `infraos_test` only; `assertSafeSeedEnvironment` blocks any non-local or Atlas host.

---

## 1. Current Seeded Inventory (Verified Against Source)

| Module / Entity | Current Seed Count | Source File(s) | Coverage Status | Exact Gap / Root Cause |
|---|---:|---|---|---|
| **System Roles** | 7 | `core/identity.ts` | Complete | All 7 roles seeded cleanly. |
| **Agencies** | 8 | `core/identity.ts` (4) + `seed-agencies.ts` (4) | Complete | `DEMO_MINISTRY` (parent), `DEMO_RDA`, `DEMO_WATER`, `DEMO_ELEC`, `AGENCY_DEMO_TELECOM`, `DRAINAGE`, `LOCAL`, `PLANNING`. |
| **Fixture Users** | 5 | `seed-users.ts` | **Partial (P1 Gap)** | All 5 are `PENDING` / `NON_LOGIN_PASSWORD_HASH`; `0` `SUPER_ADMIN`, `0` `CONTRACTOR`. Interactive local E2E accounts are created outside `seed-demo.ts` without project/inspection assignments! |
| **Registration Requests** | 2 | `seed-operational-coverage.ts` | Covered | 2 `PENDING` (`REG-DEMO-2026-001`, `REG-DEMO-2026-002`). Add 1 `APPROVED` + 1 `REJECTED` for full history coverage. |
| **Projects** | 24 | `seed-projects.ts` (7) + `seed-assets.ts` (3) + `seed-showcase.ts` (6) + `seed-risk-demo.ts` (8) | **Partial (P1 Gap)** | **0** projects in `SUBMITTED` or `UNDER_REVIEW` (`/projects/reviews` queue is empty!). **0** projects in `DEMO_MINISTRY` (causing PM users placed in `agency[0]` to see an empty dashboard!). |
| **Milestones** | 28 | `seed-projects.ts` (5) + `seed-showcase.ts` (19) + `seed-risk-demo.ts` (4) | Covered | Expand overdue + upcoming due-this-week milestones on primary showcase project for PM & Project Overview timelines. |
| **Project Dependencies** | 1 | `seed-risk-demo.ts:292` | Sparse | Only 1 dependency across 24 projects. Add 2–3 connected dependencies on primary showcase project. |
| **Progress Reports** | 9 | `seed-inspections.ts` (2) + `seed-showcase.ts` (4) + `seed-risk-demo.ts` (3) | Covered | Good mix of reported vs verified. |
| **Work Requests** | 6 | `seed-work-requests.ts` | Covered | Good mix across agencies; link directly to seeded conflicts. |
| **RoadSync Conflicts** | 1 | `seed-risk-demo.ts:248` | **Sparse (P1 Gap)** | Only 1 synthetic `ConflictRecord` (`RSC-2026-900001`), and its partner `bId` is a random non-existent `ObjectId`! `0` conflicts seeded between the 6 `WorkRequest`s. |
| **RoadSync Coordination** | 0 | None | **Missing (P1 Gap)** | **0** `CoordinationRequest` records seeded anywhere; `/roadsync/coordination` is empty on fresh seed. |
| **Contractors / Assignments** | 3 / 16 | `seed-contractors.ts`, `seed-assignments.ts`, `seed-assets.ts`, `seed-showcase.ts` | Covered | Rich assignments; note `Contractor` schema has no `userId` link (documented limitation). |
| **Budget Revisions** | 16+ | `seed-finance.ts`, `backfillFinance` | Covered | Includes `INITIAL` + `REVISION` rows; ensure 1 `PENDING` budget revision for Gov Admin approval queue. |
| **Payments / Expenses** | 22 / 17 | `seed-finance.ts`, `seed-showcase.ts`, `seed-supporting-records.ts`, `seed-assets.ts`, `seed-risk-demo.ts` | Covered | Good lifecycle mix (draft/pending/approved/paid); verify >100% overrun test case for Project Overview non-clamping validation. |
| **Inspections / Evidence / Verifications** | 20 / 5 / 5 | `seed-inspections.ts`, `seed-assets.ts`, `seed-showcase.ts`, `seed-supporting-records.ts` | **Partial (P1 Gap)** | All 20 assigned to non-login `demo.fixture.inspector@infraos-demo.invalid`, so any interactive `INSPECTOR` login sees **0** inspections unless bound to that inspector ID. |
| **Assets / Assessments / Conversions** | 9 / 4 / 2 | `seed-assets.ts`, `seed-inframap-context.ts`, `seed-supporting-records.ts` | Covered | Includes 1 `APPROVED` + 1 `PENDING_APPROVAL` conversion + 1 `RESTRICTED` asset. |
| **Maintenance / Evidence** | 7 / 1 | `seed-assets.ts`, `seed-inframap-context.ts`, `seed-supporting-records.ts` | Covered | Good operational coverage. |
| **Hazard Zones** | 2 | `seed-inframap-context.ts` | Covered | `[DEMO] Flood-prone` + `[DEMO] Landslide-prone`. |
| **Documents / Versions** | 42 / 34 | `seed-documents.ts` (31 docs, 34 versions incl. 5 `ai-demo`), legacy/evidence (11) | Covered | Ensure at least 1 `ARCHIVED` and 1 `SENSITIVE` doc exist to test `SUPER_ADMIN` DocTrace governance fix. |
| **Risk Assessments** | 1 | `seed-supporting-records.ts:197` | **Sparse (P1 Gap)** | Only 1 legacy `DEMO-RULES-v1` assessment; **0** Batch 11 risk runs seeded automatically (`/risk` register sparse until engine runs). |
| **Citizen Issues / Routing Rules** | 13 / 3 | `seed-supporting-records.ts` (4) + `seed-showcase.ts` (6) + `seed-phase11-demo.ts` (3) | **Bug (P1)** | `seed-phase11-demo.ts:15-17` looks up `"RDA"`, `"NWSDB"`, `"CEB"` instead of `"DEMO_RDA"`, `"DEMO_WATER"`, `"DEMO_ELEC"`, silently routing all 3 rules & `ISS-DEMO-*` issues to `DEMO_MINISTRY`! |
| **Notifications** | 10 | `seed-operational-coverage.ts:134` | Partial | Only attached to the 5 non-login fixture users. |
| **System Alerts** | 3 | `seed-operational-coverage.ts:81` | Covered | All 3 attached to `firstProjectId`; diversify across 3 distinct projects & severities (unmistakably `[DEMO]` labeled). |
| **Audit Logs** | 3 | `seed-operational-coverage.ts:174` | Sparse | Expand to 10–12 realistic `[DEMO]` audit trail events across IAM, Project Review, Finance, and RoadSync. |
| **AI Runtime Fixtures** | 5 docs / 0 chunks | `demo-ai-corpus.ts` | Honest N/A | Do **not** fake live AI responses; keep AI runtime fixtures cleanly separated and explicitly labeled `AI limited / offline` when FastAPI/OpenRouter is not configured. |

---

## 2. Root-Cause Proof: Why Project Manager & Inspector Dashboards Appeared Empty

Live isolated API startup (`READY_API_4054`) confirmed:
- `agency0` (`DEMO_MINISTRY`) has **`0` seeded projects** (`agency0ProjectId: ""`).
- `agency1` (`DEMO_RDA`) has seeded projects (`agency1ProjectId: "6b115675d9b68e93cac7997e"`).
- All 16 non-risk projects set `managerId` to the non-login fixture user `demo.fixture.project_manager@infraos-demo.invalid`, and all 20 inspections set `inspectorId` to `demo.fixture.inspector@infraos-demo.invalid`.
- **Conclusion:** Empty PM/Inspector screenshots were caused strictly by **agency/user assignment mismatch** in the local E2E harness, **NOT** by broken authorization. Authorization must remain untouched; Stage B will ensure the showcase seed & local test harness assign the interactive `PROJECT_MANAGER` (in `DEMO_RDA`) and `INSPECTOR` accounts to real seeded projects and inspections while keeping a separate zero-assignment agency/account to verify sparse/empty states honestly.

---

## 3. Stage B Connected Showcase Seed Expansion Plan (Idempotent, Guarded)

Extend `seed-operational-coverage.ts`, `seed-phase11-demo.ts`, and `verify-demo.ts` (preserving existing default IDs and zero Atlas contact):
1. **Fix `seed-phase11-demo.ts` agency code lookup:** Match `DEMO_RDA`, `DEMO_WATER`, `DEMO_ELEC` (fallback to `RDA`/`NWSDB`/`CEB`) so citizen issues and routing rules map to their true operational agencies.
2. **Project Review Queue Coverage:** Seed `2` realistic `[DEMO]` projects in `SUBMITTED` and `UNDER_REVIEW` status so `/projects/reviews` and Gov Admin's urgent decision queue have real actionable records.
3. **RoadSync Conflict & Coordination Coverage:** Seed `3` valid `ConflictRecord`s linking real pairs of seeded `WorkRequest`s (with valid `aId` and `bId`, mixed `HIGH`/`MEDIUM` severity) + `2` `CoordinationRequest`s (`OPEN` and `IN_NEGOTIATION`) so `/roadsync/conflicts`, `/roadsync/coordination`, and Agency Officer's dashboard are genuinely populated.
4. **Risk Register Coverage:** Seed `3` deterministic `[DEMO]` risk assessments across active/delayed projects with real input factors (`scheduleVariance`, `financialDivergence`, `conflictCount`) so `/risk` renders real severity distributions.
5. **Audit & Alert Diversity:** Expand `seed-operational-coverage.ts` to `10` `[DEMO]` audit log entries across modules, `4` `[DEMO]` alerts across distinct projects, and `2` additional registration history rows (`APPROVED`, `REJECTED`).
6. **Verify via `verify-demo.ts`:** Add assertions for operational coverage counts, idempotent re-seed stability (identical counts on run #2), and zero dangling references.

## Contractor identity scenarios (2026-12-04)
Added by `seed-contractor-accounts.ts` and SYNTH/DELTA-001. Verified idempotent over two seed runs and removed by reset (`tests/seed.demo.test.ts`, 5 passed).

| Scenario | Seed data |
|---|---|
| Multiple orgs | Alpha (DEMO_RDA), Beta (DEMO_WATER), Gamma, Delta |
| Multi-user org | demo.contractor.alpha.engineer / alpha.manager -> Alpha |
| Cross-contractor denial | beta.engineer cannot read Alpha projects (identity test) |
| Inactive org | Delta SUSPENDED; delta.engineer -> MATCH_NONE |
| Unlinked | unlinked.engineer, contractorId null |
| Overdue / upcoming milestones | Beta water project: one DELAYED past due, one NOT_STARTED in 2027 |
| Active and completed assignments | existing assignment seed |
Gaps: contractor accounts are non-login; no seeded contractor submission or contractor-visible financial rows (neither exists for the role).
