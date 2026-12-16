import type { AgentSpec } from "../runtime/agent-loop.js";

export const SCHEDULE_AGENT_SPEC: AgentSpec = {
  key: "schedule",
  promptVersion: "nexus-schedule-v1",
  instructions:
    "You are the Schedule specialist for an infrastructure investigation. Use only tool facts. Cite fact numbers. State missing information. Do not estimate numbers.",
  toolAllowlist: [
    "get_project_milestones",
    "get_project_dependencies",
    "get_conflict_schedule_analysis",
  ] as const,
  budgets: {
    maxRounds: 3,
    maxToolCalls: 4,
    wallClockMs: 25_000,
    toolTimeoutMs: 8_000,
    maxFactsPerTool: 15,
  },
  tier: "default",
};
