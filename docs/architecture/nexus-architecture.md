# INFRAOS NEXUS — Multi-Agent Decision Intelligence Architecture

**Document:** `/docs/architecture/nexus-architecture.md`  
**Status:** Proposed (Phase 0)  
**Related:** [ADR-008](../adr/ADR-008-fastapi-ai-service.md), [ADR-011](../adr/ADR-011-rag-vector-store.md), [ADR-013](../adr/ADR-013-nexus-multi-agent-orchestration.md), [ai-decisions.md](./ai-decisions.md), [security-trust-boundaries.md](./security-trust-boundaries.md)

---

## 1. System Diagram

```mermaid
flowchart TB
  subgraph client["Untrusted Client (Next.js / Browser)"]
    UI["/nexus Workspace, Conflict Dossier, Project Page, Admin Brief"]
  end

  subgraph express["Enforcement & Orchestration Boundary (Express — apps/api)"]
    Routes["POST /api/v1/nexus/investigations\nGET /investigations/:id (poll)\nPOST /:id/cancel | /:id/decision\nPOST /briefs/executive"]
    Gate["AuthN + RBAC + ai-gate\n(concurrency, daily budget)"]
    Sup["Supervisor\n(deterministic routing or /nexus-plan)"]

    subgraph specialists["Parallel Specialists (Promise.allSettled)"]
      Sp["Spatial Agent"]
      Sc["Schedule Agent"]
      Fi["Finance Agent"]
      Ri["Risk Agent"]
      Ev["Evidence Agent\n(Agentic RAG)"]
    end

    Tools["Authorized Read-Only Tool Registry\n+ id-provenance.ts + Scope Services"]
    Scen["Deterministic Scenario Step\n(advisor.service + simulator)"]
    Val["Validator\n(fact, figure, ID, planKey, denial checks)"]
    Syn["Synthesizer\n(Decision Brief)"]
    Store[("MongoDB\nnexus_investigations\n+ Audit Logs")]
  end

  subgraph ai["Stateless Compute (FastAPI — apps/ai-service, HMAC-signed)"]
    LLM["/v1/llm/copilot-step\n/v1/llm/nexus-plan\n/v1/llm/rag-decompose\n/v1/llm/rag-grade\n/v1/llm/nexus-synthesize\n/v1/llm/answer"]
    QSearch["/v1/search\n(allowedDocumentIds filter)"]
    Qdrant[("Qdrant")]
  end

  UI --> Routes --> Gate --> Sup
  Sup --> Sp & Sc & Fi & Ri & Ev
  Sp & Sc & Fi & Ri --> Tools
  Ev --> QSearch --> Qdrant
  Sp & Sc & Fi & Ri & Ev --> LLM
  Sp & Sc & Fi & Ri & Ev --> Scen --> Val --> Syn --> Store
  Syn --> LLM
  Gate --> Store
```

---

## 2. Agent Specifications & Budgets

| Agent | Responsibility | Authorized Read-Only Tools | Budget (Rounds / Calls / Wall ms) |
|---|---|---|---|
| **Supervisor** | Classify subject, select specialist set, produce focused sub-tasks | None (deterministic routing for `conflict`/`project`; `/v1/llm/nexus-plan` for `question`) | 1 LLM call |
| **Spatial** | Geospatial overlap, corridor geometry, nearby works, affected agencies | `get_roadsync_conflicts`, `get_conflict_record`, `get_nearby_works` | 3 / 4 / 25,000 |
| **Schedule** | Project dates, milestones, dependency graph, temporal overlap relation | `get_project_milestones`, `get_project_dependencies`, `get_conflict_schedule_analysis` | 3 / 4 / 25,000 |
| **Finance** | Authorized recorded budget, expense, and payment summary only | `get_project_finance_summary` | 2 / 3 / 20,000 |
| **Risk** | Risk tier/factors, hazard exposure, inspection status, contractor performance | `get_project_risk`, `get_inspection_summary`, `get_contractor_performance` | 2 / 3 / 20,000 |
| **Evidence** | Iterative Agentic RAG (`decompose → retrieve → grade → re-query ≤2 → answer`) | `agentic-rag.ts` (`search_documents`, `answer`) | ≤3 retrieval rounds / 30,000 |
| **Scenario** | Deterministic A/B/C alternatives (`current`, `advisor`, `simulation`) | `get_advisor_plans`, `simulate_conflict_scenario` (non-persisting) | Fixed, 0 LLM calls |
| **Validator** | Strip unbacked claims/figures/IDs, verify `planKey`s, enforce foreign-agency assumptions | Executed tool facts only | 0–1 LLM call |
| **Synthesizer** | Produce `NexusDecisionBrief` narrative grounded in validated facts | None | 1 LLM call (strong tier) |

- **Global wall-clock budget:** ≈ 90,000 ms across the full investigation.
- **Human-in-the-loop:** `humanDecisionRequired: true` is always enforced; acceptance triggers existing RoadSync handoff drafts (`advisor.service.ts#handoff`) rather than automatic mutations.

---

## 3. Data Flow per Subject Kind

### 3.1 `subject.kind === "conflict"` (`{ kind: "conflict", conflictId }`)
1. Express validates `nexus.investigate`, checks `ai-gate`, seeds the ID provenance pool with `conflictId`, and persists a `QUEUED` → `RUNNING` investigation.
2. **Supervisor** deterministically selects `spatial`, `schedule`, `risk`, `evidence`, and (if actor has finance read permission on linked project) `finance`.
3. Specialists run via `Promise.allSettled`, emitting real `AGENT_START`, `TOOL_CALL`, `RETRIEVAL`, `GRADE`, and `AGENT_END` events.
4. **Scenario** runs `get_advisor_plans` and non-persisting `simulate_conflict_scenario` to populate deterministic alternatives `A` (baseline/current), `B`, and `C`, marking foreign-agency levers as `ASSUMPTIONS` (`actionable: false`).
5. **Validator** cross-checks every claim, figure, record ID, and `planKey` against executed tool facts; unbacked numbers move to `evidence.unverifiedFigures`.
6. **Synthesizer** generates the `NexusDecisionBrief`. Human reviews and calls `POST /decision` (`accept` | `reject` | `defer`).

### 3.2 `subject.kind === "project"` (`{ kind: "project", projectId }`)
1. Express seeds provenance with `projectId`.
2. **Supervisor** deterministically selects `schedule`, `finance`, `risk`, `spatial` (for linked conflicts/corridors), and `evidence`.
3. **Scenario** runs only if an active conflict is discovered via tool facts; otherwise alternatives reflect authorized non-mutating options or an empty/baseline list with explicit constraints.
4. **Validator** and **Synthesizer** produce a project-scoped `NexusDecisionBrief`.

### 3.3 `subject.kind === "question"` (`{ kind: "question", text, pageContext? }`)
1. Express seeds provenance with `pageContext.recordId` (if present).
2. **Supervisor** calls `/v1/llm/nexus-plan` (1 LLM call) to classify intent and pick the subset of specialists and sub-tasks.
3. Selected specialists execute strictly within the actor's RBAC permissions; any tool the actor lacks returns `DENIED` (never escalated by the Supervisor).
4. **Validator** and **Synthesizer** produce the brief; if zero verified facts are gathered, status resolves to `INSUFFICIENT_EVIDENCE`.

---

## 4. Trust Boundaries

| Boundary | Rule |
|---|---|
| **Browser → Express** | Untrusted input. `subject`, `pageContext`, and `decision` payloads are validated with strict Zod schemas. Role claims from the client are ignored. |
| **Express → Tool Registry** | Every tool call re-checks `actor.permissions`, agency/resource scope, `readOnly: true`, and `validateArgsProvenance` against the investigation's provenance pool. |
| **Express → FastAPI** | Internal HMAC-signed requests (`AI_INTERNAL_SECRET`). Express passes minimized facts and `allowedDocumentIds`; FastAPI never touches MongoDB. |
| **Documents / Chunks → LLM** | Untrusted data. Every chunk passes `looksLikeInjection` and `redact`, is wrapped as delimited data, and chunk text is never written to logs or `NexusEvent` records. |
| **LLM Output → Response** | Untrusted output. Validated by strict schema + `validator.ts` before persisting or returning to the browser. |

---

## 5. Failure Modes & Expected Statuses

| Failure Mode | System Behaviour | Expected `NexusStatus` | Event / Error Handling |
|---|---|---|---|
| **AI service cold start / unreachable** | Warm-up check fails or times out; deterministic tools still cannot run LLM planning/synthesis | `FAILED` (or `PARTIAL` if deterministic/tool facts were already collected) | `ERROR` event with `status: "UNAVAILABLE"`, `errorCode: "AI_UNAVAILABLE"` |
| **Upstream LLM provider 5xx / timeout** | Affected specialist or Synthesizer catches error cleanly; `Promise.allSettled` preserves sibling outputs | `PARTIAL` if other specialists succeeded; `FAILED` if Supervisor/all failed | `ERROR` event with `status: "ERROR"`, `errorCode: "AI_PROVIDER_ERROR"` |
| **Qdrant down / vector search error** | Evidence agent marks retrieval unavailable; other specialists continue normally | `PARTIAL` (or `COMPLETED` with explicit evidence caveat if other specialists cover subject) | `RETRIEVAL` event with `status: "UNAVAILABLE"`; no fabricated document citations |
| **Tool `DENIED` (missing RBAC or cross-agency)** | Tool returns neutral denied result without leaking existence/private fields; Specialist records constraint | `COMPLETED` or `PARTIAL` (or `INSUFFICIENT_EVIDENCE` if all relevant sources denied) | `TOOL_CALL` event with `status: "DENIED"`; noted in `openConstraints` |
| **Per-agent or global budget exhausted (~90 s)** | Active loops stop cleanly; Validator + Synthesizer run on facts already gathered | `PARTIAL` | `AGENT_END` event with `status: "SKIPPED"` / timeout note; partial brief returned |
| **User clicks Cancel (`POST /:id/cancel`)** | `isCancelled()` check halts loops immediately; partial work discarded or frozen cleanly | `CANCELLED` | Terminal status `CANCELLED`; audit entry recorded |
| **No verified facts / all claims dropped** | Validator drops unbacked claims; Synthesizer does not invent a recommendation | `INSUFFICIENT_EVIDENCE` | `evidence.level: "NONE"`, `recommendation: null` |
