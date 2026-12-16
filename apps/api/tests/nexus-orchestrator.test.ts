import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CopilotToolResult, NexusEvent } from "@infraos/shared-types";

const fakeAi = {
  isCold: false,
  health: vi.fn(async () => true),
  wake: vi.fn(async () => undefined),
  copilotStep: vi.fn(),
  nexusPlan: vi.fn(),
  nexusSynthesize: vi.fn(),
  ragDecompose: vi.fn(),
  search: vi.fn(),
  ragGrade: vi.fn(),
  answer: vi.fn(),
};
vi.mock("../src/modules/ai/ai-client.js", () => ({ aiClient: () => fakeAi }));

const fakeEvidence = vi.fn();
vi.mock("../src/modules/ai/nexus/agents/evidence.agent.js", async () => {
  const actual = await vi.importActual<typeof import("../src/modules/ai/nexus/agents/evidence.agent.js")>(
    "../src/modules/ai/nexus/agents/evidence.agent.js",
  );
  return {
    ...actual,
    runEvidenceAgent: (...args: unknown[]) => fakeEvidence(...args),
  };
});

vi.mock("../src/modules/ai/nexus/scenarios.js", () => ({
  buildAlternatives: vi.fn(async () => ({
    alternatives: [],
    engineFacts: [],
    engineSources: [],
    validPlanKeys: new Set<string>(),
    advisorRecNo: null,
  })),
}));

const { COPILOT_TOOLS } = await import("../src/modules/ai/copilot/tool-registry.js");
const { NEXUS_TOOLS } = await import("../src/modules/ai/nexus/tools/nexus-tools.js");
const { runInvestigation } = await import("../src/modules/ai/nexus/orchestrator.js");
const { validateBriefOutput } = await import("../src/modules/ai/nexus/validator.js");

const CONFLICT_ID = "507f1f77bcf86cd799439011";
const FORGED_ID = "507f1f77bcf86cd799439099";

const FULL_OFFICER = {
  userId: "user-1",
  agencyId: "507f1f77bcf86cd799439001",
  roleKey: "AGENCY_OFFICER",
  permissions: [
    "roadsync.conflict.read",
    "map.view.internal",
    "project.read",
    "project.timeline.read",
    "inspection.read",
    "contractor.read",
    "document.ask",
  ],
};

describe("NEXUS Phase 5 multi-agent orchestrator & validator", () => {
  beforeEach(() => {
    fakeAi.copilotStep.mockReset();
    fakeAi.nexusPlan.mockReset();
    fakeAi.nexusSynthesize.mockReset();
    fakeEvidence.mockReset();
    fakeEvidence.mockResolvedValue({
      status: "INSUFFICIENT_EVIDENCE",
      executedFacts: [],
      usage: { inputTokens: 0, outputTokens: 0 },
      promptVersion: "nexus-evidence-v1",
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("routes conflict subjects deterministically, produces COMPLETED brief, and emits monotonically sequenced events without free-text reasoning", async () => {
    vi.spyOn(NEXUS_TOOLS.get_conflict_record!, "run").mockResolvedValue({
      status: "OK",
      primaryRecordId: CONFLICT_ID,
      facts: [
        {
          id: "T.f1",
          label: "conflict_header",
          value: "RSC-2026-900001 | status=open | score=75",
          ref: { type: "RoadsyncConflict", id: CONFLICT_ID, label: "RSC-2026-900001" },
          basis: "RECORDED",
        },
      ],
    } satisfies CopilotToolResult);

    vi.spyOn(NEXUS_TOOLS.get_conflict_schedule_analysis!, "run").mockResolvedValue({
      status: "OK",
      primaryRecordId: CONFLICT_ID,
      facts: [
        {
          id: "T.f1",
          label: "temporal_relation",
          value: "relation=partial_overlap | overlapDays=7 days",
          ref: { type: "RoadsyncConflict", id: CONFLICT_ID, label: "RSC-2026-900001" },
          basis: "RECORDED",
        },
      ],
    } satisfies CopilotToolResult);

    // Spatial + Schedule specialists each call 1 tool then finalize
    fakeAi.copilotStep.mockImplementation(async (req: { promptVersion?: string; toolResults: unknown[] }) => {
      if (req.promptVersion === "nexus-spatial-v1") {
        if (req.toolResults.length === 0) {
          return {
            output: { type: "tool_calls", calls: [{ id: "c1", tool: "get_conflict_record", args: { conflictId: CONFLICT_ID } }], answer: null, claims: [], missingInfo: [] },
            usage: { inputTokens: 20, outputTokens: 10 },
            model: "fake-chat",
            promptVersion: "nexus-spatial-v1",
            structuredMode: "json_schema",
          };
        }
        return {
          output: { type: "final", calls: [], answer: "Conflict RSC-2026-900001 has score 75.", claims: [{ text: "Conflict RSC-2026-900001 has score 75.", sourceRefs: [101] }], missingInfo: [] },
          usage: { inputTokens: 20, outputTokens: 10 },
          model: "fake-chat",
          promptVersion: "nexus-spatial-v1",
          structuredMode: "json_schema",
        };
      }
      if (req.promptVersion === "nexus-schedule-v1") {
        if (req.toolResults.length === 0) {
          return {
            output: { type: "tool_calls", calls: [{ id: "c2", tool: "get_conflict_schedule_analysis", args: { conflictId: CONFLICT_ID } }], answer: null, claims: [], missingInfo: [] },
            usage: { inputTokens: 20, outputTokens: 10 },
            model: "fake-chat",
            promptVersion: "nexus-schedule-v1",
            structuredMode: "json_schema",
          };
        }
        return {
          output: { type: "final", calls: [], answer: "Works overlap for 7 days.", claims: [{ text: "Works overlap for 7 days.", sourceRefs: [201] }], missingInfo: [] },
          usage: { inputTokens: 20, outputTokens: 10 },
          model: "fake-chat",
          promptVersion: "nexus-schedule-v1",
          structuredMode: "json_schema",
        };
      }
      return {
        output: { type: "final", calls: [], answer: "", claims: [], missingInfo: [] },
        usage: { inputTokens: 5, outputTokens: 5 },
        model: "fake-chat",
        promptVersion: req.promptVersion ?? "copilot.v1",
        structuredMode: "json_schema",
      };
    });

    fakeAi.nexusSynthesize.mockResolvedValueOnce({
      output: {
        summary: "Conflict RSC-2026-900001 has score 75 and overlaps for 7 days.",
        findings: [
          { agent: "spatial", text: "Conflict RSC-2026-900001 has score 75.", sourceRefs: [101], severity: "high" },
          { agent: "schedule", text: "Works overlap for 7 days.", sourceRefs: [201], severity: "medium" },
        ],
        recommendation: null,
        sections: null,
        missingInfo: [],
      },
      usage: { inputTokens: 80, outputTokens: 40 },
      model: "fake-strong",
      promptVersion: "nexus-synthesize.v1",
      structuredMode: "json_schema",
    });

    const emitted: NexusEvent[] = [];
    const res = await runInvestigation({
      subject: { kind: "conflict", conflictId: CONFLICT_ID },
      actor: {
        ...FULL_OFFICER,
        permissions: ["roadsync.conflict.read", "map.view.internal"], // spatial + schedule only
      },
      language: "en",
      requestId: "req-orch-1",
      isCancelled: async () => false,
      emit: (e) => { emitted.push(e); },
    });

    expect(res.status).toBe("COMPLETED");
    expect(res.brief.humanDecisionRequired).toBe(true);
    expect(res.brief.findings).toHaveLength(2);
    expect(res.brief.evidence.level).toBe("VERIFIED");

    // Monotonic sequence numbers 1..N, no free-text reasoning
    expect(emitted.map((e) => e.seq)).toEqual(emitted.map((_, i) => i + 1));
    const serialized = JSON.stringify(emitted);
    expect(serialized).not.toContain("thinking");
    expect(serialized).not.toContain("chain of thought");
  });

  it("uses nexusPlan for free questions and drops any non-permitted agent returned by Supervisor", async () => {
    fakeAi.nexusPlan.mockResolvedValueOnce({
      output: {
        agents: [
          { key: "spatial", subTask: "Check conflicts." },
          { key: "evidence", subTask: "Read private docs (should be dropped — actor lacks document.ask)." },
        ],
        rationale: "Spatial check.",
      },
      usage: { inputTokens: 30, outputTokens: 15 },
      model: "fake-chat",
      promptVersion: "nexus-plan.v1",
      structuredMode: "json_schema",
    });

    fakeAi.copilotStep.mockResolvedValue({
      output: { type: "final", calls: [], answer: "", claims: [], missingInfo: [] },
      usage: { inputTokens: 10, outputTokens: 5 },
      model: "fake-chat",
      promptVersion: "nexus-spatial-v1",
      structuredMode: "json_schema",
    });

    const res = await runInvestigation({
      subject: { kind: "question", text: "Any open road conflicts?" },
      actor: {
        userId: "u2",
        agencyId: "507f1f77bcf86cd799439001",
        roleKey: "AGENCY_OFFICER",
        permissions: ["roadsync.conflict.read"], // NO document.ask!
      },
      language: "en",
      requestId: "req-orch-2",
      isCancelled: async () => false,
    });

    expect(fakeAi.nexusPlan).toHaveBeenCalledTimes(1);
    expect(fakeEvidence).not.toHaveBeenCalled();
    expect(res.events.some((e) => e.agent === "evidence")).toBe(false);
    expect(res.events.some((e) => e.agent === "spatial" && e.kind === "AGENT_START")).toBe(true);
  });

  it("returns PARTIAL when one specialist throws while preserving sibling specialist findings", async () => {
    vi.spyOn(NEXUS_TOOLS.get_conflict_record!, "run").mockResolvedValue({
      status: "OK",
      primaryRecordId: CONFLICT_ID,
      facts: [{ id: "T.f1", label: "conflict", value: "RSC-2026-900001 open score 75", ref: { type: "RoadsyncConflict", id: CONFLICT_ID, label: "RSC-2026-900001" }, basis: "RECORDED" }],
    });

    fakeEvidence.mockRejectedValueOnce(new Error("QDRANT_DOWN"));

    fakeAi.copilotStep.mockImplementation(async (req: { promptVersion?: string; toolResults: unknown[] }) => {
      if (req.promptVersion === "nexus-spatial-v1" && req.toolResults.length === 0) {
        return {
          output: { type: "tool_calls", calls: [{ id: "c1", tool: "get_conflict_record", args: { conflictId: CONFLICT_ID } }], answer: null, claims: [], missingInfo: [] },
          usage: { inputTokens: 10, outputTokens: 5 },
          model: "fake-chat",
          promptVersion: "nexus-spatial-v1",
          structuredMode: "json_schema",
        };
      }
      return {
        output: { type: "final", calls: [], answer: "RSC-2026-900001 is open with score 75.", claims: [{ text: "RSC-2026-900001 is open with score 75.", sourceRefs: [101] }], missingInfo: [] },
        usage: { inputTokens: 10, outputTokens: 5 },
        model: "fake-chat",
        promptVersion: req.promptVersion ?? "nexus-spatial-v1",
        structuredMode: "json_schema",
      };
    });

    fakeAi.nexusSynthesize.mockResolvedValueOnce({
      output: {
        summary: "RSC-2026-900001 is open with score 75.",
        findings: [{ agent: "spatial", text: "RSC-2026-900001 is open with score 75.", sourceRefs: [101], severity: "high" }],
        recommendation: null,
        sections: null,
        missingInfo: ["Document evidence unavailable."],
      },
      usage: { inputTokens: 40, outputTokens: 20 },
      model: "fake-strong",
      promptVersion: "nexus-synthesize.v1",
      structuredMode: "json_schema",
    });

    const res = await runInvestigation({
      subject: { kind: "conflict", conflictId: CONFLICT_ID },
      actor: { ...FULL_OFFICER, permissions: ["roadsync.conflict.read", "document.ask"] },
      language: "en",
      requestId: "req-orch-3",
      isCancelled: async () => false,
    });

    expect(res.status).toBe("PARTIAL");
    expect(res.brief.findings).toHaveLength(1);
    expect(res.brief.findings[0]!.text).toContain("75");
    expect(res.events.some((e) => e.agent === "evidence" && e.kind === "ERROR")).toBe(true);
  });

  it("drops invented figures like 'LKR 4.2M' into unverifiedFigures, drops DENIED sourceRefs, and rejects forged recordIds", () => {
    const facts = new Map([
      [101, { n: 101, text: "conflict_header RSC-2026-900001 status=open score=75", deniedOrError: false }],
      [201, { n: 201, text: "denied You do not have permission", deniedOrError: true }],
    ]);
    const pool = new Set<string>([CONFLICT_ID]);

    const val = validateBriefOutput({
      findings: [
        { agent: "spatial", text: "Conflict RSC-2026-900001 has score 75.", sourceRefs: [101], severity: "high" },
        { agent: "finance", text: "Estimated delay penalty is LKR 4.2M.", sourceRefs: [101], severity: "high" },
        { agent: "finance", text: "Budget is overdrawn.", sourceRefs: [201], severity: "medium" },
        { agent: "risk", text: `Related record ${FORGED_ID} is delayed.`, sourceRefs: [101], severity: "low" },
      ],
      recommendation: null,
      alternatives: [],
      facts,
      provenancePool: pool,
    });

    expect(val.findings).toHaveLength(1);
    expect(val.findings[0]!.text).toBe("Conflict RSC-2026-900001 has score 75.");
    expect(val.droppedClaims).toBe(3);
    expect(val.unverifiedFigures.some((f) => f.includes("4.2"))).toBe(true);
    expect(val.level).toBe("PARTIAL");
  });

  it("honours cancellation (CANCELLED) and global wall-clock budget (PARTIAL)", async () => {
    const cancelled = await runInvestigation({
      subject: { kind: "conflict", conflictId: CONFLICT_ID },
      actor: FULL_OFFICER,
      language: "en",
      requestId: "req-orch-cancel",
      isCancelled: async () => true,
    });
    expect(cancelled.status).toBe("CANCELLED");

    vi.spyOn(COPILOT_TOOLS.get_project_finance_summary!, "run").mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 140));
      return { status: "OK", facts: [{ id: "T.f1", label: "budget", value: "LKR 500,000", basis: "RECORDED" }] };
    });

    fakeAi.copilotStep.mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 120));
      return {
        output: { type: "tool_calls", calls: [{ id: "c1", tool: "get_project_finance_summary", args: { projectId: CONFLICT_ID } }], answer: null, claims: [], missingInfo: [] },
        usage: { inputTokens: 10, outputTokens: 5 },
        model: "fake-chat",
        promptVersion: "nexus-finance-v1",
        structuredMode: "json_schema",
      };
    });

    const timedOut = await runInvestigation({
      subject: { kind: "project", projectId: CONFLICT_ID },
      actor: { userId: "u3", agencyId: "507f1f77bcf86cd799439001", roleKey: "PROJECT_MANAGER", permissions: ["project.read"] },
      language: "en",
      requestId: "req-orch-timeout",
      isCancelled: async () => false,
      wallClockMs: 100,
    });
    expect(timedOut.status).toBe("PARTIAL");
  });
});
