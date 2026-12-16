import type { CopilotPageType, CopilotStepDto } from "@infraos/shared-types";
import type { AuthenticatedActor } from "./copilot.types.js";
import { runAgentLoop, type AgentSpec } from "../nexus/runtime/agent-loop.js";

const COPILOT_SPEC: AgentSpec = {
  key: "copilot",
  promptVersion: "copilot-v1",
  budgets: {
    maxRounds: 4,
    maxToolCalls: 8,
    wallClockMs: 45_000,
    toolTimeoutMs: 8_000,
    maxFactsPerTool: 15,
  },
};

export type RunPlannerParams = {
  turnId: string;
  message: string;
  pageContext?: {
    type: CopilotPageType;
    recordId?: string;
    route: string;
  };
  language: "en" | "si" | "ta";
  actor: AuthenticatedActor;
  requestId: string;
  model?: string;
  isCancelled: () => Promise<boolean>;
  onStep?: (step: CopilotStepDto) => Promise<void>;
};

export type PlannerResult = {
  status: "ANSWERED" | "PARTIAL" | "INSUFFICIENT_EVIDENCE" | "FAILED" | "CANCELLED";
  answer?: {
    text: string;
    claims: Array<{ text: string; sourceRefs: number[]; supported: boolean }>;
  };
  sources: Array<{
    n: number;
    type: string;
    recordId?: string;
    label: string;
    link: string;
    asOf?: string;
    tool: string;
  }>;
  evidence?: {
    level: "VERIFIED" | "PARTIAL" | "NONE";
    unverifiedFigures: string[];
    droppedClaims: number;
  };
  steps: CopilotStepDto[];
  toolsUsed: string[];
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
  model?: string;
  errorCode?: string;
};

export async function runCopilotPlanner(params: RunPlannerParams): Promise<PlannerResult> {
  const { executedFacts: _executedFacts, ...result } = await runAgentLoop(COPILOT_SPEC, params);
  return result;
}
