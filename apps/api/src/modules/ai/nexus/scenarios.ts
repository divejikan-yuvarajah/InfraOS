import type {
  NexusAlternative,
  NexusSource,
  NexusSubject,
} from "@infraos/shared-types";

import type { AuthenticatedActor as IdentityActor } from "../../identity/auth/require-authenticated.js";
import type { Plan } from "../../roadsync/advisor.engine.js";
import { adviceFor } from "../../roadsync/advisor.service.js";
import { whoIs } from "../../roadsync/conflict-record.service.js";
import { itemSide } from "../../roadsync/detection.service.js";
import { analyzeSchedules } from "../../roadsync/schedule.analysis.js";
import { loadWorld, simulate, type Lever, type World } from "../../roadsync/simulator.js";
import type { AuthenticatedActor } from "../copilot/copilot.types.js";
import type { ValidatableFact } from "./validator.js";

export type ScenarioFactEntry = {
  n: number;
  tool: string;
  text: string;
  deniedOrError?: boolean;
  value?: unknown;
  unit?: string;
  recordId?: string;
};

export type BuildAlternativesInput = {
  actor: AuthenticatedActor;
  subject: NexusSubject;
  factPool: readonly ScenarioFactEntry[];
  nextFactNumber: number;
};

export type BuildAlternativesResult = {
  alternatives: NexusAlternative[];
  engineFacts: Array<{ n: number; fact: ValidatableFact; tool: string }>;
  engineSources: NexusSource[];
  validPlanKeys: Set<string>;
  advisorRecNo: string | null;
};

function toIdentityActor(actor: AuthenticatedActor): IdentityActor | null {
  if (!actor.userId || !actor.roleKey) return null;
  return {
    userId: actor.userId,
    roleId: actor.roleId ?? "",
    roleKey: actor.roleKey,
    agencyId: actor.agencyId ?? "",
    credentialEpoch: actor.credentialEpoch ?? 0,
  };
}

function extractNumericFromFact(entry: ScenarioFactEntry, pattern: RegExp): number | null {
  if (typeof entry.value === "number" && Number.isFinite(entry.value) && pattern.test(entry.text)) {
    return entry.value;
  }
  const m = entry.text.match(pattern);
  if (!m?.[1]) return null;
  const num = Number(m[1].replace(/,/g, ""));
  return Number.isFinite(num) ? num : null;
}

function findAuthorizedCostLkr(factPool: readonly ScenarioFactEntry[]): { costLkr: number; sourceRef: number } | null {
  for (const f of factPool) {
    if (f.deniedOrError) continue;
    if (f.tool !== "get_project_finance_summary") continue;
    const match = f.text.match(/(?:LKR|Rs\.?)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i);
    if (match?.[1]) {
      const val = Number(match[1].replace(/,/g, ""));
      if (Number.isFinite(val)) {
        return { costLkr: val, sourceRef: f.n };
      }
    }
    if (typeof f.value === "number" && Number.isFinite(f.value) && /lkr/i.test(f.unit ?? "")) {
      return { costLkr: f.value, sourceRef: f.n };
    }
  }
  return null;
}

function computeTargetOverlapDays(world: World, plan?: Plan): number | null {
  const targetPair = world.docs.find((d) => String(d._id) === String(world.rec.candidateId));
  if (!targetPair) return null;
  const rawA = world.items.get(`${targetPair.aType}:${targetPair.aId}`);
  const rawB = world.items.get(`${targetPair.bType}:${targetPair.bId}`);
  if (!rawA || !rawB) return null;

  const sideA = itemSide(rawA);
  const sideB = itemSide(rawB);
  if (!sideA.start || !sideA.end || !sideB.start || !sideB.end) return null;

  const moveByReq = new Map<string, Plan["moves"][number]>();
  if (plan) {
    for (const m of plan.moves) moveByReq.set(m.requestId, m);
  }

  const applyMove = (
    raw: typeof rawA,
    side: ReturnType<typeof itemSide>,
  ): { start: Date; end: Date; workingHours: "day" | "night" | "24h"; flexibleDays: number; isEmergency: boolean } => {
    const mv = raw.type === "work_request" ? moveByReq.get(raw.id) : undefined;
    const start = mv?.newStart ? new Date(mv.newStart) : side.start!;
    const end = mv?.newEnd ? new Date(mv.newEnd) : side.end!;
    const wh = (mv?.workingHours as "day" | "night" | "24h" | null) ?? side.workingHours;
    return { start, end, workingHours: wh, flexibleDays: 0, isEmergency: false };
  };

  const temporal = analyzeSchedules(applyMove(rawA, sideA), applyMove(rawB, sideB));
  return temporal.overlapDays;
}

function formatPlanLabel(key: "B" | "C", plan: Plan): string {
  const archetype = plan.archetypes[0]?.replace(/_/g, " ") ?? "recommended adjustment";
  return `Option ${key}: ${archetype} (${plan.planKey})`;
}

/**
 * Deterministic Scenario builder for NEXUS investigations:
 * - Non-conflict subjects (project/question) return [] (never fabricate alternatives).
 * - Conflict subjects build:
 *     A = baseline current record metrics from executed facts / loaded conflict world
 *     B, C = top two RoadSync advisor plans evaluated through non-persisting simulate()
 * - Every metric comes strictly from deterministic engines or authorized facts.
 * - Foreign-agency levers are marked non-actionable with explicit assumption lines.
 */
export async function buildAlternatives(
  input: BuildAlternativesInput,
): Promise<BuildAlternativesResult> {
  const empty: BuildAlternativesResult = {
    alternatives: [],
    engineFacts: [],
    engineSources: [],
    validPlanKeys: new Set(),
    advisorRecNo: null,
  };

  if (input.subject.kind !== "conflict") {
    return empty;
  }

  const identityActor = toIdentityActor(input.actor);
  if (!identityActor) return empty;

  const who = await whoIs(identityActor);
  if (!who) return empty;

  const conflictId = input.subject.conflictId;
  const loaded = await loadWorld(who, conflictId);
  if (!loaded.ok) return empty;

  const { world } = loaded;
  const costFact = findAuthorizedCostLkr(input.factPool);
  let nextN = Math.max(1, input.nextFactNumber);

  const engineFacts: BuildAlternativesResult["engineFacts"] = [];
  const engineSources: NexusSource[] = [];
  const validPlanKeys = new Set<string>();
  const alternatives: NexusAlternative[] = [];

  const pushEngineFact = (tool: string, label: string, text: string, asOf?: string): number => {
    const n = nextN++;
    engineFacts.push({ n, tool, fact: { n, text, deniedOrError: false } });
    engineSources.push({
      n,
      type: "engine",
      recordId: conflictId,
      label,
      link: `/roadsync/conflicts/${conflictId}`,
      ...(asOf ? { asOf } : {}),
      tool,
      agent: "scenario",
    });
    return n;
  };

  // --- Alternative A: Baseline (current record metrics) ---
  let baselineOverlap: number | null = null;
  let baselineScore: number | null = null;
  let baselineBand: string | null = null;
  const baselineRefs: number[] = [];

  for (const f of input.factPool) {
    if (f.deniedOrError) continue;
    if (f.tool === "get_conflict_schedule_analysis" || f.tool === "get_conflict_record") {
      if (baselineOverlap === null) {
        const ov = extractNumericFromFact(f, /overlap(?:\s+days)?[^0-9]*([0-9]+(?:\.[0-9]+)?)/i);
        if (ov !== null) {
          baselineOverlap = ov;
          baselineRefs.push(f.n);
        }
      }
      if (baselineScore === null) {
        const sc = extractNumericFromFact(f, /score[^0-9]*([0-9]+(?:\.[0-9]+)?)/i);
        if (sc !== null) {
          baselineScore = sc;
          baselineRefs.push(f.n);
        }
      }
      if (baselineBand === null) {
        const bm = f.text.match(/\b(info|low|medium|high|critical)\b/i);
        if (bm?.[1]) {
          baselineBand = bm[1].toLowerCase();
          baselineRefs.push(f.n);
        }
      }
    }
  }

  // Fallback to loaded conflict world (deterministic stored record) when specialists didn't fetch a field
  if (baselineScore === null) baselineScore = world.rec.severity.current.score;
  if (baselineBand === null) baselineBand = world.rec.severity.current.band;
  if (baselineOverlap === null) baselineOverlap = computeTargetOverlapDays(world);

  const baselineFactN = pushEngineFact(
    "get_conflict_record",
    `Baseline conflict metrics (${world.rec.conflictNo})`,
    `Alternative A baseline conflict ${world.rec.conflictNo}: score ${baselineScore}, risk band ${baselineBand}, overlap ${baselineOverlap ?? "unknown"} days.`,
  );
  const aRefs = Array.from(new Set([...baselineRefs, baselineFactN, ...(costFact ? [costFact.sourceRef] : [])]));
  const aAssumptions: string[] = [];
  if (!costFact) aAssumptions.push("No recorded cost basis");

  alternatives.push({
    key: "A",
    label: "Option A: Maintain current schedule (baseline)",
    scenarioSource: "current",
    metrics: {
      overlapDays: baselineOverlap,
      riskBand: baselineBand,
      score: baselineScore,
      durationDays: null,
      costLkr: costFact ? costFact.costLkr : null,
    },
    assumptions: aAssumptions,
    actionable: true,
    sourceRefs: aRefs,
  });

  // --- Alternatives B & C: Top two RoadSync advisor plans evaluated via non-persisting simulate() ---
  const advice = await adviceFor(who, conflictId, { refresh: false, canWrite: false });
  if ("ok" in advice) {
    return { alternatives, engineFacts, engineSources, validPlanKeys, advisorRecNo: null };
  }

  const topPlans = advice.plans.slice(0, 2);
  const keys: Array<"B" | "C"> = ["B", "C"];

  for (let i = 0; i < topPlans.length; i++) {
    const plan = topPlans[i]!;
    const key = keys[i]!;
    validPlanKeys.add(plan.planKey);

    const levers: Lever[] = plan.levers;
    const sim = await simulate(who, conflictId, levers);

    const advisorFactN = pushEngineFact(
      "get_advisor_plans",
      `RoadSync Advisor plan ${plan.planKey}`,
      `Advisor plan ${plan.planKey} (${plan.archetypes.join(", ")}): advisor score ${plan.score}, estimate ${plan.metrics.estimateDays} days, after riskIndex ${plan.afterSummary.riskIndex}, maxBand ${plan.afterSummary.maxBand ?? "none"}.`,
      advice.generatedAt,
    );

    const altRefs = [advisorFactN, ...(costFact ? [costFact.sourceRef] : [])];
    const assumptions: string[] = [];
    if (!costFact) assumptions.push("No recorded cost basis");

    for (const m of plan.moves) {
      if (!m.mine || m.propose) {
        const agencyName = advice.agencies[m.agencyId] ?? m.agencyId;
        assumptions.push(
          `Requires counterpart agency (${agencyName}) to ${m.kind.replace(/_/g, " ")} request ${m.requestId}`,
        );
      }
    }

    let score: number | null = plan.afterSummary.riskIndex;
    let riskBand: string | null = plan.afterSummary.maxBand;
    let overlapDays: number | null = computeTargetOverlapDays(world, plan);
    let actionable = plan.moves.every((m) => m.mine);
    let scenarioSource: "advisor" | "simulation" = "advisor";

    if (sim.ok) {
      scenarioSource = "simulation";
      score = sim.result.pair.after.score;
      riskBand = sim.result.pair.after.band;
      if (sim.result.verdict === "clears" || sim.result.pair.after.kind !== "conflict") {
        overlapDays = 0;
      }
      actionable = Boolean(sim.result.actionable) && plan.moves.every((m) => m.mine);
      if (sim.result.levers.some((l) => l.assumption) && assumptions.every((a) => !a.includes("counterpart"))) {
        assumptions.push("Includes assumption lever on a foreign agency work request");
      }

      const simFactN = pushEngineFact(
        "simulate_conflict_scenario",
        `Simulation for plan ${plan.planKey}`,
        `Simulated ${plan.planKey}: after score ${sim.result.pair.after.score}, risk band ${sim.result.pair.after.band}, verdict ${sim.result.verdict}, overlap ${overlapDays ?? "unknown"} days, actionable ${actionable}.`,
      );
      altRefs.push(simFactN);
    }

    alternatives.push({
      key,
      label: formatPlanLabel(key, plan),
      planKey: plan.planKey,
      scenarioSource,
      metrics: {
        overlapDays,
        riskBand,
        score,
        durationDays: Number.isFinite(plan.metrics.estimateDays) ? plan.metrics.estimateDays : null,
        costLkr: costFact ? costFact.costLkr : null,
      },
      assumptions,
      actionable,
      sourceRefs: Array.from(new Set(altRefs)),
    });
  }

  return {
    alternatives,
    engineFacts,
    engineSources,
    validPlanKeys,
    advisorRecNo: advice.recNo,
  };
}
