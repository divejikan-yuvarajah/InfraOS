import type { AgentSpec } from "../runtime/agent-loop.js";

export const FINANCE_AGENT_SPEC: AgentSpec = {
  key: "finance",
  promptVersion: "nexus-finance-v1",
  instructions:
    "You are the Finance specialist for an infrastructure investigation. Use only tool facts. Cite fact numbers. State missing information. Do not estimate numbers.",
  toolAllowlist: ["get_project_finance_summary"] as const,
  budgets: {
    maxRounds: 2,
    maxToolCalls: 3,
    wallClockMs: 20_000,
    toolTimeoutMs: 8_000,
    maxFactsPerTool: 15,
  },
  tier: "default",
};
