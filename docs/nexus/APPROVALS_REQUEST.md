# INFRAOS NEXUS — Owner Approvals Request (Phase 0 Proposal)

> **Status:** Pending owner decision. **No code, schema, index, permission, or seed changes have been made.**  
> Once approved, decisions will be recorded under **Approvals granted** in `docs/nexus/PROGRESS.md` before Phase 6 / Phase 10 / Phase 12 begin.

---

## 1. New MongoDB Collection & Index (`nexus_investigations`)

- **Proposed Change (Phase 6):**
  - Collection: `nexus_investigations`
  - Single compound index: `{ actorId: 1, createdAt: -1 }`
  - Retention / TTL: Match existing Copilot turn retention (`30` days / `AI_COPILOT_TTL_DAYS` via `expiresAt`, matching `copilot-turn.service.ts` §4.3).
- **Reason:**
  - Investigations run asynchronously (up to ≈ 90 s) and are polled by the client (`GET /api/v1/nexus/investigations/:id`) while streaming persisted `NexusEvent` progress, storing the validated `NexusDecisionBrief`, and recording the human `NexusDecision` (`accept` / `reject` / `defer`).
  - Keeping NEXUS investigations in a dedicated collection avoids bloating or risking regressions on Copilot's `AiInteraction` collection, and `{ actorId: 1, createdAt: -1 }` efficiently serves per-user history listing without extra indexes.
- **Risk:**
  - Additional storage growth if investigations store large event arrays or sources. Mitigated by bounded event/fact caps, prohibiting raw document chunk text in events, and enforcing 30-day retention matching Copilot.

---

## 2. New RBAC Permissions (`nexus.investigate`, `nexus.brief.executive`)

- **Proposed Change (Phase 6 & Phase 10):**
  - `nexus.investigate` — Granted to: `SUPER_ADMIN`, `GOV_ADMIN`, `AGENCY_OFFICER`, `PROJECT_MANAGER`. **Never** granted to `CONTRACTOR`, `INSPECTOR` (unless explicitly added later), or `CITIZEN`.
  - `nexus.brief.executive` — Granted to: `SUPER_ADMIN`, `GOV_ADMIN` only (Phase 10 Executive Intelligence Brief).
  - Registered in `packages/shared-types/src/permissions.ts` (`PERMISSION_CATALOG`), `docs/security/permission-catalog.md`, and core role seed/sync script.
- **Reason:**
  - Separates multi-agent decision intelligence access from general single-turn `copilot.use`, preventing external contractors or citizens from triggering multi-specialist cross-module investigations or executive portfolio briefings.
  - Even with `nexus.investigate`, every specialist tool still enforces its own underlying domain permissions (e.g., `finance.budget.read`, `roadsync.conflict.read`, `document.ask`) and agency scope.
- **Risk:**
  - Adding permissions requires keeping `PERMISSION_CATALOG`, core role seeds, and permission-sync scripts aligned so existing role tests remain green. Low security risk because permissions are fail-closed and strictly narrower than or equal to existing domain permissions.

---

## 3. `ai-gate` Feature Key (`nexus`) & Proposed Defaults

- **Proposed Change (Phase 6):**
  - Add `"nexus"` to `AiFeatureKey` (`packages/shared-types/src/ai.ts`) and `apps/api/src/modules/ai/governance/ai.defaults.ts`, modelled conservatively on the existing `copilot` entries:

| Setting in `governance/ai.defaults.ts` | Existing `copilot` Default | Proposed `nexus` Default |
|---|---|---|
| `DEFAULT_FEATURE_TOGGLES` | `true` | `true` (agency-level kill switch supported) |
| `DEFAULT_USER_REQUESTS_PER_10MIN` | `15` | `6` (multi-specialist fan-out is heavier than single-turn Copilot) |
| `DEFAULT_AGENCY_REQUESTS_PER_DAY` | `1500` | `300` |
| `DEFAULT_COST_UNITS` | `3` | `10` (reflects Supervisor + parallel specialists + Synthesizer) |
| Per-user active concurrency | `1` | `1` (reuses `ai-gate` per-user concurrency lock) |

- **Reason:**
  - Reuses the existing `checkGate` / `recordGate` governance layer so agencies can disable NEXUS independently of Copilot, enforce daily token/request budgets, and prevent a single user from launching overlapping 90-second investigations.
- **Risk:**
  - Adding a key to `AiFeatureKey` requires updating every `Record<AiFeatureKey, ...>` map in `ai.defaults.ts` and governance DTOs/tests. Setting limits too high could increase OpenRouter token spend during demos; proposed conservative defaults (`6 / 10min`, `300 / day`, `10` cost units) bound cost tightly.

---

## 4. Demo Seed Extension (Phase 12)

- **Proposed Change (Phase 12):**
  - Extend the local idempotent demo seed (`apps/api/src/database/seeds/demo/`) with a dedicated, interconnected synthetic NEXUS showcase scenario (e.g., a multi-agency RoadSync conflict linked to an active project with milestones, budget/payment summary, risk assessment, and DocTrace PDF/DOCX specifications) strictly guarded by `seed-guard.ts`.
- **Reason:**
  - Ensures the Phase 12 demonstration and `ai:nexus-eval` showcase every specialist (Spatial, Schedule, Finance, Risk, Evidence, Scenario) on deterministic, reproducible local synthetic records without ever touching MongoDB Atlas.
- **Risk:**
  - Could affect existing `tests/seed.demo.test.ts` count assertions if not scoped cleanly. Mitigated by keeping the extension idempotent, reset-compatible (`reset-demo.ts`), and verified against `tests/seed.demo.test.ts` in Phase 12.

---

## Owner Decision Summary

Please confirm approval (or edits) for:
1. [ ] Collection `nexus_investigations` + index `{ actorId: 1, createdAt: -1 }` + 30-day retention
2. [ ] Permissions `nexus.investigate` and `nexus.brief.executive` (role mapping above)
3. [ ] `ai-gate` feature key `nexus` with proposed defaults above
4. [ ] Phase 12 local synthetic demo seed extension
