# INFRAOS NEXUS — Phase Handoff & Progress Log

> Every agent reads `CLAUDE.md`, `AGENTS.md`, `docs/nexus/NEXUS_CONTEXT.md`, and this file before starting any NEXUS phase, and appends the standard phase summary here upon completion.

## Phase Status Table

| # | Phase | Status | Tool | Branch | Date |
|---|---|---|---|---|---|
| 0 | Agent setup, ADR, contracts | PASS | Antigravity | `feature/infraos-v2-phase07-release-readiness` | 2026-12-16 |
| 1 | Agent runtime extraction (`runAgentLoop`) | PASS | Antigravity | `feature/infraos-v2-phase07-release-readiness` | 2026-12-16 |
| 2 | NEXUS read-only tools (6 authorized tools) | PASS | Antigravity | `feature/infraos-v2-phase07-release-readiness` | 2026-12-16 |
| 3 | AI-service endpoints (4 FastAPI routes + TS contracts) | PASS | Antigravity | `feature/infraos-v2-phase07-release-readiness` | 2026-12-16 |
| 4 | Agentic RAG (`agentic-rag.ts`) | PASS | Antigravity | `feature/infraos-v2-phase07-release-readiness` | 2026-12-16 |
| 5 | Multi-agent orchestrator (Supervisor, specialists, Validator, Synthesizer) | PASS | Antigravity | `feature/infraos-v2-phase07-release-readiness` | 2026-12-17 |
| 6 | Persistence, permissions, routes, `ai-gate` | PASS | Antigravity | `feature/infraos-v2-phase07-release-readiness` | 2026-12-17 |
| 7 | Scenarios & human decision (A/B/C, decision endpoint) | PASS | Antigravity | `feature/infraos-v2-phase07-release-readiness` | 2026-12-17 |
| 8 | NEXUS workspace UI (`/nexus`, timeline, brief, evidence inspector) | PASS | Antigravity | `feature/infraos-v2-phase07-release-readiness` | 2026-12-17 |
| 9 | Comparison, decision panel, entry points | PASS | Antigravity | `feature/infraos-v2-phase07-release-readiness` | 2026-12-17 |
| 10 | Executive Intelligence Brief (API + UI) | PASS | Antigravity (Part 1 + Part 2) | `feature/infraos-v2-phase07-release-readiness` | 2026-12-17 |
| 11 | Hardening, red-team, evaluation (`ai:nexus-eval`) | TODO | — | — | — |
| 12 | Demo, docs, phase closure & full regression | TODO | — | — | — |

## Approvals Granted

- **2026-12-17 — Approval 1 (`nexus_investigations` collection + index + retention):** Approved collection `nexus_investigations`, single compound index `{ actorId: 1, createdAt: -1 }`, and 30-day TTL retention (`expiresAt`, matching Copilot turns).
- **2026-12-17 — Approval 2 (RBAC permissions):** Approved `nexus.investigate` (`SUPER_ADMIN`, `GOV_ADMIN`, `AGENCY_OFFICER`, `PROJECT_MANAGER`; never `CONTRACTOR`/`CITIZEN`) and `nexus.brief.executive` (`SUPER_ADMIN`, `GOV_ADMIN`).
- **2026-12-17 — Approval 3 (`ai-gate` feature key `nexus`):** Approved `"nexus"` in `AiFeatureKey` and `governance/ai.defaults.ts` (`toggle: true`, `6 / 10min` per user, `300 / day` per agency, `10` cost units, concurrency `1`).
- *(Pending — Item 4 Demo Seed Extension is NOT approved yet; ask again in Phase 12.)*

## Open Issues

- None in Phase 0. Pre-existing unrelated working-tree modifications (`apps/web/package.json`, `package-lock.json`, `docs/Template and doc/`, `Prompts/`) were left untouched.
- Owner approval is required on the 4 proposals in `docs/nexus/APPROVALS_REQUEST.md` before Phase 6 (collection, index, permissions, `ai-gate` defaults), Phase 10 (`nexus.brief.executive`), and Phase 12 (demo seed extension).

---

## Phase 0 — Agent Setup, ADR, Contracts & Eval Fixtures (2026-12-16)

- **Task:** NEXUS Phase 0 — Prepare shared agent rules, architecture docs, ADR-013, shared TypeScript API contracts, synthetic eval fixtures, and approvals proposal (docs & shared types only; zero runtime code).
- **Status:** `PASS`
- **Implemented:**
  - `docs/nexus/NEXUS_CONTEXT.md` (Part B shared mission, 14 rules, architecture, agent table, contracts, commands, standard report format).
  - `docs/nexus/PROGRESS.md` (Phases 0–12 table, empty Approvals Granted section, Open Issues, Phase 0 handoff entry).
  - `AGENTS.md` (root agent instructions for Codex & Antigravity pointing to `CLAUDE.md`, `docs/nexus/NEXUS_CONTEXT.md`, and `docs/nexus/PROGRESS.md`, Windows/PowerShell note, hard rules, report format).
  - `.agents/rules/infraos-nexus.md` (Antigravity `trigger: always_on` workspace rule with pointers and 14 one-line NEXUS rules).
  - `docs/adr/ADR-013-nexus-multi-agent-orchestration.md` + index entry in `docs/adr/README.md`.
  - `docs/architecture/nexus-architecture.md` (Mermaid system diagram, agent table, data flows for `conflict`/`project`/`question`, trust boundaries, failure modes table).
  - `packages/shared-types/src/api/nexus.ts` + type re-exports in `packages/shared-types/src/index.ts`.
  - `apps/api/tests/fixtures/nexus/eval-cases.json` (12 synthetic eval cases including 3 denial/cross-agency cases and 2 prompt-injection-document cases).
  - `docs/nexus/APPROVALS_REQUEST.md` (proposals with reason & risk for `nexus_investigations` collection + index + retention, `nexus.investigate` & `nexus.brief.executive` permissions, `ai-gate` `nexus` defaults, and Phase 12 demo seed extension).
- **Files changed:**
  - Added: `AGENTS.md`, `.agents/rules/infraos-nexus.md`, `docs/nexus/NEXUS_CONTEXT.md`, `docs/nexus/PROGRESS.md`, `docs/nexus/APPROVALS_REQUEST.md`, `docs/adr/ADR-013-nexus-multi-agent-orchestration.md`, `docs/architecture/nexus-architecture.md`, `packages/shared-types/src/api/nexus.ts`, `apps/api/tests/fixtures/nexus/eval-cases.json`
  - Modified: `docs/adr/README.md`, `packages/shared-types/src/index.ts`
- **Checks:**
  - `npm run type-check:api` (`@infraos/shared-types` has no `type-check` script) — exit `0` (`0` errors).
  - JSON validation of `apps/api/tests/fixtures/nexus/eval-cases.json` — exit `0` (`eval-cases count: 12`).
  - `git diff --check -- AGENTS.md .agents/rules/infraos-nexus.md docs/adr/README.md docs/adr/ADR-013-nexus-multi-agent-orchestration.md docs/architecture/nexus-architecture.md docs/nexus/ packages/shared-types/src/ apps/api/tests/fixtures/nexus/eval-cases.json` — exit `0` (clean after normalizing LF on `packages/shared-types/src/index.ts`).
- **Deferred checks:** Full `test:api`, `test:web`, `lint`, and `build` (not required for Phase 0 docs/types-only change per `CLAUDE.md` §3).
- **Preview:** None (no server started).
- **Issues:** None.
- **Approvals needed:** Owner decision on all 4 proposals in `docs/nexus/APPROVALS_REQUEST.md` (collection/index/retention, permissions, `ai-gate` `nexus` defaults, demo seed extension).
- **Git:** No branch create/switch, stage, commit, push, or merge executed (current branch: `feature/infraos-v2-phase07-release-readiness` @ `8e9dc54`).
- **Next:** Phase 1 — Agent runtime extraction (`runAgentLoop` shared by Copilot). Do not start until owner reviews and instructs.

---

## Phase 1 — Agent Runtime Extraction (`runAgentLoop`) (2026-12-16)

- **Task:** NEXUS Phase 1 — Extract the generic bounded tool loop from `copilot-planner.ts` into reusable `runAgentLoop` for both Copilot and NEXUS agents with zero change to Copilot behaviour.
- **Status:** `PASS`
- **Implemented:**
  - Created `apps/api/src/modules/ai/nexus/runtime/agent-loop.ts` exporting `AgentSpec`, `AgentLoopInput`, `AgentExecutedFact`, `AgentLoopResult`, and `runAgentLoop(spec, input)`.
  - Preserved all Copilot planner logic unchanged: cold-start warm-up, bounded round loop, wall-clock guard (returns `PARTIAL` when exhausted), cancellation (`CANCELLED`), permission + `spec.toolAllowlist` intersection filtering, Zod→JSON schema catalog, ID provenance validation (supports shared `provenancePool`), per-tool timeout, `factOffset` fact numbering, usage accounting, single transport retry, `onStep` emission, final synthesis round, and `verifyCopilotAnswer` grounding.
  - Plumbed `spec.instructions` unused with a Phase 3 `TODO` (not sent to FastAPI yet).
  - Rewrote `apps/api/src/modules/ai/copilot/copilot-planner.ts` as a thin wrapper calling `runAgentLoop(COPILOT_SPEC, params)` with identical constants (`4` rounds, `8` calls, `45_000` ms wall clock, `8_000` ms tool timeout, `15` facts/tool), no allowlist, and unchanged exported `RunPlannerParams`, `PlannerResult`, and `runCopilotPlanner`.
  - Created `apps/api/tests/nexus-agent-loop.test.ts` (7 unit tests with fake `aiClient`).
- **Files changed:**
  - Added: `apps/api/src/modules/ai/nexus/runtime/agent-loop.ts`, `apps/api/tests/nexus-agent-loop.test.ts`
  - Modified: `apps/api/src/modules/ai/copilot/copilot-planner.ts`, `docs/nexus/PROGRESS.md`
- **Checks:**
  - BEFORE baseline:
    - `npm run test -w @infraos/api -- tests/copilot-planner-coldstart.test.ts tests/copilot.test.ts tests/ai-grounding.test.ts` — exit `0` (`3` files, `39` tests passed).
    - `npm run test -w @infraos/api -- tests/ai-redteam/copilot-redteam.test.ts` — exit `0` (`1` file, `7` tests passed).
  - AFTER verification:
    - `tests/copilot-planner-coldstart.test.ts` (`4/4`), `tests/copilot.test.ts` (`12/12`), `tests/ai-grounding.test.ts` (`23/23`), `tests/ai-redteam/copilot-redteam.test.ts` (`7/7`) — identical (`4` files, `46/46` passed).
    - `npm run test -w @infraos/api -- tests/nexus-agent-loop.test.ts` — exit `0` (`1` file, `7/7` passed).
    - `npm run type-check:api` — exit `0` (`0` errors).
    - `git diff --check -- apps/api/src/modules/ai/nexus/runtime/agent-loop.ts apps/api/src/modules/ai/copilot/copilot-planner.ts apps/api/tests/nexus-agent-loop.test.ts` — exit `0`.
- **Deferred checks:** Full `test:api`, `test:web`, `lint`, and `build` (deferred to Phase 12 per `CLAUDE.md` §3).
- **Preview:** None (no server started).
- **Issues:** None.
- **Approvals needed:** None for Phase 1 (Phase 6/10/12 approvals remain pending in `docs/nexus/APPROVALS_REQUEST.md`).
- **Git:** No branch create/switch, stage, commit, push, or merge executed.
- **Next:** Phase 2 — NEXUS read-only tools (6 new authorized tools). Do not start until owner reviews and instructs.

---

## Phase 2 — NEXUS Read-Only Authorized Tools (2026-12-16)

- **Task:** NEXUS Phase 2 — Add 6 read-only, permission- and scope-checked tools for NEXUS specialists reusing existing RoadSync, InfraMap, and Project services (`getAgentTool` wired into `runAgentLoop` without changing `COPILOT_TOOLS`).
- **Status:** `PASS`
- **Implemented:**
  - Created `apps/api/src/modules/ai/nexus/tools/nexus-tools.ts` exporting `NEXUS_TOOLS` (all `readOnly: true`, strict Zod args, matching REST route permissions, `link()`, ≤15 concise facts) and `getAgentTool(name)`:
    1. `get_conflict_record({ conflictId })` (`roadsync.conflict.read`) via `whoIs` + `getDossier`.
    2. `get_conflict_schedule_analysis({ conflictId })` (`roadsync.conflict.read`) via `whoIs` + `loadWorld` + `schedule.analysis`.
    3. `get_nearby_works({ conflictId?, projectId?, radiusM <= 2000 })` (`map.view.internal`) via `inframap.context.service#nearby` (+ `getMap` for conflicts when actor has `roadsync.conflict.read`).
    4. `get_project_dependencies({ projectId })` (`project.read`, `project.timeline.read`) via `dependency.service#listProjectDependencies`.
    5. `get_advisor_plans({ conflictId })` (`roadsync.conflict.read`) via `adviceFor(who, id, { refresh: false, canWrite: false })`.
    6. `simulate_conflict_scenario({ conflictId, levers })` (`roadsync.conflict.read`) via non-persisting `simulator.ts#simulate` (max `SIM.MAX_LEVERS = 8`).
  - Updated `apps/api/src/modules/ai/nexus/runtime/agent-loop.ts` to resolve allowlisted specialist tools through `getAgentTool(name)` while keeping Copilot (`toolAllowlist === undefined`) restricted strictly to `COPILOT_TOOLS`.
  - Created `apps/api/tests/nexus-tools.test.ts` on isolated `MongoMemoryReplSet` verifying happy path, cross-agency `NOT_FOUND`, unauthenticated `DENIED`, invalid Zod args rejection, ≤15 facts cap, non-persisting `Scenario` count unchanged, foreign-agency lever `assumption=true` + `actionable=false`, and unchanged `COPILOT_TOOLS` snapshot.
- **Files changed:**
  - Added: `apps/api/src/modules/ai/nexus/tools/nexus-tools.ts`, `apps/api/tests/nexus-tools.test.ts`
  - Modified: `apps/api/src/modules/ai/nexus/runtime/agent-loop.ts`, `docs/nexus/PROGRESS.md`
- **Checks:**
  - `npm run test -w @infraos/api -- tests/nexus-tools.test.ts` — exit `0` (`1` file, `7/7` passed).
  - `npm run test -w @infraos/api -- tests/nexus-agent-loop.test.ts` — exit `0` (`1` file, `7/7` passed).
  - `npm run type-check:api` — exit `0` (`0` errors).
  - `git diff --check -- apps/api/src/modules/ai/nexus/tools/nexus-tools.ts apps/api/src/modules/ai/nexus/runtime/agent-loop.ts apps/api/tests/nexus-tools.test.ts` — exit `0`.
- **Deferred checks:** Full `test:api`, `test:web`, `lint`, and `build` (deferred to Phase 12 per `CLAUDE.md` §3).
- **Preview:** None (no server started).
- **Issues:** None.
- **Approvals needed:** None for Phase 2 (Phase 6/10/12 proposals remain pending in `docs/nexus/APPROVALS_REQUEST.md`).
- **Git:** No branch create/switch, stage, commit, push, or merge executed.
- **Next:** Phase 3 — AI-service endpoints (4 new FastAPI LLM routes + TS client contracts). Do not start until owner reviews and instructs.

---

## Phase 3 — Stateless FastAPI NEXUS LLM Endpoints & Express Client Contracts (2026-12-16)

- **Task:** NEXUS Phase 3 — Add 4 stateless HMAC-signed FastAPI LLM endpoints (`rag-decompose`, `rag-grade`, `nexus-plan`, `nexus-synthesize`), extend `copilot-step` with optional `agentInstructions`/`promptVersion`, add matching Express Zod contracts + signed client methods, wire `runAgentLoop`, and add fixtures + pytest/Vitest contract tests.
- **Status:** `PASS`
- **Implemented:**
  - `apps/ai-service/app/llm/schemas.py`: Extended `CopilotStepRequest` with optional `agentInstructions` (≤1500) and `promptVersion` (≤40); added Strict request / Lenient output / `LlmMeta` response models for `RagDecompose*`, `RagGrade*`, `NexusPlan*`, `NexusSynthesize*`.
  - `apps/ai-service/app/llm/prompts.py`: Added versioned prompt keys (`ragDecompose: rag-decompose.v1`, `ragGrade: rag-grade.v1`, `nexusPlan: nexus-plan.v1`, `nexusSynthesize: nexus-synthesize.v1`); updated `build_copilot_step` to append delimited role instructions AFTER safety rules (byte-identical when absent); added strict JSON schemas and prompt builders wrapping document chunks/facts as untrusted data (`new_token` + `neutralise`).
  - `apps/ai-service/app/routers/llm.py`: Added `POST /v1/llm/rag-decompose`, `/v1/llm/rag-grade` (drops unknown `supportingChunkIds`), `/v1/llm/nexus-plan` (drops agents not in `availableAgents`), `/v1/llm/nexus-synthesize` (drops unknown `sourceRefs`, supports `strong` tier), plus `log_event` with counts and tokens only.
  - `apps/ai-service/tests/fixtures/`: Added 8 JSON request/response fixtures (`llm-rag-decompose`, `llm-rag-grade`, `llm-nexus-plan`, `llm-nexus-synthesize`) and `apps/ai-service/tests/test_nexus_llm.py` (9 pytest cases covering HMAC `401`, validation `422`, subset validators, strong tier, and byte-identical Copilot prompt).
  - `apps/api/src/modules/ai/`: Extended `ai.config.ts` with 4 optional timeout overrides (documented in `docs/setup/environment.md`), added Zod mirrors in `ai.contracts.ts`, added signed `ragDecompose`/`ragGrade`/`nexusPlan`/`nexusSynthesize` methods in `ai-client.ts`, wired `spec.instructions` + `spec.promptVersion` in `nexus/runtime/agent-loop.ts` (removed Phase 1 `TODO`, aligned `COPILOT_SPEC.promptVersion` to `"copilot.v1"`), and extended `apps/api/tests/ai-llm-contracts.test.ts` with all 8 new JSON fixtures.
- **Files changed:**
  - Added: `apps/ai-service/tests/test_nexus_llm.py`, `apps/ai-service/tests/fixtures/llm-rag-decompose.{request,response}.json`, `apps/ai-service/tests/fixtures/llm-rag-grade.{request,response}.json`, `apps/ai-service/tests/fixtures/llm-nexus-plan.{request,response}.json`, `apps/ai-service/tests/fixtures/llm-nexus-synthesize.{request,response}.json`
  - Modified: `apps/ai-service/app/llm/schemas.py`, `apps/ai-service/app/llm/prompts.py`, `apps/ai-service/app/routers/llm.py`, `apps/api/src/modules/ai/ai.config.ts`, `apps/api/src/modules/ai/ai.contracts.ts`, `apps/api/src/modules/ai/ai-client.ts`, `apps/api/src/modules/ai/nexus/runtime/agent-loop.ts`, `apps/api/src/modules/ai/copilot/copilot-planner.ts`, `apps/api/tests/ai-llm-contracts.test.ts`, `docs/setup/environment.md`, `docs/nexus/PROGRESS.md`
- **Checks:**
  - `cd apps/ai-service; .venv\Scripts\python -m pytest -q` — exit `0` (`106` passed, `3` pre-existing warnings, `0` real LLM calls).
  - `npm run test -w @infraos/api -- tests/ai-llm-contracts.test.ts tests/nexus-agent-loop.test.ts` — exit `0` (`2` files, `24/24` passed).
  - `npm run type-check:api` — exit `0` (`0` errors).
  - `git diff --check -- apps/ai-service/app/ apps/ai-service/tests/ apps/api/src/modules/ai/ apps/api/tests/ai-llm-contracts.test.ts docs/setup/environment.md` — exit `0`.
- **Deferred checks:** Full `test:api`, `test:web`, `lint`, and `build` (deferred to Phase 12 per `CLAUDE.md` §3).
- **Preview:** None (no server started).
- **Issues:** None.
- **Approvals needed:** None for Phase 3 (Phase 6/10/12 proposals remain pending in `docs/nexus/APPROVALS_REQUEST.md`).
- **Git:** No branch create/switch, stage, commit, push, or merge executed.
- **Next:** Phase 4 — Agentic RAG (`agentic-rag.ts`). Do not start until owner reviews and instructs.

---

## Phase 4 — Evidence Agent Agentic RAG (`agentic-rag.ts`) (2026-12-16)

- **Task:** NEXUS Phase 4 — Build the Evidence agent's iterative, self-grading Agentic RAG loop over authorized documents only (`resolveScope` + `allowedDocumentIds` + chunk re-authorization + injection screening + redaction + grounding + real count-only activity events).
- **Status:** `PASS`
- **Implemented:**
  - Created `apps/api/src/modules/ai/nexus/rag/agentic-rag.ts` exporting `runAgenticRag(input)`:
    - Enforces `docContext` + `needPerm(d.ctx, "document.ask")` + `resolveScope` narrowed by optional `subjectScope` (`projectIds`, `agencyId`); empty scope returns `INSUFFICIENT_EVIDENCE` with 0 LLM/search calls.
    - Decomposes via `aiClient().ragDecompose` (max 4); falls back to `[original question]` and emits `ERROR`→`SKIPPED` on failure.
    - Iteratively retrieves per sub-question via `aiClient().search` with `allowedDocumentIds`, hydrates and re-authorizes `ACTIVE` `DocumentChunk` rows, reranks with `perDocCap`, drops `looksLikeInjection` chunks (counting `injectionDropped`), redacts PII (`redactText`), dedupes by `chunkId`, caps at `maxChunksTotal` (`24`), and grades via `aiClient().ragGrade` (≤2 extra rounds, early stop when covered or no new chunks).
    - Generates grounded answer via `aiClient().answer` + `verifyAnswer`, mapping citations to offset `ExecutedFactRef` entries (`type: "document_chunk"`, `documentId`, `chunkId`, `label`, `link: "/documents/:id"`).
    - Emits count-only `RETRIEVAL` and `GRADE` events (never logs/emits chunk text).
  - Created `apps/api/tests/nexus-agentic-rag.test.ts` (5 integration/unit tests on isolated `MongoMemoryReplSet` with fake `aiClient`).
  - Added 5 Agentic RAG synthetic eval cases (`NEXUS-EVAL-013`–`017`) to `apps/api/tests/fixtures/nexus/eval-cases.json` (total 17 cases).
- **Files changed:**
  - Added: `apps/api/src/modules/ai/nexus/rag/agentic-rag.ts`, `apps/api/tests/nexus-agentic-rag.test.ts`
  - Modified: `apps/api/tests/fixtures/nexus/eval-cases.json`, `docs/nexus/PROGRESS.md`
- **Checks:**
  - `npm run test -w @infraos/api -- tests/nexus-agentic-rag.test.ts` — exit `0` (`1` file, `5/5` passed).
  - `npm run test -w @infraos/api -- tests/ai-qa.test.ts` — exit `0` (`1` file, `24/24` passed).
  - `npm run type-check:api` — exit `0` (`0` errors).
  - `eval-cases.json` validation — exit `0` (`17` cases).
  - `git diff --check -- apps/api/src/modules/ai/nexus/rag/agentic-rag.ts apps/api/tests/nexus-agentic-rag.test.ts apps/api/tests/fixtures/nexus/eval-cases.json` — exit `0`.
- **Deferred checks:** Full `test:api`, `test:web`, `lint`, and `build` (deferred to Phase 12 per `CLAUDE.md` §3).
- **Preview:** None (no server started).
- **Issues:** None.
- **Approvals needed:** None for Phase 4 (Phase 6/10/12 proposals remain pending in `docs/nexus/APPROVALS_REQUEST.md`).
- **Git:** Owner authorized committing and pushing to `development` and `main`.
- **Next:** Phase 5 — Multi-agent orchestrator (Supervisor, specialists, Validator, Synthesizer). Do not start until owner reviews and instructs.

---

## Phase 5 — Multi-Agent Orchestrator, Specialists & Deterministic Validator (2026-12-17)

- **Task:** NEXUS Phase 5 — Implement the pure multi-agent orchestration service (Supervisor → parallel specialists → Scenario stub → deterministic Validator → Synthesizer → Validator → `NexusDecisionBrief`) with zero DB persistence or REST routes yet.
- **Status:** `PASS`
- **Implemented:**
  - Created 5 specialist agent modules under `apps/api/src/modules/ai/nexus/agents/`:
    - `spatial.agent.ts` (`nexus-spatial-v1`, 3/4/25s, `get_roadsync_conflicts`, `get_conflict_record`, `get_nearby_works`)
    - `schedule.agent.ts` (`nexus-schedule-v1`, 3/4/25s, `get_project_milestones`, `get_project_dependencies`, `get_conflict_schedule_analysis`)
    - `finance.agent.ts` (`nexus-finance-v1`, 2/3/20s, `get_project_finance_summary`)
    - `risk.agent.ts` (`nexus-risk-v1`, 2/3/20s, `get_project_risk`, `get_inspection_summary`, `get_contractor_performance`)
    - `evidence.agent.ts` (`nexus-evidence-v1`, 30s, adapts `runAgenticRag` to specialist result shape)
  - Created `apps/api/src/modules/ai/nexus/validator.ts` (`validateBriefOutput`): enforces ≥1 valid non-DENIED/non-ERROR `sourceRef`, numeric/currency/date grounding via `extractFigures`/`figureAppearsIn` (dropping unbacked claims and recording `unverifiedFigures`), entity ID provenance via `extractIdsFromText`, and `recommendation.alternativeKey` presence in verified alternatives.
  - Created `apps/api/src/modules/ai/nexus/orchestrator.ts` (`runInvestigation`, `buildAlternatives` stub): RBAC-clamped Supervisor routing (`conflict`, `project`, and `nexusPlan`-backed `question`), `Promise.allSettled` parallel specialist execution with disjoint `factOffset` blocks (`(idx+1)*100`), shared `provenancePool`, 90s global wall clock, monotonic `NexusEvent` sequencing (no free-text reasoning), deterministic `NexusSource[]` merging, strong-tier `nexusSynthesize(mode: "decision")`, pre- and post-validation, and honest status derivation (`COMPLETED`, `PARTIAL`, `INSUFFICIENT_EVIDENCE`, `FAILED`, `CANCELLED`).
  - Created `apps/api/tests/nexus-orchestrator.test.ts` (5 unit tests with fake `aiClient` and stubbed tools).
- **Files changed:**
  - Added: `apps/api/src/modules/ai/nexus/agents/{spatial,schedule,finance,risk,evidence}.agent.ts`, `apps/api/src/modules/ai/nexus/validator.ts`, `apps/api/src/modules/ai/nexus/orchestrator.ts`, `apps/api/tests/nexus-orchestrator.test.ts`
  - Modified: `docs/nexus/PROGRESS.md`
- **Checks:**
  - `npm run test -w @infraos/api -- tests/nexus-orchestrator.test.ts` — exit `0` (`1` file, `5/5` passed).
  - `npm run type-check:api` — exit `0` (`0` errors).
  - `git diff --check -- apps/api/src/modules/ai/nexus/agents/ apps/api/src/modules/ai/nexus/validator.ts apps/api/src/modules/ai/nexus/orchestrator.ts apps/api/tests/nexus-orchestrator.test.ts` — exit `0`.
- **Deferred checks:** Full `test:api`, `test:web`, `lint`, and `build` (deferred to Phase 12 per `CLAUDE.md` §3).
- **Preview:** None (no server started).
- **Issues:** None.
- **Approvals needed:** Owner approval on `docs/nexus/APPROVALS_REQUEST.md` is now required **before starting Phase 6** (new collection `nexus_investigations`, index `{ actorId: 1, createdAt: -1 }`, permissions `nexus.investigate` & `nexus.brief.executive`, and `ai-gate` feature key `nexus`).
- **Git:** No branch create/switch, stage, commit, push, or merge executed.
- **Next:** Phase 6 — Persistence, permissions, routes, `ai-gate`, and seed (gated on owner approval of `docs/nexus/APPROVALS_REQUEST.md`). Do not start until owner reviews and instructs.

---

## Phase 6 — Persistence, Permissions, Routes, `ai-gate` & Audit (2026-12-17)

- **Task:** NEXUS Phase 6 — Expose the pure Phase 5 orchestrator through authorized, rate-limited, `ai-gate`-governed, audited async Express endpoints with persisted events, implementing only owner-approved items 1–3.
- **Status:** `PASS`
- **Approvals used:**
  - Approval 1 (`2026-12-17`): `nexus_investigations` collection, single compound index `{ actorId: 1, createdAt: -1 }`, and 30-day TTL retention (`expiresAt`, matching Copilot turns).
  - Approval 2 (`2026-12-17`): `nexus.investigate` (`SUPER_ADMIN`, `GOV_ADMIN`, `AGENCY_OFFICER`, `PROJECT_MANAGER`) and `nexus.brief.executive` (`SUPER_ADMIN`, `GOV_ADMIN`); explicitly blocked on `CONTRACTOR` and `CITIZEN`.
  - Approval 3 (`2026-12-17`): `AiFeatureKey` `"nexus"` + `ai-gate` defaults (`toggle: true`, `6 / 10min` per user, `300 / day` per agency, `10` cost units, concurrency `1`).
  - *(Item 4 Demo Seed Extension was NOT approved and NOT touched.)*
- **Implemented:**
  - **Shared contracts & permissions:** Added `nexus.investigate` and `nexus.brief.executive` to `packages/shared-types/src/permissions.ts`; added `"nexus"` to `AI_FEATURE_KEYS` and `"nexus.investigation_started"` / `"nexus.investigation_completed"` / `"nexus.investigation_cancelled"` (matching `AuditLog`'s `domain.snake_case` schema regex) to `packages/shared-types/src/ai-copilot.ts`; added `"NEXUS"` to `AI_USAGE_PURPOSES` in `packages/shared-types/src/ai-rag.ts`.
  - **Governance & `ai-gate`:** Added `nexus` defaults (`6 / 10min`, `300 / day`, `10` cost units, `nexusEnabled: true`) across `ai.defaults.ts`, `settings.model.ts`, `ai-governance.routes.ts`, `ai-governance.service.ts`, and `model-router.ts`. Updated `ai-gate.ts` to enforce per-user concurrency `1` for `"nexus"` (`acquireUserConcurrency` / `releaseUserConcurrency`) and map `purpose: "NEXUS"`. Added `"nexus"` color/label entries (EN/SI/TA) in `apps/web/src/components/ai-admin/usage-charts.tsx` and `apps/web/src/lib/ai-admin/messages-{en,si,ta}.ts` so `type-check:web` stays green.
  - **RBAC & permission sync:** Added `nexus.investigate` / `nexus.brief.executive` to `system-role-permissions.ts` and blocked both on `CONTRACTOR`/`CITIZEN` in `admin-role.policy.ts`. Created additive, dry-run-by-default `sync-nexus-permissions.ts` + CLI script `apps/api/src/scripts/sync-nexus-permissions.ts` + `"db:sync:nexus-permissions"` in `apps/api/package.json` (NOT run against any live database).
  - **Persistence, service & routes:**
    - `apps/api/src/modules/ai/nexus/investigation.model.ts` (`nexus_investigations`, `{ actorId: 1, createdAt: -1 }`, 30-day TTL `expiresAt`).
    - `apps/api/src/modules/ai/nexus/nexus.schema.ts` (strict Zod schemas for `conflict`/`project`/`question` subjects, list query, id param, cancel).
    - `apps/api/src/modules/ai/nexus/investigation.service.ts` (conflict/project readability pre-checks → `404`, `checkGate`/`recordGate`, `releaseUserConcurrency` in `finally`, batched event persistence capped at 200, creator-only ownership → `404`, cancellation, privacy-safe audit logs with zero question text).
    - `apps/api/src/modules/ai/nexus/nexus.routes.ts` mounted at `/nexus` in `apps/api/src/routes/v1.ts`: `POST /nexus/investigations` (`202`), `GET /nexus/investigations` (paginated), `GET /nexus/investigations/:id`, `POST /nexus/investigations/:id/cancel`.
  - **Tests:** `apps/api/tests/nexus-routes.test.ts` (10 integration tests on isolated `MongoMemoryReplSet`).
- **Files changed:**
  - Added: `apps/api/src/modules/ai/nexus/investigation.model.ts`, `apps/api/src/modules/ai/nexus/nexus.schema.ts`, `apps/api/src/modules/ai/nexus/investigation.service.ts`, `apps/api/src/modules/ai/nexus/nexus.routes.ts`, `apps/api/src/modules/identity/seed/sync-nexus-permissions.ts`, `apps/api/src/scripts/sync-nexus-permissions.ts`, `apps/api/tests/nexus-routes.test.ts`
  - Modified: `packages/shared-types/src/permissions.ts`, `packages/shared-types/src/ai-copilot.ts`, `packages/shared-types/src/ai-rag.ts`, `apps/api/src/modules/ai/governance/ai.defaults.ts`, `apps/api/src/modules/ai/governance/settings.model.ts`, `apps/api/src/modules/ai/governance/ai-governance.routes.ts`, `apps/api/src/modules/ai/governance/ai-governance.service.ts`, `apps/api/src/modules/ai/governance/ai-gate.ts`, `apps/api/src/modules/ai/governance/model-router.ts`, `apps/api/src/modules/identity/seed/system-role-permissions.ts`, `apps/api/src/modules/identity/admin-roles/admin-role.policy.ts`, `apps/api/src/routes/v1.ts`, `apps/api/package.json`, `apps/web/src/components/ai-admin/usage-charts.tsx`, `apps/web/src/lib/ai-admin/messages-en.ts`, `apps/web/src/lib/ai-admin/messages-si.ts`, `apps/web/src/lib/ai-admin/messages-ta.ts`, `docs/nexus/PROGRESS.md`
- **Checks:**
  - `npm run test -w @infraos/api -- tests/nexus-routes.test.ts` — exit `0` (`1` file, `10/10` passed).
  - `npm run type-check:api` — exit `0` (`0` errors).
  - `npm run lint:api` — exit `0` (`0` errors, `0` warnings).
  - `npm run type-check:web` — exit `0` (`0` errors).
  - `git diff --check -- packages/ apps/ docs/nexus/` — exit `0`.
- **Deferred checks:** Full `test:api`, `test:web`, and `build` (deferred to Phase 12 per `CLAUDE.md` §3).
- **Preview:** None (no server started).
- **Issues:** None. Note: `AuditLog` enforces `/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/` on `action`, so NEXUS audit actions use `nexus.investigation_started`, `nexus.investigation_completed`, and `nexus.investigation_cancelled` (consistent with `ai.copilot_turn_*`).
- **Approvals needed:** Item 4 (demo seed extension) remains pending for Phase 12. No new approvals needed for Phase 7.
- **Git:** No branch create/switch, stage, commit, push, or merge executed.
- **Next:** Phase 7 — Scenarios & human decision (deterministic A/B/C alternatives + decision endpoint). Do not start until owner reviews and instructs.

---

## Phase 7 — Deterministic Scenarios (A/B/C) & Human Decision Handoff (2026-12-17)

- **Task:** NEXUS Phase 7 — Fill the Scenario step with deterministic A/B/C alternatives from the existing RoadSync advisor + non-persisting simulator, constrain recommendations in Validator, and add the human decision endpoint (`POST /api/v1/nexus/investigations/:id/decision`) returning RoadSync handoff drafts only.
- **Status:** `PASS`
- **Implemented:**
  - Created `apps/api/src/modules/ai/nexus/scenarios.ts` (`buildAlternatives`):
    - Returns `[]` for `project` and `question` subjects (zero fabricated alternatives).
    - For `conflict` subjects, builds Alternative `A` (baseline metrics from executed facts / loaded conflict world) and Alternatives `B`/`C` (top two `adviceFor` plans evaluated through non-persisting `simulate(who, conflictId, plan.levers)`).
    - Enforces `actionable: false` + explicit counterpart agency assumptions whenever any lever touches another agency; sets `costLkr` only from an authorized `get_project_finance_summary` fact (otherwise `null` + `"No recorded cost basis"`); emits deterministic `engine` facts/sources into the investigation fact pool.
  - Updated `apps/api/src/modules/ai/nexus/orchestrator.ts` to execute `buildAlternatives`, emit `scenario` `AGENT_START`/`AGENT_END` events, merge engine facts/sources into `factMap`, `synthFacts`, and `sources`, pass `alternatives` (metrics + `actionable`) to `nexusSynthesize`, and pass `validPlanKeys` into Validator.
  - Updated `apps/api/src/modules/ai/nexus/validator.ts` to reject/null out `recommendation.alternativeKey` when not in `alternatives`, when `planKey` is not in `validPlanKeys`, or when the selected / all alternatives are non-actionable, appending clear `openConstraints`.
  - Added `POST /api/v1/nexus/investigations/:id/decision` (`recordDecision` in `investigation.service.ts`, Zod schemas in `nexus.schema.ts`, route in `nexus.routes.ts`, and `"nexus.decision_recorded"` in `packages/shared-types/src/ai-copilot.ts`):
    - Creator-only ownership (`404`), terminal `COMPLETED`/`PARTIAL` with brief required (`409`), atomic single-decision guard (`409` on second decision).
    - For `accept` on an advisor-backed alternative: enforces `roadsync.conflict.read` + (`national` or `roadsync.coordination.respond`) **before storing anything** (`403`), calls `addFeedback(..., { action: "helpful" })` and `handoff(..., target)` (`"coordination"` default, or `"resolution"` / `"simulator"` via query), returning drafts only with zero `CoordinationRequest` / `Scenario` creation.
    - Writes privacy-safe `nexus.decision_recorded` audit row.
  - Added `apps/api/tests/nexus-scenarios.test.ts` (4 tests) and `apps/api/tests/nexus-decision.test.ts` (4 tests) on isolated `MongoMemoryReplSet`, and updated `apps/api/tests/nexus-orchestrator.test.ts` to mock `scenarios.js` for no-DB unit testing.
- **Files changed:**
  - Added: `apps/api/src/modules/ai/nexus/scenarios.ts`, `apps/api/tests/nexus-scenarios.test.ts`, `apps/api/tests/nexus-decision.test.ts`
  - Modified: `apps/api/src/modules/ai/nexus/orchestrator.ts`, `apps/api/src/modules/ai/nexus/validator.ts`, `apps/api/src/modules/ai/nexus/nexus.schema.ts`, `apps/api/src/modules/ai/nexus/investigation.service.ts`, `apps/api/src/modules/ai/nexus/nexus.routes.ts`, `packages/shared-types/src/ai-copilot.ts`, `apps/api/tests/nexus-orchestrator.test.ts`, `docs/nexus/PROGRESS.md`
- **Checks:**
  - `npm run test -w @infraos/api -- tests/nexus-scenarios.test.ts` — exit `0` (`1` file, `4/4` passed).
  - `npm run test -w @infraos/api -- tests/nexus-decision.test.ts` — exit `0` (`1` file, `4/4` passed).
  - `npm run test -w @infraos/api -- tests/nexus-orchestrator.test.ts` — exit `0` (`1` file, `5/5` passed).
  - `npm run type-check:api` — exit `0` (`0` errors).
  - `npm run lint:api` — exit `0` (`0` errors, `0` warnings).
  - `git diff --check -- packages/ apps/ docs/nexus/` — exit `0`.
- **Deferred checks:** Full `test:api`, `test:web`, and production builds (deferred to Phase 12).
- **Preview:** None (no server started).
- **Issues:** None. Note: `AuditLog` requires `domain.snake_case` actions, so the decision audit action is `nexus.decision_recorded` (consistent with `nexus.investigation_*`).
- **Approvals needed:** None for Phase 7 or Phase 8 (Item 4 demo seed extension remains pending for Phase 12).
- **Git:** No branch create/switch, stage, commit, push, or merge executed.
- **Next:** Phase 8 — NEXUS workspace UI (`/nexus`, activity timeline, Decision Brief, evidence inspector). Do not start until owner reviews and instructs.

---

## Phase 8 — `/nexus` Workspace UI, Activity Timeline, Decision Brief & Evidence Inspector (2026-12-17)

- **Task:** NEXUS Phase 8 — Build the `/nexus` workspace UI with typed API client, backoff polling, real persisted agent activity timeline, Decision Brief with citations & unverified-figure notice, Evidence Inspector drawer with `fetchChunkContext`, EN/SI/TA i18n, and `OFFICE_ROLES` navigation.
- **Status:** `PASS`
- **Owner plan adjustments applied:**
  1. Confirmed `nexus.investigate` is NOT seeded for `INSPECTOR` and restricted `/nexus` nav to `OFFICE_ROLES` (`SUPER_ADMIN`, `GOV_ADMIN`, `AGENCY_OFFICER`, `PROJECT_MANAGER`).
  2. Followed Copilot's exact i18n file pattern (`messages-en.ts`, `messages-si.ts`, `messages-ta.ts`, `messages.ts` exporting `getNexusCopy`).
  3. Used existing Civic Atlas design tokens (`var(--status-*)`, `bg-surface`, `bg-surface-muted`, `border-border`, `text-text`, `bg-primary`) with zero literal hex values.
  4. Rendered the warming-up state as a distinct service status banner (`"Waiting for the AI service"`) — never as a fake agent step.
  5. Exported `NEXUS_QUESTION_MAX_LENGTH = 800` in `@infraos/shared-types` and reused it in both `apps/api/src/modules/ai/nexus/nexus.schema.ts` and `NexusComposer`.
  6. Checked ports `3000`/`4000` (`Get-NetTCPConnection`); neither port was listening, so the live browser check was skipped as instructed.
- **Implemented:**
  - **Shared constant:** Exported `NEXUS_QUESTION_MAX_LENGTH = 800` in `packages/shared-types/src/api/nexus.ts` and `packages/shared-types/src/index.ts`; wired into `apps/api/src/modules/ai/nexus/nexus.schema.ts`.
  - **Client, polling & i18n (`apps/web/src/lib/nexus/`):**
    - `api.ts` (`startInvestigation`, `getInvestigation`, `cancelInvestigation`, `listInvestigations` with session epoch/token guards).
    - `use-poll-investigation.ts` (`1s → 2s → 4s → 5s` backoff, stops on terminal status and unmount, pauses when `document.visibilityState === "hidden"`).
    - `messages-en.ts`, `messages-si.ts`, `messages-ta.ts`, `messages.ts` (full key parity across EN/SI/TA; SI/TA domain terms marked for human review).
  - **Workspace & components (`apps/web/src/app/nexus/page.tsx` + `apps/web/src/components/nexus/`):**
    - `nexus-composer.tsx`: question textarea with shared `NEXUS_QUESTION_MAX_LENGTH` counter, locked subject chip for `?conflictId=` / `?projectId=`, start/cancel buttons, and recent investigations list.
    - `agent-activity-timeline.tsx`: per-agent lanes built strictly from `investigation.events` with `aria-live="polite"`, icon + text status labels (`DENIED`, `ERROR`, `OK`, `SKIPPED`, `NOT_FOUND`, `UNAVAILABLE`), i18n tool labels, durations, fact counts, and `RETRIEVAL`/`GRADE`/`VALIDATION` templates.
    - `decision-brief.tsx`: persistent `"AI recommendation — the final decision rests with the authorized official."` banner, summary, evidence level badge, `"Removed unverified figures"` notice + `droppedClaims`, findings grouped by agent with severity badges and keyboard-accessible `[n]` citation chips, and `openConstraints`.
    - `evidence-inspector.tsx`: side drawer with safe internal record links (`isSafeInternalLink`) and `document_chunk` passage loading via existing `fetchChunkContext` (respecting `403`/`404`/error states).
    - `nexus-workspace-client.tsx`: responsive 3-column desktop (`xl:grid-cols-12`) / 2-column tablet / stacked mobile layout handling `QUEUED`, `RUNNING`, distinct AI warming-up notice, `PARTIAL` (naming incomplete/denied agents), `INSUFFICIENT_EVIDENCE`, `FAILED`, `CANCELLED`, `LimitBanner` gate denials, and `403` permission denied.
  - **Navigation:** Added `NEXUS` (`/nexus`) under `Documents & AI` for `OFFICE_ROLES` only in `workspace-nav.ts`, updated `workspace-nav.test.ts` with explicit assertion that `INSPECTOR`/`CONTRACTOR`/`CITIZEN` cannot reach `/nexus`.
  - **Tests:** Added `apps/web/src/components/nexus/nexus-workspace.test.ts` (7 tests covering timeline + `DENIED` + `RETRIEVAL`/`GRADE`, `DecisionBrief` + `unverifiedFigures` + banner, `EvidenceInspector`, `NexusComposer`, polling terminal statuses & backoff schedule, `incompleteAgentsFromEvents`, and EN/SI/TA key parity).
- **Files changed:**
  - Added (12): `apps/web/src/lib/nexus/{api,use-poll-investigation,messages,messages-en,messages-si,messages-ta}.ts`, `apps/web/src/app/nexus/page.tsx`, `apps/web/src/components/nexus/{nexus-composer,agent-activity-timeline,decision-brief,evidence-inspector,nexus-workspace-client}.tsx`, `apps/web/src/components/nexus/nexus-workspace.test.ts`
  - Modified (6): `packages/shared-types/src/api/nexus.ts`, `packages/shared-types/src/index.ts`, `apps/api/src/modules/ai/nexus/nexus.schema.ts`, `apps/web/src/components/auth/workspace-nav.ts`, `apps/web/src/components/auth/workspace-nav.test.ts`, `docs/nexus/PROGRESS.md`
- **Checks:**
  - `npm run test -w @infraos/web -- src/components/nexus/nexus-workspace.test.ts src/components/auth/workspace-nav.test.ts` — exit `0` (`2` files, `19/19` passed).
  - `npm run type-check:web` — exit `0` (`0` errors).
  - `npm run lint:web` — exit `0` (`0` errors; 6 pre-existing unrelated warnings, 0 in NEXUS files).
  - `npm run type-check:api` — exit `0` (`0` errors).
  - `git diff --check -- packages/ apps/ docs/nexus/` — exit `0`.
- **Deferred checks:** Live browser check skipped because ports `3000` and `4000` were not running (`Get-NetTCPConnection -LocalPort 3000,4000 -State Listen` returned empty). Full `test:api`, `test:web`, and production builds deferred to Phase 12.
- **Preview:** None (ports 3000/4000 not running).
- **Issues:** None.
- **Approvals needed:** None for Phase 9 (Item 4 demo seed extension remains pending until Phase 12).
- **Git:** No branch create/switch, stage, commit, push, or merge executed.
- **Next:** Phase 9 — Comparison (A/B/C cards), Decision Panel, and RoadSync/Project entry points. Do not start until owner reviews and instructs.

---

## Phase 9 — Scenario Comparison (A/B/C), Human Decision Panel & Entry Points (2026-12-17)

- **Task:** NEXUS Phase 9 — Add the A/B/C scenario comparison cards, the human decision panel with Radix focus-trapped confirmation dialog and RoadSync draft handoff, and `"Investigate with NEXUS"` entry points in Conflict Dossier and Project Overview.
- **Status:** `PASS`
- **Owner plan adjustments applied:**
  1. Reason-code selector uses strictly `DISMISS_REASONS` from `@/lib/roadsync/advisor` (accepted by both RoadSync advisor feedback and Phase 7 decision schema; zero invented reason codes).
  2. Accepting Option A displays the `"keep current schedule"` note with no handoff and no error; selecting a non-actionable option displays an explicit warning explaining it involves another agency's schedule and accepting only prepares a coordination proposal draft.
  3. Extracted `handoffRouteFor(target, conflictId)` in `apps/web/src/lib/roadsync/advisor.ts` and shared it between `advisor-tab.tsx` and `decision-panel.tsx` right after `stashHandoff`.
  4. Verified Phase 7 handoff requires `roadsync.conflict.read` + (`national` or `roadsync.coordination.respond`) and rendered `403` as a plain no-permission message.
  5. Null `overlapDays` or `score` renders `"—"` and **no bar** (never a zero-width bar).
  6. Exported `canSeeNexusNav(roleKey)` from `workspace-nav.ts` (`OFFICE_ROLES`) and reused it for both entry buttons; all decision buttons disable while a request is in flight and after a decision is recorded.
  7. Checked ports `3000`/`4000` (`Get-NetTCPConnection`); neither port was listening, so the browser check was skipped as instructed.
- **Implemented:**
  - `apps/web/src/components/nexus/scenario-comparison.tsx`: up to 3 cards (`A`, `B`, `C`) with `overlapDays`, `riskBand`, `score`, `durationDays`, `costLkr` (or `"Not estimated — no recorded cost basis"`), proportional bars only for non-null metrics, assumptions list, `"Not actionable — involves another agency's schedule"` flag, citation chips, recommended highlight only when `brief.recommendation.alternativeKey` is set, and `openConstraints` notice when null.
  - `apps/web/src/components/nexus/decision-panel.tsx`: Accept / Defer / Reject controls with `DISMISS_REASONS` selector, Radix `Dialog` confirmation stating nothing is applied automatically, in-flight & post-decision disablement, recorded decision summary, `403`/`409` handling, and RoadSync draft handoff buttons built strictly from API response (`buildHandoffActions` + `stashHandoff` + `handoffRouteFor`).
  - Wired `ScenarioComparison` and `DecisionPanel` into `apps/web/src/components/nexus/nexus-workspace-client.tsx`.
  - Added `recordDecision` in `apps/web/src/lib/nexus/api.ts`, `handoffRouteFor` in `apps/web/src/lib/roadsync/advisor.ts` (reused in `advisor-tab.tsx`), `canSeeNexusNav` in `apps/web/src/components/auth/workspace-nav.ts`, and `"Investigate with NEXUS"` entry links in `conflict-dossier.tsx` (`/nexus?conflictId=`) and `project-overview-client.tsx` (`/nexus?projectId=`).
  - Added EN/SI/TA localization in `messages-{en,si,ta}.ts` with verified key parity.
  - Extended `apps/web/src/components/nexus/nexus-workspace.test.ts` (10 tests total) covering null metrics without bars, non-actionable flag, no-winner `openConstraints`, disabled post-decision panel, `DISMISS_REASONS`, `buildHandoffActions`, and `canSeeNexusNav`.
- **Files changed:**
  - Added (2): `apps/web/src/components/nexus/scenario-comparison.tsx`, `apps/web/src/components/nexus/decision-panel.tsx`
  - Modified (11): `apps/web/src/lib/nexus/api.ts`, `apps/web/src/lib/nexus/messages-{en,si,ta}.ts`, `apps/web/src/lib/roadsync/advisor.ts`, `apps/web/src/components/roadsync/advisor-tab.tsx`, `apps/web/src/components/roadsync/conflict-dossier.tsx`, `apps/web/src/components/projects/project-overview-client.tsx`, `apps/web/src/components/auth/workspace-nav.ts`, `apps/web/src/components/nexus/nexus-workspace-client.tsx`, `apps/web/src/components/nexus/nexus-workspace.test.ts`, `docs/nexus/PROGRESS.md`
- **Checks:**
  - `npm run test -w @infraos/web -- src/components/nexus/nexus-workspace.test.ts src/components/auth/workspace-nav.test.ts` — exit `0` (`2` files, `22/22` passed).
  - `npm run type-check:web` — exit `0` (`0` errors).
  - `npm run lint:web` — exit `0` (`0` errors; 6 pre-existing unrelated warnings, 0 in touched files).
  - `git diff --check -- packages/ apps/ docs/nexus/` — exit `0`.
- **Deferred checks:** Live browser check skipped because ports `3000` and `4000` were not listening (`Get-NetTCPConnection -LocalPort 3000,4000 -State Listen` returned empty). Full `test:api`, `test:web`, and builds deferred to Phase 12.
- **Preview:** None (ports 3000/4000 not running).
- **Issues:** None.
- **Approvals needed:** None for Phase 10 (`nexus.brief.executive` was already approved on `2026-12-17`). Item 4 (demo seed extension) remains pending for Phase 12.
- **Git:** No branch create/switch, stage, commit, push, or merge executed.
- **Next:** Phase 10 — Executive Intelligence Brief (API + UI). Do not start until owner reviews and instructs.

---

## Phase 10 — Executive Intelligence Brief (API + UI) (2026-12-17)

- **Task:** NEXUS Phase 10 (Part 1 API + Part 2 UI, executed with full owner approval) — Deterministic portfolio aggregates + grounded executive narrative (`POST /api/v1/nexus/briefs/executive`) for `SUPER_ADMIN` and `GOV_ADMIN`, with admin dashboard trigger, citations, copy/Markdown/Print-PDF export, and EN/SI/TA i18n.
- **Status:** `PASS`
- **Implemented:**
  - **Shared contracts:** Added `NEXUS_EXECUTIVE_SECTION_KEYS`, `NexusExecutiveSectionKey`, `NexusExecutiveClaim`, `NexusExecutiveSection`, and `NexusExecutiveBriefDto` in `packages/shared-types/src/api/nexus.ts` & `index.ts`; added `"nexus.executive_brief_generated"` to `AI_GOVERNANCE_AUDIT_ACTIONS` in `packages/shared-types/src/ai-copilot.ts`.
  - **Part 1 — API:**
    - `apps/api/src/modules/ai/nexus/executive-brief.ts` (`generateExecutiveBrief`): synchronous bounded execution (4 parallel scope-aware MongoDB aggregates + 1 bounded strong-tier `nexusSynthesize(mode: "executive")` call; zero new collections/indexes). Aggregates project portfolio counts by status, `reportedAt100StillNotCompleted` disclaimer, delayed/on-hold projects, high/critical risk assessments, open RoadSync conflicts by severity band, provisional finance exceptions (`financeSummary`), and upcoming inspections (next 14 days). Applies Phase 5 deterministic `validateBriefOutput` to every claim in every section; empty sections return `{ key, claims: [], empty: true }`; zero LLM calls when scope is empty.
    - `POST /api/v1/nexus/briefs/executive` in `nexus.routes.ts` (`requireAuthenticated`, `requirePermission("nexus.brief.executive")`, `startLimiter`, `ai-gate` `"nexus"`, `releaseUserConcurrency` in `finally`, `nexus.executive_brief_generated` audit).
    - `apps/api/tests/nexus-executive-brief.test.ts` (4 integration tests: non-admin 403, empty scope with 0 LLM calls, agency-scoped `GOV_ADMIN` isolation, invented figure dropped into `unverifiedFigures` with `PARTIAL`).
  - **Part 2 — UI:**
    - `generateExecutiveBrief` in `apps/web/src/lib/nexus/api.ts`; EN/SI/TA localization in `messages-{en,si,ta}.ts`.
    - `apps/web/src/components/nexus/executive-brief.tsx` (`ExecutiveBriefPanel`, `ExecutiveBriefTrigger`, `formatExecutiveBriefMarkdown`): 7 sections with `[n]` citation buttons, `asOf` timestamp, provisional finance & reported-100% notices, evidence badge, `"Removed unverified figures"` notice, `"No items"` for empty sections, copy-to-clipboard, Markdown download, and `Print / Save PDF` (`window.print()`, zero new PDF libraries), plus `generating`/`partial`/`failed`/`limit reached` (`LimitBanner`)/`403` states.
    - Wired `<ExecutiveBriefTrigger locale={locale} />` into `SuperDashboard` (`super-dashboard.tsx`) and `GovDashboard` (`gov-dashboard.tsx`).
    - Extended `apps/web/src/components/nexus/nexus-workspace.test.ts` (11 tests total).
- **Files changed:**
  - Added (3): `apps/api/src/modules/ai/nexus/executive-brief.ts`, `apps/api/tests/nexus-executive-brief.test.ts`, `apps/web/src/components/nexus/executive-brief.tsx`
  - Modified (12): `packages/shared-types/src/api/nexus.ts`, `packages/shared-types/src/index.ts`, `packages/shared-types/src/ai-copilot.ts`, `apps/api/src/modules/ai/nexus/nexus.schema.ts`, `apps/api/src/modules/ai/nexus/nexus.routes.ts`, `apps/web/src/lib/nexus/api.ts`, `apps/web/src/lib/nexus/messages-{en,si,ta}.ts`, `apps/web/src/components/dashboard/super/super-dashboard.tsx`, `apps/web/src/components/dashboard/gov/gov-dashboard.tsx`, `apps/web/src/components/nexus/nexus-workspace.test.ts`, `docs/nexus/PROGRESS.md`
- **Checks:**
  - `npm run test -w @infraos/api -- tests/nexus-executive-brief.test.ts` — exit `0` (`1` file, `4/4` passed).
  - `npm run type-check:api` — exit `0` (`0` errors).
  - `npm run lint:api` — exit `0` (`0` errors, `0` warnings).
  - `npm run test -w @infraos/web -- src/components/nexus/nexus-workspace.test.ts` — exit `0` (`1` file, `11/11` passed).
  - `npm run type-check:web` — exit `0` (`0` errors).
  - `npm run lint:web` — exit `0` (`0` errors; 6 pre-existing unrelated warnings, 0 in touched files).
  - `git diff --check -- packages/ apps/ docs/nexus/` — exit `0`.
- **Deferred checks:** Live browser check skipped because ports `3000` and `4000` were not listening. Full `test:api`, `test:web`, and production builds deferred to Phase 12.
- **Preview:** None (ports 3000/4000 not running).
- **Issues:** None.
- **Approvals needed:** None for Phase 11 (Item 4 demo seed extension remains pending until Phase 12).
- **Git:** No branch create/switch, stage, commit, push, or merge executed.
- **Next:** Phase 11 — Hardening, red-team tests, evaluation (`ai:nexus-eval`), and failure drills. Do not start until owner reviews and instructs.
