import { z } from "zod";
import { logger } from "../../../../shared/logger.js";
import { aiClient } from "../../ai-client.js";
import type {
  CopilotFact,
  CopilotPageType,
  CopilotStepDto,
  CopilotToolResult,
} from "@infraos/shared-types";
import type { AuthenticatedActor } from "../../copilot/copilot.types.js";
import { COPILOT_TOOLS } from "../../copilot/tool-registry.js";
import { getAgentTool } from "../tools/nexus-tools.js";
import { addToProvenancePool, validateArgsProvenance } from "../../copilot/id-provenance.js";
import {
  verifyCopilotAnswer,
  type ExecutedFactRef,
  type GroundedCopilotAnswer,
} from "../../copilot/copilot-grounding.js";

export type AgentSpec = {
  key: string;
  promptVersion: string;
  instructions?: string;
  toolAllowlist?: readonly string[];
  budgets: {
    maxRounds: number;
    maxToolCalls: number;
    wallClockMs: number;
    toolTimeoutMs: number;
    maxFactsPerTool: number;
  };
  tier?: "default" | "strong";
};

export type AgentLoopInput = {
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
  provenancePool?: Set<string>;
  factOffset?: number;
};

export type AgentExecutedFact = ExecutedFactRef & {
  recordId?: string;
  asOf?: string;
};

export type AgentLoopResult = {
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
  executedFacts: AgentExecutedFact[];
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
  model?: string;
  errorCode?: string;
};

export async function runAgentLoop(spec: AgentSpec, input: AgentLoopInput): Promise<AgentLoopResult> {
  const { maxRounds, maxToolCalls, wallClockMs, toolTimeoutMs, maxFactsPerTool } = spec.budgets;
  let startTime = Date.now();
  const steps: CopilotStepDto[] = [];
  const toolsUsedSet = new Set<string>();
  const executedFacts: AgentExecutedFact[] = [];
  let factCounter = (input.factOffset ?? 0) + 1;
  let totalToolCalls = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let usedModel = "default";
  let wallClockExceeded = false;

  // Initialize (or reuse shared) provenance pool
  const provenancePool = input.provenancePool ?? new Set<string>();
  addToProvenancePool(provenancePool, {
    message: input.message,
    pageContextRecordId: input.pageContext?.recordId,
  });

  // Build tool catalog specs for FastAPI:
  // - When spec.toolAllowlist is omitted (Copilot), enumerate COPILOT_TOOLS only.
  // - When spec.toolAllowlist is provided (NEXUS specialists), resolve via getAgentTool (COPILOT_TOOLS ∪ NEXUS_TOOLS).
  const allowlistSet = spec.toolAllowlist ? new Set(spec.toolAllowlist) : null;
  const candidateTools = allowlistSet
    ? Array.from(allowlistSet)
        .map((name) => getAgentTool(name))
        .filter((t): t is NonNullable<typeof t> => Boolean(t))
    : Object.values(COPILOT_TOOLS);
  const allowedTools = candidateTools.filter((tool) =>
    tool.requires.every(
      (perm) => input.actor.permissions?.includes(perm) || input.actor.roleKey === "SUPER_ADMIN",
    ),
  );

  const toolCatalog = allowedTools.map((t) => {
    let argsSchema: Record<string, unknown> = {};
    try {
      const jsonSchema = z.toJSONSchema(t.argsSchema) as Record<string, unknown>;
      delete jsonSchema.$schema;
      argsSchema = jsonSchema;
    } catch {
      argsSchema = {};
    }
    return {
      name: t.name,
      description: t.description,
      argsSchema,
    };
  });

  const toolResultsForLlm: Array<{
    callId: string;
    tool: string;
    facts: Array<CopilotFact & { sourceRef?: number }>;
    status: "OK" | "DENIED" | "NOT_FOUND" | "UNAVAILABLE" | "ERROR";
  }> = [];

  let finalRawAnswer: string | null = null;
  let finalRawClaims: Array<{ text: string; sourceRefs?: number[] }> = [];
  let finalRawMissingInfo: string[] = [];
  let emptyCallsRecovered = false;

  // Cold-start tolerance (Render free tier sleeps; first call can take 30-60 s): if the service does not answer a
  // liveness probe quickly, tell the user it is warming up, wait for it, and only then start the wall-clock budget.
  const warmUp = async (): Promise<boolean> => {
    const warmStart = Date.now();
    const warmStep: CopilotStepDto = {
      at: new Date().toISOString(),
      kind: "PLAN",
      status: "OK",
      labelKey: "copilot.step.service_warming",
      durationMs: 0,
    };
    steps.push(warmStep);
    await input.onStep?.(warmStep);
    const woke = await aiClient()
      .wake(65_000)
      .then(() => true)
      .catch(() => false);
    warmStep.status = woke ? "OK" : "ERROR";
    warmStep.durationMs = Date.now() - warmStart;
    startTime = Date.now();
    return woke;
  };
  if (aiClient().isCold) {
    const quick = await Promise.race([
      aiClient().health(),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 2_000)),
    ]);
    if (!quick) await warmUp();
  }
  let transportRetried = false;

  for (let round = 1; round <= maxRounds; round++) {
    // 1. Check wall clock timeout and cancel
    if (Date.now() - startTime > wallClockMs) {
      wallClockExceeded = true;
      break;
    }
    if (await input.isCancelled()) {
      return {
        status: "CANCELLED",
        steps,
        sources: [],
        toolsUsed: Array.from(toolsUsedSet),
        executedFacts,
        usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens },
      };
    }

    // 2. Call FastAPI copilot-step
    const planStepStart = Date.now();
    let stepResponse;
    try {
      stepResponse = await aiClient().copilotStep({
        language: input.language,
        conversation: [{ role: "user", content: input.message }],
        pageContext: input.pageContext,
        toolCatalog,
        toolResults: toolResultsForLlm,
        round,
        maxOutputTokens: 2000,
        ...(input.model ? { model: input.model } : {}),
        ...(spec.instructions ? { agentInstructions: spec.instructions } : {}),
        ...(spec.promptVersion ? { promptVersion: spec.promptVersion } : {}),
      });

      totalInputTokens += stepResponse.usage.inputTokens;
      totalOutputTokens += stepResponse.usage.outputTokens;
      usedModel = stepResponse.model;
    } catch (err: unknown) {
      const errObj = err as { code?: string; llm?: string } | null;
      const errCode = errObj?.llm ?? errObj?.code;
      // One safe retry (the step is a read-only, idempotent LLM call) when the service was unreachable or timed out.
      if (!transportRetried && (errCode === "AI_SERVICE_UNAVAILABLE" || errCode === "AI_SERVICE_TIMEOUT")) {
        transportRetried = true;
        const woke = await warmUp();
        if (woke) {
          round -= 1;
          continue;
        }
      }
      const failStep: CopilotStepDto = {
        at: new Date().toISOString(),
        kind: "PLAN",
        status: "ERROR",
        labelKey: "copilot.step.service_unavailable",
        durationMs: Date.now() - planStepStart,
      };
      steps.push(failStep);
      await input.onStep?.(failStep);

      return {
        status: "FAILED",
        errorCode: typeof errCode === "string" ? errCode : "AI_UNAVAILABLE",
        steps,
        sources: [],
        toolsUsed: Array.from(toolsUsedSet),
        executedFacts,
        usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens },
        model: usedModel,
      };
    }

    const output = stepResponse.output;

    // 3. Process LLM step output
    if (output.type === "final") {
      finalRawAnswer = output.answer || null;
      finalRawClaims = output.claims || [];
      finalRawMissingInfo = output.missingInfo || [];

      const planStep: CopilotStepDto = {
        at: new Date().toISOString(),
        kind: "PLAN",
        status: "OK",
        labelKey: "copilot.step.plan_completed",
        durationMs: Date.now() - planStepStart,
      };
      steps.push(planStep);
      await input.onStep?.(planStep);
      break;
    }

    // 4. Handle tool calls
    const calls = (output.calls || []).slice(0, 3); // Max 3 calls per round
    if (calls.length === 0) {
      logger.warn(
        { requestId: input.requestId, agent: spec.key, round, model: usedModel, executedFactsCount: executedFacts.length },
        "copilot planner returned type=tool_calls with empty calls array",
      );
      if (!emptyCallsRecovered && round < maxRounds) {
        emptyCallsRecovered = true;
        toolResultsForLlm.push({
          callId: `recovery_${round}`,
          tool: "planner_hint",
          status: "ERROR",
          facts: [
            {
              id: "T.hint",
              label: "planner_instruction",
              value:
                executedFacts.length > 0
                  ? "You returned empty calls. Synthesize type='final' now citing the integer sourceRef numbers above."
                  : "You returned empty calls. Select 1-3 tools from toolCatalog (e.g. list_projects or list_risky_projects) with valid args matching argsSchema.",
            },
          ],
        });
        continue;
      }
      const emptyStep: CopilotStepDto = {
        at: new Date().toISOString(),
        kind: "PLAN",
        status: "ERROR",
        labelKey: "copilot.step.plan_empty_calls",
        durationMs: Date.now() - planStepStart,
      };
      steps.push(emptyStep);
      await input.onStep?.(emptyStep);
      break;
    }

    const planStep: CopilotStepDto = {
      at: new Date().toISOString(),
      kind: "PLAN",
      status: "OK",
      labelKey: "copilot.step.evaluating_tools",
      durationMs: Date.now() - planStepStart,
    };
    steps.push(planStep);
    await input.onStep?.(planStep);

    for (const call of calls) {
      if (Date.now() - startTime > wallClockMs) {
        wallClockExceeded = true;
        break;
      }
      if (totalToolCalls >= maxToolCalls) break;
      totalToolCalls++;

      const toolStart = Date.now();
      const toolDef = allowlistSet ? getAgentTool(call.tool) : COPILOT_TOOLS[call.tool];

      // Check tool existence
      if (!toolDef) {
        const toolStep: CopilotStepDto = {
          at: new Date().toISOString(),
          kind: "TOOL",
          tool: call.tool,
          status: "ERROR",
          labelKey: `copilot.step.unknown_tool`,
          durationMs: Date.now() - toolStart,
        };
        steps.push(toolStep);
        await input.onStep?.(toolStep);

        toolResultsForLlm.push({
          callId: call.id,
          tool: call.tool,
          status: "ERROR",
          facts: [{ id: "T.unknown", label: "error", value: `Tool ${call.tool} does not exist.` }],
        });
        continue;
      }

      // Check permission and agent allowlist
      const hasPerm =
        toolDef.requires.every(
          (p) => input.actor.permissions?.includes(p) || input.actor.roleKey === "SUPER_ADMIN",
        ) && (!allowlistSet || allowlistSet.has(call.tool));
      if (!hasPerm) {
        const toolStep: CopilotStepDto = {
          at: new Date().toISOString(),
          kind: "TOOL",
          tool: call.tool,
          status: "DENIED",
          labelKey: `copilot.step.permission_denied`,
          durationMs: Date.now() - toolStart,
        };
        steps.push(toolStep);
        await input.onStep?.(toolStep);

        toolResultsForLlm.push({
          callId: call.id,
          tool: call.tool,
          status: "DENIED",
          facts: [{ id: "T.denied", label: "denied", value: "You do not have permission to access this data." }],
        });
        continue;
      }

      // Check strict Zod args validation
      const parsedArgs = toolDef.argsSchema.safeParse(call.args ?? {});
      if (!parsedArgs.success) {
        const toolStep: CopilotStepDto = {
          at: new Date().toISOString(),
          kind: "TOOL",
          tool: call.tool,
          status: "ERROR",
          labelKey: "copilot.step.invalid_tool_args",
          durationMs: Date.now() - toolStart,
        };
        steps.push(toolStep);
        await input.onStep?.(toolStep);

        toolResultsForLlm.push({
          callId: call.id,
          tool: call.tool,
          status: "ERROR",
          facts: [{ id: "T.err", label: "error", value: "Invalid tool arguments" }],
        });
        continue;
      }

      // Check ID provenance
      const validatedArgs = parsedArgs.data as Record<string, unknown>;
      const provenanceCheck = validateArgsProvenance(validatedArgs, provenancePool);
      if (!provenanceCheck.valid) {
        const toolStep: CopilotStepDto = {
          at: new Date().toISOString(),
          kind: "TOOL",
          tool: call.tool,
          status: "DENIED",
          labelKey: `copilot.step.unprovenanced_id`,
          durationMs: Date.now() - toolStart,
        };
        steps.push(toolStep);
        await input.onStep?.(toolStep);

        toolResultsForLlm.push({
          callId: call.id,
          tool: call.tool,
          status: "DENIED",
          facts: [{ id: "T.denied", label: "denied", value: `Querying unprovenanced identifier '${provenanceCheck.unprovenancedId}' is denied.` }],
        });
        continue;
      }

      // Execute tool with timeout
      toolsUsedSet.add(call.tool);
      let toolRes: CopilotToolResult;
      try {
        const timeoutPromise = new Promise<CopilotToolResult>((_, reject) =>
          setTimeout(() => reject(new Error("TOOL_TIMEOUT")), toolTimeoutMs),
        );

        toolRes = await Promise.race([
          toolDef.run(input.actor, validatedArgs, {
            requestId: input.requestId,
            provenancePool,
            permissions: input.actor.permissions || [],
          }),
          timeoutPromise,
        ]);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Tool execution failed";
        toolRes = {
          status: "ERROR",
          facts: [{ id: "T.err", label: "error", value: message }],
        };
      }

      const durationMs = Date.now() - toolStart;
      const stepStatus = toolRes.status === "OK" ? "OK" : toolRes.status === "DENIED" ? "DENIED" : "ERROR";

      const toolStep: CopilotStepDto = {
        at: new Date().toISOString(),
        kind: "TOOL",
        tool: call.tool,
        status: stepStatus,
        labelKey: `copilot.step.${call.tool}`,
        durationMs,
      };
      steps.push(toolStep);
      await input.onStep?.(toolStep);

      // Collect facts and update provenance
      const cappedFacts = (toolRes.facts || []).slice(0, maxFactsPerTool);
      addToProvenancePool(provenancePool, { facts: cappedFacts });

      const argProjectId = typeof validatedArgs.projectId === "string" ? validatedArgs.projectId : undefined;
      const argAssetId = typeof validatedArgs.assetId === "string" ? validatedArgs.assetId : undefined;
      const annotatedFacts: Array<CopilotFact & { sourceRef?: number }> = [];
      for (const fact of cappedFacts) {
        const assignedN = factCounter++;
        const linkTargetId = toolRes.primaryRecordId || fact.ref?.id || argProjectId || argAssetId;
        const link = toolDef.link(linkTargetId);
        executedFacts.push({
          n: assignedN,
          fact,
          tool: call.tool,
          link,
          recordId: fact.ref?.id || toolRes.primaryRecordId,
          asOf: fact.asOf,
        });
        annotatedFacts.push({
          ...fact,
          sourceRef: assignedN,
        });
      }

      toolResultsForLlm.push({
        callId: call.id,
        tool: call.tool,
        status: toolRes.status,
        facts: annotatedFacts,
      });
    }

    if (wallClockExceeded) break;
  }

  // If the loop reached maxRounds while executing tools and never received a `final` synthesis, run one final synthesis call.
  if (!finalRawAnswer && finalRawClaims.length === 0 && executedFacts.length > 0 && Date.now() - startTime <= wallClockMs) {
    const synthStart = Date.now();
    try {
      const synthResp = await aiClient().copilotStep({
        language: input.language,
        conversation: [{ role: "user", content: input.message }],
        pageContext: input.pageContext,
        toolCatalog: [],
        toolResults: toolResultsForLlm,
        round: maxRounds,
        maxOutputTokens: 2000,
        ...(input.model ? { model: input.model } : {}),
        ...(spec.instructions ? { agentInstructions: spec.instructions } : {}),
        ...(spec.promptVersion ? { promptVersion: spec.promptVersion } : {}),
      });
      totalInputTokens += synthResp.usage.inputTokens;
      totalOutputTokens += synthResp.usage.outputTokens;
      usedModel = synthResp.model;
      finalRawAnswer = synthResp.output.answer || null;
      finalRawClaims = synthResp.output.claims || [];
      finalRawMissingInfo = synthResp.output.missingInfo || [];
      const synthStep: CopilotStepDto = {
        at: new Date().toISOString(),
        kind: "PLAN",
        status: "OK",
        labelKey: "copilot.step.plan_completed",
        durationMs: Date.now() - synthStart,
      };
      steps.push(synthStep);
      await input.onStep?.(synthStep);
    } catch (err: unknown) {
      logger.warn(
        { requestId: input.requestId, agent: spec.key, code: (err as { code?: string } | null)?.code },
        "copilot final synthesis round failed",
      );
    }
  } else if (!finalRawAnswer && finalRawClaims.length === 0 && Date.now() - startTime > wallClockMs) {
    wallClockExceeded = true;
  }

  // 5. Verification step
  const verifyStart = Date.now();
  const grounded: GroundedCopilotAnswer = verifyCopilotAnswer({
    rawAnswer: finalRawAnswer,
    rawClaims: finalRawClaims,
    rawMissingInfo: finalRawMissingInfo,
    executedFacts,
  });

  const verifyStep: CopilotStepDto = {
    at: new Date().toISOString(),
    kind: "VERIFY",
    status: "OK",
    labelKey: "copilot.step.grounding_verified",
    durationMs: Date.now() - verifyStart,
  };
  steps.push(verifyStep);
  await input.onStep?.(verifyStep);

  return {
    status: wallClockExceeded ? "PARTIAL" : grounded.status,
    answer: {
      text: grounded.text,
      claims: grounded.claims,
    },
    sources: grounded.sources,
    evidence: grounded.evidence,
    steps,
    toolsUsed: Array.from(toolsUsedSet),
    executedFacts,
    usage: {
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
    },
    model: usedModel,
  };
}
