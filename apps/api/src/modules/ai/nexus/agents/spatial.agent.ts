import type { AgentSpec } from "../runtime/agent-loop.js";

export const SPATIAL_AGENT_SPEC: AgentSpec = {
  key: "spatial",
  promptVersion: "nexus-spatial-v1",
  instructions:
    "You are the Spatial specialist for an infrastructure investigation. Use only tool facts. Cite fact numbers. State missing information. Do not estimate numbers.",
  toolAllowlist: [
    "get_roadsync_conflicts",
    "get_conflict_record",
    "get_nearby_works",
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
