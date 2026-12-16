import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CopilotToolResult } from "@infraos/shared-types";
import type { AgentLoopInput, AgentSpec } from "../src/modules/ai/nexus/runtime/agent-loop.js";

const fakeAi = {
  isCold: false,
  health: vi.fn(async () => true),
  wake: vi.fn(async () => undefined),
  copilotStep: vi.fn(),
};
vi.mock("../src/modules/ai/ai-client.js", () => ({ aiClient: () => fakeAi }));

const { COPILOT_TOOLS } = await import("../src/modules/ai/copilot/tool-registry.js");
const { runAgentLoop } = await import("../src/modules/ai/nexus/runtime/agent-loop.js");

const BASE_SPEC: AgentSpec = {
  key: "spatial",
  promptVersion: "nexus-test-v1",
  instructions: "Test specialist instructions (unused until Phase 3).",
  budgets: {
    maxRounds: 3,
    maxToolCalls: 4,
    wallClockMs: 10_000,
    toolTimeoutMs: 5_000,
    maxFactsPerTool: 15,
  },
};

const baseInput = (overrides: Partial<AgentLoopInput> = {}): AgentLoopInput => ({
  turnId: "turn-1",
  message: "Summarize active projects",
  language: "en",
  actor: {
    userId: "user-1",
    agencyId: "507f1f77bcf86cd799439011",
    roleKey: "PROJECT_MANAGER",
    permissions: ["project.read", "inspection.read", "document.read"],
  },
  requestId: "req-1",
  isCancelled: async () => false,
  ...overrides,
});

const finalResp = (answer = "No findings.", claims: Array<{ text: string; sourceRefs?: number[] }> = []) => ({
  output: { type: "final" as const, answer, claims, missingInfo: [] },
  usage: { inputTokens: 12, outputTokens: 8 },
  model: "fake-model",
});

describe("NEXUS shared agent runtime (runAgentLoop)", () => {
  beforeEach(() => {
    fakeAi.isCold = false;
    fakeAi.health.mockReset().mockResolvedValue(true);
    fakeAi.wake.mockReset().mockResolvedValue(undefined);
    fakeAi.copilotStep.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("narrows the tool catalog to spec.toolAllowlist", async () => {
    fakeAi.copilotStep.mockResolvedValueOnce(finalResp());

    await runAgentLoop(
      { ...BASE_SPEC, toolAllowlist: ["list_projects", "get_project_summary"] },
      baseInput(),
    );

    expect(fakeAi.copilotStep).toHaveBeenCalledTimes(1);
    const sentCatalog = fakeAi.copilotStep.mock.calls[0]![0].toolCatalog as Array<{ name: string }>;
    expect(sentCatalog.map((t) => t.name).sort()).toEqual(["get_project_summary", "list_projects"]);
  });

  it("never exposes a tool the actor lacks even if it is in spec.toolAllowlist, and denies direct calls", async () => {
    // Actor has project.read only — lacks contractor.read (required by get_contractor_performance)
    fakeAi.copilotStep
      .mockResolvedValueOnce({
        output: {
          type: "tool_calls",
          calls: [{ id: "c1", tool: "get_contractor_performance", args: {} }],
        },
        usage: { inputTokens: 10, outputTokens: 5 },
        model: "fake-model",
      })
      .mockResolvedValueOnce(finalResp());

    const res = await runAgentLoop(
      { ...BASE_SPEC, toolAllowlist: ["list_projects", "get_contractor_performance"] },
      baseInput({
        actor: {
          userId: "user-2",
          agencyId: "507f1f77bcf86cd799439011",
          roleKey: "AGENCY_OFFICER",
          permissions: ["project.read"],
        },
      }),
    );

    const sentCatalog = fakeAi.copilotStep.mock.calls[0]![0].toolCatalog as Array<{ name: string }>;
    expect(sentCatalog.map((t) => t.name)).toEqual(["list_projects"]);
    expect(res.steps.some((s) => s.tool === "get_contractor_performance" && s.status === "DENIED")).toBe(true);
  });

  it("enforces maxToolCalls and maxRounds budgets", async () => {
    const spy = vi.spyOn(COPILOT_TOOLS.list_projects!, "run").mockResolvedValue({
      status: "OK",
      facts: [{ id: "T.1", label: "project", value: "INF-ROAD-001 Active", ref: { type: "Project", id: "507f1f77bcf86cd799439021", label: "INF-ROAD-001" }, basis: "RECORDED" }],
    } satisfies CopilotToolResult);

    // Round 1 returns 3 tool calls, but maxToolCalls = 2 -> only 2 execute; Round 2 also returns tool_calls -> 0 execute
    fakeAi.copilotStep
      .mockResolvedValueOnce({
        output: {
          type: "tool_calls",
          calls: [
            { id: "c1", tool: "list_projects", args: {} },
            { id: "c2", tool: "list_projects", args: {} },
            { id: "c3", tool: "list_projects", args: {} },
          ],
        },
        usage: { inputTokens: 10, outputTokens: 5 },
        model: "fake-model",
      })
      .mockResolvedValueOnce({
        output: {
          type: "tool_calls",
          calls: [{ id: "c4", tool: "list_projects", args: {} }],
        },
        usage: { inputTokens: 10, outputTokens: 5 },
        model: "fake-model",
      })
      // Final synthesis call after maxRounds = 2
      .mockResolvedValueOnce(
        finalResp("Project INF-ROAD-001 is Active.", [
          { text: "Project INF-ROAD-001 is Active.", sourceRefs: [1] },
        ]),
      );

    const res = await runAgentLoop(
      {
        ...BASE_SPEC,
        toolAllowlist: ["list_projects"],
        budgets: { maxRounds: 2, maxToolCalls: 2, wallClockMs: 10_000, toolTimeoutMs: 5_000, maxFactsPerTool: 15 },
      },
      baseInput(),
    );

    expect(spy).toHaveBeenCalledTimes(2);
    // 2 rounds + 1 final synthesis call = 3 calls to copilotStep
    expect(fakeAi.copilotStep).toHaveBeenCalledTimes(3);
    expect(res.status).toBe("ANSWERED");
  });

  it("stops the loop with PARTIAL when the wall-clock budget is exhausted", async () => {
    vi.spyOn(COPILOT_TOOLS.list_projects!, "run").mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 40));
      return {
        status: "OK",
        facts: [{ id: "T.1", label: "project", value: "INF-ROAD-001 Active", basis: "RECORDED" }],
      };
    });

    fakeAi.copilotStep.mockResolvedValueOnce({
      output: {
        type: "tool_calls",
        calls: [{ id: "c1", tool: "list_projects", args: {} }],
      },
      usage: { inputTokens: 10, outputTokens: 5 },
      model: "fake-model",
    });

    const res = await runAgentLoop(
      {
        ...BASE_SPEC,
        toolAllowlist: ["list_projects"],
        budgets: { maxRounds: 3, maxToolCalls: 4, wallClockMs: 20, toolTimeoutMs: 5_000, maxFactsPerTool: 15 },
      },
      baseInput(),
    );

    expect(res.status).toBe("PARTIAL");
    expect(res.executedFacts).toHaveLength(1);
    expect(fakeAi.copilotStep).toHaveBeenCalledTimes(1);
  });

  it("returns CANCELLED immediately when isCancelled resolves true", async () => {
    const res = await runAgentLoop(
      BASE_SPEC,
      baseInput({ isCancelled: async () => true }),
    );

    expect(res.status).toBe("CANCELLED");
    expect(fakeAi.copilotStep).not.toHaveBeenCalled();
  });

  it("applies factOffset to executedFacts and LLM toolResults sourceRef numbering", async () => {
    const recId = "507f1f77bcf86cd799439022";
    vi.spyOn(COPILOT_TOOLS.list_projects!, "run").mockResolvedValue({
      status: "OK",
      primaryRecordId: recId,
      facts: [
        { id: "T.1", label: "project_a", value: "INF-ROAD-001 Active", ref: { type: "Project", id: recId, label: "INF-ROAD-001" }, asOf: "2026-12-01T00:00:00Z", basis: "RECORDED" },
        { id: "T.2", label: "project_b", value: "INF-BRIDGE-001 Delayed", ref: { type: "Project", id: recId, label: "INF-BRIDGE-001" }, basis: "RECORDED" },
      ],
    });

    fakeAi.copilotStep
      .mockResolvedValueOnce({
        output: {
          type: "tool_calls",
          calls: [{ id: "c1", tool: "list_projects", args: {} }],
        },
        usage: { inputTokens: 10, outputTokens: 5 },
        model: "fake-model",
      })
      .mockResolvedValueOnce(
        finalResp("INF-ROAD-001 is Active.", [
          { text: "INF-ROAD-001 is Active.", sourceRefs: [11] },
        ]),
      );

    const res = await runAgentLoop(
      { ...BASE_SPEC, toolAllowlist: ["list_projects"] },
      baseInput({ factOffset: 10 }),
    );

    expect(res.executedFacts.map((f) => f.n)).toEqual([11, 12]);
    expect(res.executedFacts[0]).toMatchObject({
      n: 11,
      tool: "list_projects",
      recordId: recId,
      link: `/projects/${recId}/overview`,
      asOf: "2026-12-01T00:00:00Z",
    });
    const round2ToolResults = fakeAi.copilotStep.mock.calls[1]![0].toolResults as Array<{
      facts: Array<{ sourceRef?: number }>;
    }>;
    expect(round2ToolResults[0]!.facts.map((f) => f.sourceRef)).toEqual([11, 12]);
    expect(res.status).toBe("ANSWERED");
  });

  it("enforces shared provenancePool and rejects unseen IDs", async () => {
    const allowedId = "507f1f77bcf86cd799439031";
    const unseenId = "507f1f77bcf86cd799439099";
    const sharedPool = new Set<string>([allowedId]);

    const spy = vi.spyOn(COPILOT_TOOLS.get_project_summary!, "run").mockResolvedValue({
      status: "OK",
      primaryRecordId: allowedId,
      facts: [{ id: "T.1", label: "summary", value: "Project active", ref: { type: "Project", id: allowedId, label: "Allowed" }, basis: "RECORDED" }],
    });

    fakeAi.copilotStep
      .mockResolvedValueOnce({
        output: {
          type: "tool_calls",
          calls: [
            { id: "c1", tool: "get_project_summary", args: { projectId: unseenId } },
            { id: "c2", tool: "get_project_summary", args: { projectId: allowedId } },
          ],
        },
        usage: { inputTokens: 10, outputTokens: 5 },
        model: "fake-model",
      })
      .mockResolvedValueOnce(
        finalResp("Allowed project is active.", [
          { text: "Allowed project is active.", sourceRefs: [1] },
        ]),
      );

    const res = await runAgentLoop(
      { ...BASE_SPEC, toolAllowlist: ["get_project_summary"] },
      baseInput({ provenancePool: sharedPool }),
    );

    expect(spy).toHaveBeenCalledTimes(1);
    expect(res.steps.some((s) => s.labelKey === "copilot.step.unprovenanced_id" && s.status === "DENIED")).toBe(true);
    expect(res.status).toBe("ANSWERED");
  });
});
