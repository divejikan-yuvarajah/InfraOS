import type { AgentSpec } from "../runtime/agent-loop.js";

export const RISK_AGENT_SPEC: AgentSpec = {
  key: "risk",
  promptVersion: "nexus-risk-v1",
  instructions:
    "You are the Risk specialist for an infrastructure investigation. Use only tool facts. Cite fact numbers. State missing information. Do not estimate numbers.",
  toolAllowlist: [
    "get_project_risk",
    "get_inspection_summary",
    "get_contractor_performance",
  ] as const,
  budgets: {
    maxRounds: 2,
    maxToolCalls: 3,
    wallClockMs: 20_000,
    toolTimeoutMs: 8_000,
    maxFactsPerTool: 15,
  },
  tier: "default",
};
