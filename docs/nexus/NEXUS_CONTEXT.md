# INFRAOS NEXUS — Shared Agent Context

> Shared context for all agents (Claude Code, OpenAI Codex, Google Antigravity) building **INFRAOS NEXUS**. Read `CLAUDE.md` and `docs/nexus/PROGRESS.md` before starting any phase.

---

## B1. Mission

Selected subject (RoadSync conflict, project, or free question) → Supervisor plans → specialist agents (Spatial, Schedule, Finance, Risk, Evidence) run in parallel with their own authorized read-only tools → Agentic RAG gathers document evidence iteratively → deterministic Scenario step builds alternatives A/B/C from the existing advisor + simulator → Validator removes any claim, number or ID not backed by an executed tool fact → Synthesizer writes a Decision Brief → an authorized human accepts, rejects or defers → accept opens the existing RoadSync handoff drafts. **The AI never applies a change.**

---

## B2. Non-Negotiable Rules (in addition to `CLAUDE.md` §2)

1. **Authorization in Express, per tool call.** Tools reuse existing scope-aware services and permission checks. The Supervisor cannot grant a tool the actor lacks. UI hiding is not authorization.
2. **Read-only agents.** Every NEXUS tool is `readOnly: true`. Simulation uses the non-persisting path. Saving, sending or applying happens only from an explicit human click on an existing authorized endpoint.
3. **Deterministic numbers.** Overlap days, scores, bands, durations, costs and counts come only from existing engines or tool facts. Unbacked numbers are dropped and listed in `unverifiedFigures`.
4. **ID provenance.** Agents pass only IDs that appeared in user input, page context or earlier tool results (`id-provenance.ts`).
5. **Documents are untrusted data.** Chunks pass `looksLikeInjection` + `redact`, are wrapped as data, and their instructions are never followed. No chunk text in logs or events.
6. **Bounded.** Per-agent rounds/calls/time, global investigation budget, per-user concurrency, `ai-gate` daily budget. Exhausted budget → `PARTIAL` with what was found.
7. **Honest activity.** The activity timeline shows only real persisted events. No fabricated "thinking", no hidden chain-of-thought, no fake progress.
8. **Honest failure.** Cold/unavailable AI service, provider errors, `DENIED` tools, and empty evidence are shown as such.
9. **Other agencies.** Foreign-agency levers are `ASSUMPTIONS` and non-actionable; other agencies' private fields are never read beyond what existing services already show this actor.
10. **Synthetic data only.** Never touch production Atlas. Tests use fake LLM/embedding clients and fixtures; external AI only when the owner explicitly opts in. Live scripts print `SKIPPED` without credentials, never a fake pass.
11. **Approvals.** New collection, index, permission, dependency, seed change or schema change → stop and ask unless already approved in `docs/nexus/PROGRESS.md`.
12. **Copilot stays unchanged.** Existing Copilot behaviour, defaults and tests must keep passing.
13. **No new frameworks.** No LangGraph/CrewAI/AutoGen, no new vector DB, no graph DB, no Next.js API routes, no new services.
14. **Git.** No branch/stage/commit/push/PR/merge without explicit owner approval. Never `git add .`.

---

## B3. Architecture

```text
Browser (/nexus, conflict dossier, project page, admin dashboards)
  │ POST /api/v1/nexus/investigations         GET /api/v1/nexus/investigations/:id (poll)
  │ POST /api/v1/nexus/investigations/:id/cancel | /decision    POST /api/v1/nexus/briefs/executive
  ▼
Express  apps/api/src/modules/ai/nexus/
  runtime/agent-loop.ts      shared bounded tool loop (Copilot uses it too)
  tools/nexus-tools.ts       new read-only tools (registered in tool registry)
  rag/agentic-rag.ts         decompose → retrieve → grade → re-query (≤2) → answer
  agents/*.agent.ts          specialist specs (instructions, tool allowlist, budgets)
  orchestrator.ts            Supervisor → parallel specialists → Scenario → Validator → Synthesizer
  validator.ts  brief.ts  scenarios.ts  executive-brief.ts
  investigation.model.ts  investigation.service.ts  nexus.routes.ts  nexus.schema.ts  nexus.audit.ts
  │ HMAC-signed
  ▼
FastAPI apps/ai-service (stateless)
  /v1/llm/copilot-step (+ optional agentInstructions)   /v1/llm/nexus-plan
  /v1/llm/rag-decompose   /v1/llm/rag-grade   /v1/llm/nexus-synthesize   /v1/search   /v1/llm/answer
```

---

## B4. Agents

| Agent | Job | Tools | Budget (rounds / calls / ms) |
|---|---|---|---|
| **Supervisor** | Classify subject, pick specialists, write sub-tasks | None; deterministic routing + `/nexus-plan` for free questions | 1 LLM call |
| **Spatial** | Overlap, corridor, nearby works, affected agencies | `get_roadsync_conflicts`, `get_conflict_record`, `get_nearby_works` | 3 / 4 / 25,000 |
| **Schedule** | Dates, milestones, dependencies, overlap relation | `get_project_milestones`, `get_project_dependencies`, `get_conflict_schedule_analysis` | 3 / 4 / 25,000 |
| **Finance** | Recorded budget/expense/payment status only | `get_project_finance_summary` | 2 / 3 / 20,000 |
| **Risk** | Risk tier, hazards, inspections, contractor | `get_project_risk`, `get_inspection_summary`, `get_contractor_performance` | 2 / 3 / 20,000 |
| **Evidence** | Agentic RAG over permitted documents | `agentic-rag.ts` (`search_documents`, `answer`) | ≤3 retrieval rounds / 30,000 |
| **Scenario (deterministic)** | Alternatives A/B/C | `get_advisor_plans`, `simulate_conflict_scenario` | Fixed, no LLM |
| **Validator** | Claims, figures, IDs, `planKey`s, denied sources | Executed facts only | 0–1 LLM call |
| **Synthesizer** | Decision Brief narrative | None | 1 LLM call (strong tier) |

Global wall clock ≈ 90 s. Specialists run with `Promise.allSettled`.

---

## B5. Contracts (`packages/shared-types/src/api/nexus.ts`)

```ts
export type NexusSubject =
  | { kind: "conflict"; conflictId: string }
  | { kind: "project"; projectId: string }
  | { kind: "question"; text: string; pageContext?: { type: string; recordId?: string } };

export type NexusAgentKey =
  | "supervisor"
  | "spatial"
  | "schedule"
  | "finance"
  | "risk"
  | "evidence"
  | "scenario"
  | "validator"
  | "synthesizer";

export type NexusStatus =
  | "QUEUED"
  | "RUNNING"
  | "COMPLETED"
  | "PARTIAL"
  | "INSUFFICIENT_EVIDENCE"
  | "FAILED"
  | "CANCELLED";

export type NexusEventKind =
  | "AGENT_START"
  | "TOOL_CALL"
  | "RETRIEVAL"
  | "GRADE"
  | "AGENT_END"
  | "VALIDATION"
  | "ERROR";

export type NexusEventStatus = "OK" | "DENIED" | "NOT_FOUND" | "UNAVAILABLE" | "ERROR" | "SKIPPED";

export type NexusEvent = {
  seq: number;
  at: string;
  agent: NexusAgentKey;
  kind: NexusEventKind;
  tool?: string;
  status: NexusEventStatus;
  labelKey: string;
  params?: Record<string, string | number>;
  durationMs: number;
  factCount?: number;
};

export type NexusSource = {
  n: number;
  type: "record" | "document_chunk" | "engine";
  recordId?: string;
  documentId?: string;
  chunkId?: string;
  label: string;
  link?: string;
  asOf?: string;
  tool: string;
  agent: NexusAgentKey;
};

export type NexusFinding = {
  agent: NexusAgentKey;
  text: string;
  sourceRefs: number[];
  severity?: "info" | "low" | "medium" | "high" | "critical";
  supported: boolean;
};

export type NexusAlternative = {
  key: "A" | "B" | "C";
  label: string;
  planKey?: string;
  scenarioSource: "current" | "advisor" | "simulation";
  metrics: {
    overlapDays: number | null;
    riskBand: string | null;
    score: number | null;
    durationDays: number | null;
    costLkr: number | null;
  };
  assumptions: string[];
  actionable: boolean;
  sourceRefs: number[];
};

export type NexusRecommendation = {
  alternativeKey: "A" | "B" | "C" | null;
  rationale: string;
  sourceRefs: number[];
  openConstraints: string[];
};

export type NexusEvidence = {
  level: "VERIFIED" | "PARTIAL" | "NONE";
  unverifiedFigures: string[];
  droppedClaims: number;
};

export type NexusDecisionBrief = {
  summary: string;
  findings: NexusFinding[];
  alternatives: NexusAlternative[];
  recommendation: NexusRecommendation | null;
  evidence: NexusEvidence;
  sources: NexusSource[];
  humanDecisionRequired: true;
};

export type NexusDecision = {
  action: "accept" | "reject" | "defer";
  alternativeKey?: "A" | "B" | "C";
  reasonCode?: string;
  at: string;
  byUserId: string;
};

export type NexusInvestigationDto = {
  id: string;
  subject: NexusSubject;
  status: NexusStatus;
  createdAt: string;
  updatedAt: string;
  events: NexusEvent[];
  brief?: NexusDecisionBrief;
  decision?: NexusDecision;
  usage: { inputTokens: number; outputTokens: number };
  errorCode?: string;
};
```

> `costLkr` is non-null only when an authorized recorded cost fact exists; otherwise `null` plus an assumption line.

---

## B6. Commands (PowerShell, confirm in `package.json` before use)

```powershell
npm run test -w @infraos/api -- tests/<file>.test.ts
npm run test -w @infraos/web -- src/<path>/<file>.test.tsx
npm run type-check:api ; npm run type-check:web
npm run lint:api ; npm run lint:web
cd apps/ai-service ; .venv\Scripts\python -m pytest tests/<file>.py ; cd ../..
git diff --check
```

One heavy command at a time. Full regression only in Phase 12.

---

## B7. Standard Phase Report Format

At the end of every phase, report:

**Task** | **Status** `PASS` / `PARTIAL` / `BLOCKED` | **Implemented** | **Files changed** | **Checks** (exact commands, exit codes, counts) | **Deferred checks** | **Preview** (URL only if running) | **Issues** (genuine only) | **Approvals needed** | **Git** (no writes unless authorized) | **Next** (name the next phase; do not start it).

Then append the same summary to `docs/nexus/PROGRESS.md`.
