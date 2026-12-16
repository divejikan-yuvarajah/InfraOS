# ADR-013 — NEXUS Multi-Agent Orchestration

**Status:** Proposed  
**Phase:** NEXUS Phase 0  
**Date:** 2026-12-16  
**Related:** [ADR-001](./ADR-001-modular-monolith.md), [ADR-007](./ADR-007-rbac-resource-authorization.md), [ADR-008](./ADR-008-fastapi-ai-service.md), [ADR-011](./ADR-011-rag-vector-store.md)

## Context

INFRAOS already provides deterministic coordination engines (`roadsync/simulator.ts`, `roadsync/advisor.service.ts`), RBAC-enforced domain services, a single-agent bounded Copilot (`apps/api/src/modules/ai/copilot/`), and a stateless FastAPI AI service (`apps/ai-service`) backed by Qdrant. Moving from infrastructure monitoring to **INFRAOS NEXUS** (multi-agent infrastructure decision intelligence with Agentic RAG) requires coordinating multiple domain perspectives (Spatial, Schedule, Finance, Risk, Evidence) and producing structured, verifiable A/B/C decision briefs without weakening existing authorization, determinism, or operational simplicity.

## Decision

1. **Orchestrator–worker workflow inside Express (`apps/api/src/modules/ai/nexus/`):**
   - Implement a Supervisor → parallel specialists (`Promise.allSettled`) → deterministic Scenario → Validator → Synthesizer pipeline directly in TypeScript inside the existing Express modular monolith.
   - All tools are `readOnly: true` and execute per-call RBAC, agency/resource scope, and ID provenance checks (`id-provenance.ts`) via existing Express services.
2. **Stateless LLM endpoints in FastAPI (`apps/ai-service`):**
   - FastAPI remains stateless, HMAC-signed (`AI_INTERNAL_SECRET`), and never accesses MongoDB.
   - Add only stateless structured LLM endpoints (`/v1/llm/nexus-plan`, `/v1/llm/rag-decompose`, `/v1/llm/rag-grade`, `/v1/llm/nexus-synthesize`) plus optional `agentInstructions` on `/v1/llm/copilot-step`.
3. **Shared bounded agent runtime extracted from Copilot:**
   - Extract `runAgentLoop` from `copilot-planner.ts` so Copilot and NEXUS specialists share the same bounded tool-execution, timeout, provenance, and cancellation machinery without changing Copilot behaviour.
4. **Deterministic engines own all numbers:**
   - Overlap days, conflict scores, severity bands, durations, costs, and counts come exclusively from existing deterministic engines (`advisor.service.ts`, `simulator.ts`, `schedule.analysis.ts`, `spatial.analysis.ts`) or executed tool facts. Unbacked figures are dropped by the Validator into `unverifiedFigures`.
5. **Human-in-the-loop decisions only:**
   - NEXUS produces a `NexusDecisionBrief` with `humanDecisionRequired: true`. Agents never persist mutations; an authorized human explicitly accepts, rejects, or defers, and acceptance opens existing RoadSync handoff drafts.

## Reasons

- Preserves the single authorization enforcement boundary in Express (ADR-007, ADR-008) — no duplicated ACL logic or credentials in Python.
- Avoids framework lock-in, hidden prompt chains, and dependency bloat on a resource-constrained Windows development host and Render free/starter tiers.
- Guarantees numeric accuracy and auditability by keeping quantitative calculations strictly deterministic.
- Reuses proven Copilot safety primitives (tool registry, ID provenance, grounding verifier, `ai-gate` concurrency and token budgets).

## Alternatives considered

| Alternative | Why not |
|---|---|
| **LangGraph / CrewAI / AutoGen** | Adds heavy external orchestration frameworks, opaque control flow, harder deterministic auditing, and breaks the "no new frameworks" rule. |
| **Separate agent microservices** | Violates ADR-001 modular monolith, multiplies deployment/ops overhead, and fragments RBAC and session context. |
| **AI-service direct MongoDB access** | Violates ADR-008 and `security-trust-boundaries.md`; bypasses Express RBAC, agency scoping, and audit logging. |
| **LLM-computed schedules / costs / scores** | High hallucination risk on safety- and budget-critical public infrastructure; duplicates existing verified engines (`simulator.ts`, `advisor.service.ts`). |

## Trade-offs

- Custom TypeScript orchestration must be maintained in-house, though it is small, explicit, and fully covered by Vitest unit/red-team tests.
- Synchronous specialist fan-out increases peak token usage per investigation compared to single-turn Copilot, mitigated by `ai-gate` quotas, per-agent budgets, and strict concurrency limits.

## Consequences

- `apps/api/src/modules/ai/nexus/` is the sole orchestration home; no Next.js API routes and no new vector or graph databases.
- Every investigation step is persisted as an explicit `NexusEvent` (no fabricated thinking or chain-of-thought).
- New persistence (`nexus_investigations`), RBAC permissions (`nexus.investigate`, `nexus.brief.executive`), and `ai-gate` feature defaults (`nexus`) require explicit owner approval before implementation (tracked in `docs/nexus/APPROVALS_REQUEST.md`).

## Budgets

| Scope | Limit |
|---|---|
| **Supervisor** | 1 LLM call (deterministic routing for conflict/project; `/nexus-plan` for free questions) |
| **Spatial / Schedule specialists** | Max 3 rounds, 4 tool calls, 25,000 ms each |
| **Finance / Risk specialists** | Max 2 rounds, 3 tool calls, 20,000 ms each |
| **Evidence specialist (Agentic RAG)** | Max 3 retrieval rounds (initial + ≤2 re-queries), 30,000 ms |
| **Scenario (deterministic)** | Fixed calls to `advisor.service.ts` + non-persisting `simulator.ts`, 0 LLM calls |
| **Validator** | 0–1 LLM call over executed facts only |
| **Synthesizer** | 1 LLM call (strong tier) |
| **Global investigation wall clock** | ≈ 90,000 ms (exhausted budget yields `PARTIAL` with gathered facts) |

## Future revisit conditions

- If multi-agency asynchronous workflows later require long-running background jobs spanning hours (exceeding HTTP/polling budgets), introduce a dedicated durable job queue via a new ADR.
