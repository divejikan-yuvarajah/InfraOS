import type {
  AiLanguage,
  NexusAgentKey,
  NexusAlternative,
  NexusDecisionBrief,
  NexusEvent,
  NexusEventKind,
  NexusEventStatus,
  NexusRecommendation,
  NexusSource,
  NexusStatus,
  NexusSubject,
} from "@infraos/shared-types";

import { aiClient } from "../ai-client.js";
import type { AuthenticatedActor } from "../copilot/copilot.types.js";
import { addToProvenancePool } from "../copilot/id-provenance.js";
import { EVIDENCE_AGENT_META, runEvidenceAgent } from "./agents/evidence.agent.js";
import { FINANCE_AGENT_SPEC } from "./agents/finance.agent.js";
import { RISK_AGENT_SPEC } from "./agents/risk.agent.js";
import { SCHEDULE_AGENT_SPEC } from "./agents/schedule.agent.js";
import { SPATIAL_AGENT_SPEC } from "./agents/spatial.agent.js";
import { runAgentLoop, type AgentExecutedFact, type AgentSpec } from "./runtime/agent-loop.js";
import { buildAlternatives as buildScenarioAlternatives, type ScenarioFactEntry } from "./scenarios.js";
import { getAgentTool } from "./tools/nexus-tools.js";
import { validateBriefOutput, type CandidateFinding, type ValidatableFact } from "./validator.js";

const GLOBAL_WALL_CLOCK_MS = 90_000;
const FACT_BLOCK_SIZE = 100;

type SpecialistKey = "spatial" | "schedule" | "finance" | "risk" | "evidence";

const LOOP_SPECS: Record<Exclude<SpecialistKey, "evidence">, AgentSpec> = {
  spatial: SPATIAL_AGENT_SPEC,
  schedule: SCHEDULE_AGENT_SPEC,
  finance: FINANCE_AGENT_SPEC,
  risk: RISK_AGENT_SPEC,
};

const ALL_SPECIALISTS: readonly SpecialistKey[] = ["spatial", "schedule", "finance", "risk", "evidence"];

export type RunInvestigationInput = {
  subject: NexusSubject;
  actor: AuthenticatedActor;
  language: AiLanguage;
  requestId: string;
  isCancelled: () => Promise<boolean>;
  emit?: (event: NexusEvent) => Promise<void> | void;
  wallClockMs?: number;
};

export type RunInvestigationResult = {
  status: NexusStatus;
  brief: NexusDecisionBrief;
  events: NexusEvent[];
  usage: { inputTokens: number; outputTokens: number };
  model: string;
  promptVersions: Record<string, string>;
  errorCode?: string;
};

export { buildAlternatives } from "./scenarios.js";

function actorCanRunSpecialist(actor: AuthenticatedActor, key: SpecialistKey): boolean {
  if (actor.roleKey === "SUPER_ADMIN") return true;
  const perms = actor.permissions ?? [];
  if (key === "evidence") {
    return EVIDENCE_AGENT_META.requires.every((p) => perms.includes(p));
  }
  const allowlist = LOOP_SPECS[key].toolAllowlist ?? [];
  return allowlist.some((toolName) => {
    const def = getAgentTool(toolName);
    return Boolean(def && def.requires.every((p) => perms.includes(p)));
  });
}

function subjectSummaryOf(subject: NexusSubject): string {
  if (subject.kind === "conflict") return `RoadSync conflict ${subject.conflictId}`;
  if (subject.kind === "project") return `Infrastructure project ${subject.projectId}`;
  return subject.text.slice(0, 600);
}

function defaultSubTask(subject: NexusSubject, key: SpecialistKey): string {
  const label = subjectSummaryOf(subject);
  switch (key) {
    case "spatial":
      return `Inspect spatial conflicts, corridor overlap, and nearby works for: ${label}`;
    case "schedule":
      return `Inspect schedule dates, milestones, dependencies, and overlap clearance for: ${label}`;
    case "finance":
      return `Inspect authorized recorded budget, expense, and payment summary for: ${label}`;
    case "risk":
      return `Inspect risk indicators, inspections, and contractor status for: ${label}`;
    case "evidence":
      return label;
  }
}

function emptyBrief(
  summary: string,
  level: "VERIFIED" | "PARTIAL" | "NONE" = "NONE",
  droppedClaims = 0,
  unverifiedFigures: string[] = [],
): NexusDecisionBrief {
  return {
    summary,
    findings: [],
    alternatives: [],
    recommendation: null,
    evidence: { level, unverifiedFigures, droppedClaims },
    sources: [],
    humanDecisionRequired: true,
  };
}

/**
 * Pure NEXUS multi-agent orchestrator (no DB persistence, no Express routes):
 * Supervisor -> parallel specialists (Promise.allSettled) -> Scenario stub -> Validator -> Synthesizer -> Validator.
 */
export async function runInvestigation(input: RunInvestigationInput): Promise<RunInvestigationResult> {
  const started = Date.now();
  const globalWallClockMs = Math.max(100, input.wallClockMs ?? GLOBAL_WALL_CLOCK_MS);
  const events: NexusEvent[] = [];
  let seq = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let finalModel = "default";
  const promptVersions: Record<string, string> = {};

  const emitEvent = async (
    agent: NexusAgentKey,
    kind: NexusEventKind,
    status: NexusEventStatus,
    labelKey: string,
    durationMs: number,
    extra?: { tool?: string; params?: Record<string, string | number>; factCount?: number },
  ) => {
    const ev: NexusEvent = {
      seq: ++seq,
      at: new Date().toISOString(),
      agent,
      kind,
      status,
      labelKey,
      durationMs,
      ...(extra?.tool ? { tool: extra.tool } : {}),
      ...(extra?.params ? { params: extra.params } : {}),
      ...(extra?.factCount !== undefined ? { factCount: extra.factCount } : {}),
    };
    events.push(ev);
    await input.emit?.(ev);
  };

  // Seed shared provenance pool from subject
  const provenancePool = new Set<string>();
  if (input.subject.kind === "conflict") {
    addToProvenancePool(provenancePool, { pageContextRecordId: input.subject.conflictId });
  } else if (input.subject.kind === "project") {
    addToProvenancePool(provenancePool, { pageContextRecordId: input.subject.projectId });
  } else {
    addToProvenancePool(provenancePool, {
      message: input.subject.text,
      pageContextRecordId: input.subject.pageContext?.recordId,
    });
  }

  if (await input.isCancelled()) {
    return {
      status: "CANCELLED",
      brief: emptyBrief("Investigation cancelled before start."),
      events,
      usage: { inputTokens: 0, outputTokens: 0 },
      model: finalModel,
      promptVersions,
    };
  }

  // 1. Supervisor routing (strictly clamped to permittedAgents)
  const supStart = Date.now();
  await emitEvent("supervisor", "AGENT_START", "OK", "nexus.supervisor.start", 0);

  const permittedAgents = ALL_SPECIALISTS.filter((k) => actorCanRunSpecialist(input.actor, k));
  const permittedSet = new Set<SpecialistKey>(permittedAgents);
  let planned: Array<{ key: SpecialistKey; subTask: string }> = [];

  if (input.subject.kind === "conflict") {
    const desired: SpecialistKey[] = ["spatial", "schedule", "evidence", "finance", "risk"];
    planned = desired
      .filter((k) => permittedSet.has(k))
      .map((k) => ({ key: k, subTask: defaultSubTask(input.subject, k) }));
  } else if (input.subject.kind === "project") {
    const desired: SpecialistKey[] = ["schedule", "finance", "risk", "evidence"];
    planned = desired
      .filter((k) => permittedSet.has(k))
      .map((k) => ({ key: k, subTask: defaultSubTask(input.subject, k) }));
  } else if (permittedAgents.length > 0) {
    try {
      const planResp = await aiClient().nexusPlan({
        language: input.language,
        question: input.subject.text,
        pageContext: input.subject.pageContext ?? null,
        availableAgents: permittedAgents,
        maxOutputTokens: 1000,
      });
      totalInputTokens += planResp.usage.inputTokens;
      totalOutputTokens += planResp.usage.outputTokens;
      finalModel = planResp.model;
      promptVersions.supervisor = planResp.promptVersion;

      // Never let Supervisor add an agent outside permittedSet
      const seen = new Set<SpecialistKey>();
      for (const a of planResp.output.agents) {
        const key = a.key as SpecialistKey;
        if (permittedSet.has(key) && !seen.has(key)) {
          seen.add(key);
          planned.push({ key, subTask: a.subTask });
        }
      }
      if (planned.length === 0) {
        planned = permittedAgents.map((k) => ({ key: k, subTask: defaultSubTask(input.subject, k) }));
      }
    } catch {
      planned = permittedAgents.map((k) => ({ key: k, subTask: defaultSubTask(input.subject, k) }));
    }
  }

  await emitEvent("supervisor", "AGENT_END", "OK", "nexus.supervisor.end", Date.now() - supStart, {
    params: { plannedAgents: planned.length },
  });

  if (planned.length === 0) {
    return {
      status: "INSUFFICIENT_EVIDENCE",
      brief: emptyBrief("No authorized specialist agents are available for this actor."),
      events,
      usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens },
      model: finalModel,
      promptVersions,
    };
  }

  if (await input.isCancelled()) {
    return {
      status: "CANCELLED",
      brief: emptyBrief("Investigation cancelled."),
      events,
      usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens },
      model: finalModel,
      promptVersions,
    };
  }

  // 2. Run specialists in parallel via Promise.allSettled
  type SpecialistOutcome = {
    key: SpecialistKey;
    status: "ANSWERED" | "PARTIAL" | "INSUFFICIENT_EVIDENCE" | "FAILED" | "CANCELLED";
    degraded: boolean;
    claims: CandidateFinding[];
    executedFacts: Array<AgentExecutedFact & { documentId?: string; chunkId?: string; factType?: "document_chunk" }>;
    deniedOrErrorTools: Set<string>;
    usage: { inputTokens: number; outputTokens: number };
    promptVersion: string;
  };

  let globalWallClockExceeded = false;

  const runOne = async (item: { key: SpecialistKey; subTask: string }, idx: number): Promise<SpecialistOutcome> => {
    const agentStart = Date.now();
    const remainingMs = globalWallClockMs - (Date.now() - started);
    if (remainingMs <= 0) {
      globalWallClockExceeded = true;
      await emitEvent(item.key, "AGENT_END", "SKIPPED", "nexus.agent.wall_clock_skipped", 0);
      return {
        key: item.key,
        status: "PARTIAL",
        degraded: true,
        claims: [],
        executedFacts: [],
        deniedOrErrorTools: new Set(),
        usage: { inputTokens: 0, outputTokens: 0 },
        promptVersion: item.key === "evidence" ? EVIDENCE_AGENT_META.promptVersion : LOOP_SPECS[item.key].promptVersion,
      };
    }

    await emitEvent(item.key, "AGENT_START", "OK", `nexus.agent.${item.key}.start`, 0);
    const factOffset = (idx + 1) * FACT_BLOCK_SIZE;
    const deniedOrErrorTools = new Set<string>();

    if (item.key === "evidence") {
      const subjectScope =
        input.subject.kind === "project"
          ? { projectIds: [input.subject.projectId] }
          : undefined;
      const evRes = await runEvidenceAgent({
        actor: input.actor,
        question: item.subTask,
        subjectScope,
        language: input.language,
        requestId: input.requestId,
        isCancelled: input.isCancelled,
        factOffset,
        wallClockMs: Math.min(EVIDENCE_AGENT_META.budgets.wallClockMs, remainingMs),
        onEvent: async (e) => {
          await emitEvent("evidence", e.kind, e.status, e.labelKey, e.durationMs, {
            tool: e.tool,
            params: e.params,
            factCount: e.factCount,
          });
        },
      });
      const degraded = evRes.status === "FAILED" || evRes.status === "PARTIAL";
      await emitEvent(
        "evidence",
        "AGENT_END",
        evRes.status === "FAILED" ? "ERROR" : "OK",
        "nexus.agent.evidence.end",
        Date.now() - agentStart,
        { factCount: evRes.executedFacts.length },
      );
      return {
        key: "evidence",
        status: evRes.status,
        degraded,
        claims: (evRes.answer?.claims ?? []).map((c) => ({
          agent: "evidence",
          text: c.text,
          sourceRefs: c.sourceRefs,
        })),
        executedFacts: evRes.executedFacts,
        deniedOrErrorTools,
        usage: evRes.usage,
        promptVersion: evRes.promptVersion,
      };
    }

    const baseSpec = LOOP_SPECS[item.key];
    const spec: AgentSpec = {
      ...baseSpec,
      budgets: {
        ...baseSpec.budgets,
        wallClockMs: Math.min(baseSpec.budgets.wallClockMs, remainingMs),
      },
    };
    const pageContext =
      input.subject.kind === "conflict"
        ? { type: "CONFLICT" as const, recordId: input.subject.conflictId, route: `/roadsync/conflicts/${input.subject.conflictId}` }
        : input.subject.kind === "project"
          ? { type: "PROJECT" as const, recordId: input.subject.projectId, route: `/projects/${input.subject.projectId}/overview` }
          : undefined;

    const loopRes = await runAgentLoop(spec, {
      turnId: `${input.requestId}:${item.key}`,
      message: item.subTask,
      pageContext,
      language: input.language,
      actor: input.actor,
      requestId: input.requestId,
      isCancelled: async () => (await input.isCancelled()) || Date.now() - started > globalWallClockMs,
      provenancePool,
      factOffset,
      onStep: async (step) => {
        if (step.kind === "TOOL") {
          const evStatus: NexusEventStatus =
            step.status === "OK" ? "OK" : step.status === "DENIED" ? "DENIED" : "ERROR";
          if (evStatus === "DENIED" || evStatus === "ERROR") {
            if (step.tool) deniedOrErrorTools.add(step.tool);
          }
          await emitEvent(item.key, "TOOL_CALL", evStatus, step.labelKey, step.durationMs, {
            tool: step.tool,
          });
        }
      },
    });

    const degraded =
      loopRes.status === "FAILED" ||
      loopRes.status === "PARTIAL" ||
      deniedOrErrorTools.size > 0;

    await emitEvent(
      item.key,
      "AGENT_END",
      loopRes.status === "FAILED" ? "ERROR" : "OK",
      `nexus.agent.${item.key}.end`,
      Date.now() - agentStart,
      { factCount: loopRes.executedFacts.length },
    );

    return {
      key: item.key,
      status: loopRes.status,
      degraded,
      claims: (loopRes.answer?.claims ?? []).map((c) => ({
        agent: item.key,
        text: c.text,
        sourceRefs: c.sourceRefs,
      })),
      executedFacts: loopRes.executedFacts,
      deniedOrErrorTools,
      usage: loopRes.usage,
      promptVersion: spec.promptVersion,
    };
  };

  const settled = await Promise.allSettled(planned.map((item, idx) => runOne(item, idx)));

  if (await input.isCancelled()) {
    return {
      status: "CANCELLED",
      brief: emptyBrief("Investigation cancelled."),
      events,
      usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens },
      model: finalModel,
      promptVersions,
    };
  }

  // 3. Merge facts, sources, and specialist drafts in stable agent order
  if (Date.now() - started > globalWallClockMs) {
    globalWallClockExceeded = true;
  }
  let anyAgentFailedOrDegraded = globalWallClockExceeded;
  let allAgentsFailed = true;
  const sources: NexusSource[] = [];
  const factMap = new Map<number, ValidatableFact>();
  const synthFacts: Array<{ n: number; agent: string; tool: string; text: string }> = [];
  const scenarioFactPool: ScenarioFactEntry[] = [];
  const specialistDraftFindings: CandidateFinding[] = [];

  for (let i = 0; i < settled.length; i++) {
    const res = settled[i]!;
    const agentKey = planned[i]!.key;

    if (res.status === "rejected") {
      anyAgentFailedOrDegraded = true;
      await emitEvent(agentKey, "ERROR", "ERROR", `nexus.agent.${agentKey}.exception`, 0);
      continue;
    }

    const out = res.value;
    totalInputTokens += out.usage.inputTokens;
    totalOutputTokens += out.usage.outputTokens;
    promptVersions[agentKey] = out.promptVersion;

    if (out.status === "CANCELLED") {
      if (await input.isCancelled()) {
        return {
          status: "CANCELLED",
          brief: emptyBrief("Investigation cancelled."),
          events,
          usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens },
          model: finalModel,
          promptVersions,
        };
      }
      globalWallClockExceeded = true;
      anyAgentFailedOrDegraded = true;
    }

    if (out.status !== "FAILED") allAgentsFailed = false;
    if (out.degraded) anyAgentFailedOrDegraded = true;

    const sortedFacts = [...out.executedFacts].sort((a, b) => a.n - b.n);
    for (const ef of sortedFacts) {
      const factText = `${ef.fact.label} ${String(ef.fact.value)} ${ef.fact.unit ?? ""} ${ef.fact.asOf ?? ""} ${ef.fact.ref?.label ?? ""}`.trim();
      const isDeniedOrError =
        ef.fact.id === "T.denied" ||
        ef.fact.id === "T.err" ||
        out.deniedOrErrorTools.has(ef.tool);

      factMap.set(ef.n, { n: ef.n, text: factText, deniedOrError: isDeniedOrError });
      scenarioFactPool.push({
        n: ef.n,
        tool: ef.tool,
        text: factText,
        deniedOrError: isDeniedOrError,
        value: ef.fact.value,
        unit: ef.fact.unit,
        recordId: ef.recordId,
      });

      if (!isDeniedOrError) {
        sources.push({
          n: ef.n,
          type: ef.factType === "document_chunk" ? "document_chunk" : "record",
          ...(ef.recordId ? { recordId: ef.recordId } : {}),
          ...(ef.documentId ? { documentId: ef.documentId } : {}),
          ...(ef.chunkId ? { chunkId: ef.chunkId } : {}),
          label: ef.fact.ref?.label || ef.fact.label,
          ...(ef.link ? { link: ef.link } : {}),
          ...(ef.asOf ? { asOf: ef.asOf } : {}),
          tool: ef.tool,
          agent: agentKey,
        });
        if (synthFacts.length < 120) {
          synthFacts.push({
            n: ef.n,
            agent: agentKey,
            tool: ef.tool,
            text: factText.slice(0, 400),
          });
        }
      }
    }

    specialistDraftFindings.push(...out.claims);
  }

  // 4. Scenario step (deterministic RoadSync advisor + non-persisting simulator)
  const scenarioStart = Date.now();
  await emitEvent("scenario", "AGENT_START", "OK", "nexus.scenario.start", 0);

  const maxFactN = factMap.size > 0 ? Math.max(...factMap.keys()) : 0;
  let alternatives: NexusAlternative[] = [];
  let validPlanKeys = new Set<string>();

  if (input.subject.kind === "conflict") {
    try {
      const scenarioRes = await buildScenarioAlternatives({
        actor: input.actor,
        subject: input.subject,
        factPool: scenarioFactPool,
        nextFactNumber: maxFactN + 1,
      });
      alternatives = scenarioRes.alternatives;
      validPlanKeys = scenarioRes.validPlanKeys;

      for (const ef of scenarioRes.engineFacts) {
        factMap.set(ef.n, ef.fact);
        if (synthFacts.length < 120) {
          synthFacts.push({
            n: ef.n,
            agent: "scenario",
            tool: ef.tool,
            text: ef.fact.text.slice(0, 400),
          });
        }
      }
      sources.push(...scenarioRes.engineSources);

      await emitEvent("scenario", "AGENT_END", "OK", "nexus.scenario.end", Date.now() - scenarioStart, {
        factCount: scenarioRes.engineFacts.length,
        params: { alternatives: alternatives.length },
      });
    } catch {
      anyAgentFailedOrDegraded = true;
      await emitEvent("scenario", "ERROR", "ERROR", "nexus.scenario.error", Date.now() - scenarioStart);
    }
  } else {
    await emitEvent("scenario", "AGENT_END", "SKIPPED", "nexus.scenario.skipped", Date.now() - scenarioStart);
  }

  // 5. Pre-validate specialist draft findings
  const preValStart = Date.now();
  const preValidated = validateBriefOutput({
    findings: specialistDraftFindings,
    recommendation: null,
    alternatives,
    validPlanKeys,
    facts: factMap,
    provenancePool,
  });
  await emitEvent("validator", "VALIDATION", "OK", "nexus.validator.pre", Date.now() - preValStart, {
    params: { kept: preValidated.findings.length, dropped: preValidated.droppedClaims },
  });

  if (synthFacts.length === 0 && allAgentsFailed) {
    return {
      status: "FAILED",
      brief: emptyBrief("All specialist agents failed to gather data."),
      events,
      usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens },
      model: finalModel,
      promptVersions,
      errorCode: "AI_UNAVAILABLE",
    };
  }

  if (synthFacts.length === 0) {
    return {
      status: globalWallClockExceeded ? "PARTIAL" : "INSUFFICIENT_EVIDENCE",
      brief: emptyBrief(
        globalWallClockExceeded
          ? "Investigation stopped because the global wall-clock budget was exhausted."
          : "No verified facts were returned within the actor's authorized scope.",
        "NONE",
        preValidated.droppedClaims,
        preValidated.unverifiedFigures,
      ),
      events,
      usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens },
      model: finalModel,
      promptVersions,
    };
  }

  // 6. Synthesizer (strong tier, decision mode) + Post-Validation
  const synthStart = Date.now();
  await emitEvent("synthesizer", "AGENT_START", "OK", "nexus.synthesizer.start", 0);

  let synthSummary = "";
  let candidateFindings: CandidateFinding[] = preValidated.findings.map((f) => ({
    agent: f.agent,
    text: f.text,
    sourceRefs: f.sourceRefs,
    severity: f.severity,
  }));
  let candidateRec: NexusRecommendation | null = null;
  let synthesizerFailed = false;

  if (Date.now() - started <= globalWallClockMs) {
    try {
      const synthResp = await aiClient().nexusSynthesize({
        language: input.language,
        mode: "decision",
        subjectSummary: subjectSummaryOf(input.subject),
        facts: synthFacts,
        findingsDraft: preValidated.findings.map((f) => ({
          agent: f.agent,
          text: f.text,
          sourceRefs: f.sourceRefs,
        })),
        alternatives: alternatives.map((a) => ({
          key: a.key,
          label: a.label,
          metrics: a.metrics,
          actionable: a.actionable,
        })),
        strong: true,
        maxOutputTokens: 2500,
      });
      totalInputTokens += synthResp.usage.inputTokens;
      totalOutputTokens += synthResp.usage.outputTokens;
      finalModel = synthResp.model;
      promptVersions.synthesizer = synthResp.promptVersion;

      synthSummary = synthResp.output.summary;
      candidateFindings = synthResp.output.findings.map((f) => ({
        agent: (ALL_SPECIALISTS.includes(f.agent as SpecialistKey) ? f.agent : "synthesizer") as NexusAgentKey,
        text: f.text,
        sourceRefs: f.sourceRefs,
        ...(f.severity ? { severity: f.severity } : {}),
      }));
      if (synthResp.output.recommendation) {
        candidateRec = {
          alternativeKey: synthResp.output.recommendation.alternativeKey ?? null,
          rationale: synthResp.output.recommendation.rationale,
          sourceRefs: synthResp.output.recommendation.sourceRefs,
          openConstraints: synthResp.output.recommendation.openConstraints,
        };
      }
      await emitEvent("synthesizer", "AGENT_END", "OK", "nexus.synthesizer.end", Date.now() - synthStart);
    } catch {
      synthesizerFailed = true;
      anyAgentFailedOrDegraded = true;
      await emitEvent("synthesizer", "ERROR", "ERROR", "nexus.synthesizer.error", Date.now() - synthStart);
    }
  } else {
    globalWallClockExceeded = true;
    anyAgentFailedOrDegraded = true;
    await emitEvent("synthesizer", "AGENT_END", "SKIPPED", "nexus.synthesizer.wall_clock_skipped", 0);
  }

  const postValStart = Date.now();
  const validated = validateBriefOutput({
    findings: candidateFindings,
    recommendation: candidateRec,
    alternatives,
    validPlanKeys,
    facts: factMap,
    provenancePool,
  });
  await emitEvent("validator", "VALIDATION", "OK", "nexus.validator.post", Date.now() - postValStart, {
    params: {
      kept: validated.findings.length,
      dropped: validated.droppedClaims,
      unverifiedFigures: validated.unverifiedFigures.length,
    },
  });

  const usedRefs = new Set<number>();
  for (const f of validated.findings) for (const n of f.sourceRefs) usedRefs.add(n);
  for (const a of alternatives) for (const n of a.sourceRefs) usedRefs.add(n);
  if (validated.recommendation) for (const n of validated.recommendation.sourceRefs) usedRefs.add(n);

  const brief: NexusDecisionBrief = {
    summary:
      validated.findings.length > 0
        ? synthSummary || validated.findings.map((f) => f.text).join(" ")
        : "Insufficient verified evidence to produce a decision brief.",
    findings: validated.findings,
    alternatives,
    recommendation: validated.recommendation,
    evidence: {
      level: validated.level,
      unverifiedFigures: validated.unverifiedFigures,
      droppedClaims: validated.droppedClaims,
    },
    sources: sources.filter((s) => usedRefs.size === 0 || usedRefs.has(s.n)),
    humanDecisionRequired: true,
  };

  let status: NexusStatus;
  if (synthesizerFailed && validated.findings.length === 0) {
    status = "FAILED";
  } else if (validated.findings.length === 0) {
    status = globalWallClockExceeded ? "PARTIAL" : "INSUFFICIENT_EVIDENCE";
  } else if (anyAgentFailedOrDegraded || validated.level === "PARTIAL") {
    status = "PARTIAL";
  } else {
    status = "COMPLETED";
  }

  return {
    status,
    brief,
    events,
    usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens },
    model: finalModel,
    promptVersions,
    ...(status === "FAILED" ? { errorCode: "AI_UNAVAILABLE" } : {}),
  };
}
