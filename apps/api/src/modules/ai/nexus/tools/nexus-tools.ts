import { z } from "zod";
import type { CopilotFact, CopilotToolResult } from "@infraos/shared-types";

import type { AuthenticatedActor as IdentityActor } from "../../../identity/auth/require-authenticated.js";
import { nearby as inframapNearby } from "../../../inframap/inframap.context.service.js";
import { listProjectDependencies } from "../../../projects/dependency.service.js";
import { adviceFor } from "../../../roadsync/advisor.service.js";
import { getDossier, getMap } from "../../../roadsync/conflict-record.read.js";
import { whoIs } from "../../../roadsync/conflict-record.service.js";
import {
  analyzeSchedules,
  type TemporalResult,
} from "../../../roadsync/schedule.analysis.js";
import {
  loadWorld,
  SIM,
  SIM_HOURS,
  simulate,
  type Lever,
  type SimFail,
} from "../../../roadsync/simulator.js";
import {
  defineCopilotTool,
  type AuthenticatedActor,
  type CopilotToolDefinition,
} from "../../copilot/copilot.types.js";
import { COPILOT_TOOLS } from "../../copilot/tool-registry.js";

const MAX_FACTS = 15;
const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i, "Must be a 24-hex ObjectId");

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

function cap(facts: CopilotFact[]): CopilotFact[] {
  return facts.slice(0, MAX_FACTS);
}

function mapSimFail(fail: SimFail, label: string, unavailableOn400 = false): CopilotToolResult {
  if (fail.status === 403) {
    return { status: "DENIED", facts: [{ id: "T.denied", label, value: "Access denied for this conflict." }] };
  }
  if (fail.status === 404) {
    return { status: "NOT_FOUND", facts: [{ id: "T.nf", label, value: "Conflict record not found or not accessible." }] };
  }
  return {
    status: unavailableOn400 ? "UNAVAILABLE" : "ERROR",
    facts: [{ id: "T.err", label, value: `Simulation/advisor error: ${fail.code}` }],
  };
}

function shortText(val: string | null | undefined, max = 96): string {
  if (!val) return "";
  const s = val.trim().replace(/\s+/g, " ");
  return s.length > max ? `${s.slice(0, max - 3)}...` : s;
}

const leverSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("shift"), requestId: objectIdSchema, start: z.string().min(4).max(40), end: z.string().min(4).max(40) }).strict(),
  z.object({ kind: z.literal("hours"), requestId: objectIdSchema, workingHours: z.enum(SIM_HOURS) }).strict(),
  z.object({ kind: z.literal("buffer"), days: z.number().int().min(0).max(SIM.MAX_BUFFER_DAYS) }).strict(),
  z.object({ kind: z.literal("sequence"), firstRequestId: objectIdSchema, secondRequestId: objectIdSchema, gapDays: z.number().int().min(0).max(SIM.MAX_BUFFER_DAYS) }).strict(),
  z.object({ kind: z.literal("traffic"), requestId: objectIdSchema, measures: z.array(z.string().min(1).max(60)).max(10) }).strict(),
  z.object({ kind: z.literal("cancel"), requestId: objectIdSchema }).strict(),
  z.object({ kind: z.literal("ghost"), sourceRequestId: objectIdSchema, start: z.string().min(4).max(40), end: z.string().min(4).max(40), workingHours: z.enum(SIM_HOURS).optional() }).strict(),
  z.object({ kind: z.literal("replay"), coordinationRequestId: objectIdSchema }).strict(),
]);

export const NEXUS_TOOLS: Record<string, CopilotToolDefinition<Record<string, unknown>>> = {
  get_conflict_record: defineCopilotTool({
    name: "get_conflict_record",
    description: "Read a single RoadSync conflict dossier (status, severity, overlap window, parties, affected agencies) within the actor's authorized scope.",
    argsSchema: z.object({ conflictId: objectIdSchema }).strict(),
    requires: ["roadsync.conflict.read"],
    readOnly: true,
    link: (id) => (id ? `/roadsync/conflicts/${id}` : "/roadsync/conflicts"),
    async run(actor, args) {
      const auth = toIdentityActor(actor);
      if (!auth) return { status: "DENIED", facts: [{ id: "T.denied", label: "conflict_record", value: "Authentication required." }] };
      const w = await whoIs(auth);
      const dossier = await getDossier(w, args.conflictId, { respond: false, note: false });
      if (!dossier) {
        return { status: "NOT_FOUND", facts: [{ id: "T.nf", label: "conflict_record", value: "Conflict record not found or not accessible." }] };
      }
      const ref = { type: "RoadsyncConflict", id: args.conflictId, label: dossier.conflictNo };
      const facts: CopilotFact[] = [
        {
          id: "T.f1",
          label: "conflict_header",
          value: `${dossier.conflictNo} | type=${dossier.recordType} | status=${dossier.status} | pairActive=${dossier.pairActive}`,
          ref,
          basis: "RECORDED",
        },
        {
          id: "T.f2",
          label: "conflict_severity",
          value: `band=${dossier.severityDetail.current.band} | score=${dossier.severityDetail.current.score}`,
          ref,
          basis: "RECORDED",
        },
      ];
      if (dossier.overlapWindow) {
        const days = (dossier.temporal as { overlapDays?: number } | null)?.overlapDays;
        facts.push({
          id: "T.f3",
          label: "overlap_window",
          value: `start=${dossier.overlapWindow.start ?? "none"} | end=${dossier.overlapWindow.end ?? "none"}${typeof days === "number" ? ` | days=${days}` : ""}`,
          ref,
          basis: "RECORDED",
        });
      }
      const a = dossier.parties.a;
      const b = dossier.parties.b;
      facts.push({
        id: "T.f4",
        label: "party_a",
        value: `ref=${a.ref ?? "unknown"} | agency=${shortText(a.agencyName) || "unknown"} | mine=${a.mine}`,
        ref,
        basis: "RECORDED",
      });
      facts.push({
        id: "T.f5",
        label: "party_b",
        value: `ref=${b.ref ?? "unknown"} | agency=${shortText(b.agencyName) || "unknown"} | mine=${b.mine}`,
        ref,
        basis: "RECORDED",
      });
      facts.push({
        id: "T.f6",
        label: "affected_summary",
        value: `affectedAgencies=${dossier.affected.length} | relatedConflicts=${dossier.related.length}`,
        ref,
        basis: "RECORDED",
      });
      for (const aff of dossier.affected.slice(0, 6)) {
        facts.push({
          id: `T.aff_${facts.length + 1}`,
          label: "affected_agency",
          value: `agency=${shortText(aff.agencyName) || aff.agencyId} | roles=${aff.roles.join(",")} | ack=${aff.ack.status}`,
          ref,
          basis: "RECORDED",
        });
      }
      return { status: "OK", primaryRecordId: args.conflictId, facts: cap(facts) };
    },
  }),

  get_conflict_schedule_analysis: defineCopilotTool({
    name: "get_conflict_schedule_analysis",
    description: "Read deterministic temporal and shift-clearance analysis for a RoadSync conflict's stored pairs.",
    argsSchema: z.object({ conflictId: objectIdSchema }).strict(),
    requires: ["roadsync.conflict.read"],
    readOnly: true,
    link: (id) => (id ? `/roadsync/conflicts/${id}` : "/roadsync/conflicts"),
    async run(actor, args) {
      const auth = toIdentityActor(actor);
      if (!auth) return { status: "DENIED", facts: [{ id: "T.denied", label: "schedule_analysis", value: "Authentication required." }] };
      const w = await whoIs(auth);
      const loaded = await loadWorld(w, args.conflictId);
      if (!loaded.ok) return mapSimFail(loaded, "schedule_analysis");

      const { world } = loaded;
      const ref = { type: "RoadsyncConflict", id: args.conflictId, label: world.rec.conflictNo };
      const primary =
        world.docs.find((d) => String(d._id) === String(world.rec.candidateId)) ??
        world.docs[0];

      if (!primary) {
        return {
          status: "NOT_FOUND",
          facts: [{ id: "T.nf", label: "schedule_analysis", value: "No stored pair schedule data found for this conflict." }],
        };
      }

      let temporal: TemporalResult | undefined = primary.temporal as TemporalResult | undefined;
      if (!temporal) {
        const reqA = world.requests.get(String(primary.aId));
        const reqB = world.requests.get(String(primary.bId));
        const itemA = world.items.get(`work_request:${String(primary.aId)}`);
        const itemB = world.items.get(`work_request:${String(primary.bId)}`);
        if (reqA?.start && reqA.end && reqB?.start && reqB.end) {
          temporal = analyzeSchedules(
            { start: reqA.start, end: reqA.end, workingHours: itemA?.workingHours ?? "day", flexibleDays: 0, isEmergency: false },
            { start: reqB.start, end: reqB.end, workingHours: itemB?.workingHours ?? "day", flexibleDays: 0, isEmergency: false },
          );
        }
      }

      if (!temporal) {
        return {
          status: "UNAVAILABLE",
          facts: [{ id: "T.unavail", label: "schedule_analysis", value: "Temporal analysis unavailable for stored pair." }],
        };
      }

      const facts: CopilotFact[] = [
        {
          id: "T.f1",
          label: "temporal_relation",
          value: `relation=${temporal.relation} | overlapDays=${temporal.overlapDays} | gapDays=${temporal.gapDays}`,
          ref,
          basis: "RECORDED",
        },
        {
          id: "T.f2",
          label: "overlap_dates",
          value: `overlapStart=${temporal.overlapStart ?? "none"} | overlapEnd=${temporal.overlapEnd ?? "none"} | hoursCompatibility=${temporal.hoursCompatibility ?? "unknown"}`,
          ref,
          basis: "RECORDED",
        },
      ];
      if (temporal.shift) {
        facts.push({
          id: "T.f3",
          label: "shift_advice_a",
          value: `daysToClearAfter=${temporal.shift.a.daysToClearAfter ?? "none"} | daysToClearBefore=${temporal.shift.a.daysToClearBefore ?? "none"} | effectiveFlex=${temporal.shift.a.effectiveFlex} | resolvable=${temporal.shift.a.resolvable ?? "unknown"}`,
          ref,
          basis: "RECORDED",
        });
        facts.push({
          id: "T.f4",
          label: "shift_advice_b",
          value: `daysToClearAfter=${temporal.shift.b.daysToClearAfter ?? "none"} | daysToClearBefore=${temporal.shift.b.daysToClearBefore ?? "none"} | effectiveFlex=${temporal.shift.b.effectiveFlex} | resolvable=${temporal.shift.b.resolvable ?? "unknown"}`,
          ref,
          basis: "RECORDED",
        });
      }
      if (temporal.sequenceRisk) {
        facts.push({
          id: "T.f5",
          label: "sequence_risk",
          value: `direction=${temporal.sequenceRisk.direction} | gapDays=${temporal.sequenceRisk.gapDays}`,
          ref,
          basis: "RECORDED",
        });
      }
      return { status: "OK", primaryRecordId: args.conflictId, facts: cap(facts) };
    },
  }),

  get_nearby_works: defineCopilotTool({
    name: "get_nearby_works",
    description: "Find nearby works, related conflicts, assets, utilities, and hazard zones within radiusM (<=2000m) of a conflict or project using scoped InfraMap/RoadSync read services.",
    argsSchema: z
      .object({
        conflictId: objectIdSchema.optional(),
        projectId: objectIdSchema.optional(),
        radiusM: z.number().int().min(1).max(2000).default(500),
      })
      .strict()
      .refine((v) => Boolean(v.conflictId) !== Boolean(v.projectId), {
        message: "Provide exactly one of conflictId or projectId",
      }),
    requires: ["map.view.internal"],
    readOnly: true,
    link: (id) => (id ? `/inframap` : "/inframap"),
    async run(actor, args) {
      const auth = toIdentityActor(actor);
      if (!auth) return { status: "DENIED", facts: [{ id: "T.denied", label: "nearby_works", value: "Authentication required." }] };

      const layer = args.conflictId ? "conflicts" : "projects";
      const targetId = (args.conflictId ?? args.projectId)!;
      const ref = { type: args.conflictId ? "RoadsyncConflict" : "Project", id: targetId, label: targetId };

      const facts: CopilotFact[] = [];
      let foundFocal = false;

      // 1. For conflicts, also read RoadSync conflict map (nearby third-party work requests & related conflicts)
      const canReadConflict = actor.roleKey === "SUPER_ADMIN" || actor.permissions?.includes("roadsync.conflict.read");
      if (args.conflictId && canReadConflict) {
        const w = await whoIs(auth);
        const map = await getMap(w, args.conflictId);
        if (map) {
          foundFocal = true;
          for (const f of map.features as Array<{ properties?: Record<string, unknown> }>) {
            const p = f.properties ?? {};
            if (p.feature === "nearby") {
              facts.push({
                id: `T.n${facts.length + 1}`,
                label: "nearby_work",
                value: `ref=${String(p.ref ?? "unknown")} | agency=${shortText(String(p.agencyName ?? ""))} | type=${String(p.infrastructureType ?? "unknown")}`,
                ref,
                basis: "RECORDED",
              });
            } else if (p.feature === "related") {
              const relId = typeof p.id === "string" ? p.id : targetId;
              facts.push({
                id: `T.r${facts.length + 1}`,
                label: "related_conflict",
                value: `${String(p.conflictNo ?? relId)} | band=${String(p.band ?? "unknown")}`,
                ref: { type: "RoadsyncConflict", id: relId, label: String(p.conflictNo ?? relId) },
                basis: "RECORDED",
              });
            }
          }
        }
      }

      // 2. InfraMap scoped nearby context (assets, utilities, hazard zones)
      const nearRes = await inframapNearby(auth, layer, targetId, args.radiusM, ["assets", "utilities", "risks"]);
      if (nearRes.ok) {
        foundFocal = true;
        const layers = nearRes.data.layers as Record<string, { total: number; items: Array<Record<string, unknown>> } | null>;
        for (const [layerName, bucket] of Object.entries(layers)) {
          if (!bucket) continue;
          facts.push({
            id: `T.l_${layerName}`,
            label: `nearby_${layerName}_count`,
            value: `layer=${layerName} | total=${bucket.total} | radiusM=${args.radiusM}`,
            ref,
            basis: "RECORDED",
          });
          for (const item of bucket.items.slice(0, 3)) {
            const itemId = typeof item.id === "string" ? item.id : targetId;
            const itemLabel = shortText(String(item.name ?? item.title ?? item.assetType ?? itemId));
            facts.push({
              id: `T.i_${facts.length + 1}`,
              label: `nearby_${layerName}`,
              value: `${itemLabel} | id=${itemId}`,
              ref: { type: layerName, id: itemId, label: itemLabel },
              basis: "RECORDED",
            });
          }
        }
      }

      if (!foundFocal) {
        return { status: "NOT_FOUND", facts: [{ id: "T.nf", label: "nearby_works", value: "Target record not found or not accessible." }] };
      }
      if (facts.length === 0) {
        facts.push({ id: "T.empty", label: "nearby_works", value: `0 nearby records within ${args.radiusM}m in actor scope.`, ref, basis: "RECORDED" });
      }
      return { status: "OK", primaryRecordId: targetId, facts: cap(facts) };
    },
  }),

  get_project_dependencies: defineCopilotTool({
    name: "get_project_dependencies",
    description: "List recorded prerequisite project dependencies for a project using the project dependency policy.",
    argsSchema: z.object({ projectId: objectIdSchema }).strict(),
    requires: ["project.read", "project.timeline.read"],
    readOnly: true,
    link: (id) => (id ? `/projects/${id}/timeline` : "/projects"),
    async run(actor, args) {
      const auth = toIdentityActor(actor);
      if (!auth) return { status: "DENIED", facts: [{ id: "T.denied", label: "project_dependencies", value: "Authentication required." }] };
      const res = await listProjectDependencies(auth, args.projectId, { page: 1, limit: MAX_FACTS });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          return { status: "DENIED", facts: [{ id: "T.denied", label: "project_dependencies", value: "Access denied for project dependencies." }] };
        }
        if (res.status === 404) {
          return { status: "NOT_FOUND", facts: [{ id: "T.nf", label: "project_dependencies", value: "Project not found or not accessible." }] };
        }
        return { status: "ERROR", facts: [{ id: "T.err", label: "project_dependencies", value: `Dependency lookup error: ${res.code}` }] };
      }

      const { links, total, graphRevision } = res.dependencies;
      const projRef = { type: "Project", id: args.projectId, label: args.projectId };
      if (links.length === 0) {
        return {
          status: "OK",
          primaryRecordId: args.projectId,
          facts: [{ id: "T.f1", label: "project_dependencies", value: `total=0 | graphRevision=${graphRevision}`, ref: projRef, basis: "RECORDED" }],
        };
      }

      const facts: CopilotFact[] = links.slice(0, MAX_FACTS).map((link, idx) => {
        if (link.prerequisite.visibility === "visible") {
          const pre = link.prerequisite;
          return {
            id: `T.d${idx + 1}`,
            label: "project_dependency",
            value: `depends_on=${pre.projectCode} (${shortText(pre.title, 60)}) | status=${pre.projectStatus} | type=${link.type}`,
            ref: { type: "Project", id: pre.projectId, label: pre.projectCode },
            asOf: link.recordedAt,
            basis: "RECORDED",
          };
        }
        return {
          id: `T.d${idx + 1}`,
          label: "project_dependency",
          value: `depends_on=restricted | type=${link.type} | total=${total}`,
          ref: projRef,
          asOf: link.recordedAt,
          basis: "RECORDED",
        };
      });
      return { status: "OK", primaryRecordId: args.projectId, facts: cap(facts) };
    },
  }),

  get_advisor_plans: defineCopilotTool({
    name: "get_advisor_plans",
    description: "Fetch deterministic ranked resolution plans from RoadSync Advisor for an open conflict (read-only).",
    argsSchema: z.object({ conflictId: objectIdSchema }).strict(),
    requires: ["roadsync.conflict.read"],
    readOnly: true,
    link: (id) => (id ? `/roadsync/conflicts/${id}/advisor` : "/roadsync/conflicts"),
    async run(actor, args) {
      const auth = toIdentityActor(actor);
      if (!auth) return { status: "DENIED", facts: [{ id: "T.denied", label: "advisor_plans", value: "Authentication required." }] };
      const w = await whoIs(auth);
      const res = await adviceFor(w, args.conflictId, { refresh: false, canWrite: false });
      if ("ok" in res) {
        return mapSimFail(res, "advisor_plans", true);
      }

      const ref = { type: "RoadsyncConflict", id: args.conflictId, label: res.recNo ?? args.conflictId };
      const facts: CopilotFact[] = [
        {
          id: "T.base",
          label: "advisor_baseline",
          value: `recNo=${res.recNo ?? "none"} | status=${res.status} | confidence=${res.confidence ?? "none"} | riskIndex=${res.baseline.riskIndex} | maxBand=${res.baseline.maxBand ?? "none"} | conflicts=${res.baseline.conflictCount}`,
          ref,
          asOf: res.generatedAt,
          basis: "RECORDED",
        },
      ];

      for (const plan of res.plans.slice(0, 6)) {
        const compStr = Object.entries(plan.components)
          .map(([k, v]) => `${k}=${v}`)
          .join(",");
        const moveSummary = plan.moves
          .slice(0, 3)
          .map((m) => `${m.kind}(mine=${m.mine},propose=${m.propose},shift=${m.shiftDays ?? 0}d)`)
          .join("; ");
        facts.push({
          id: `T.p_${facts.length + 1}`,
          label: "advisor_plan",
          value: `planKey=${plan.planKey} | archetypes=${plan.archetypes.join(",")} | score=${plan.score} | confidence=${plan.confidence.tier} | components=[${compStr}] | moves=[${moveSummary}]`,
          ref,
          asOf: res.generatedAt,
          basis: "RECORDED",
        });
      }

      if (res.plans.length === 0) {
        facts.push({
          id: "T.none",
          label: "advisor_plan",
          value: `0 ranked plans available (status=${res.status}).`,
          ref,
          asOf: res.generatedAt,
          basis: "RECORDED",
        });
      }

      return { status: "OK", primaryRecordId: args.conflictId, facts: cap(facts) };
    },
  }),

  simulate_conflict_scenario: defineCopilotTool({
    name: "simulate_conflict_scenario",
    description: "Run a non-persisting RoadSync what-if simulation with up to 8 levers and return deterministic scores, bands, counts, assumption flags, and actionability.",
    argsSchema: z
      .object({
        conflictId: objectIdSchema,
        levers: z.array(leverSchema).min(1).max(SIM.MAX_LEVERS),
      })
      .strict(),
    requires: ["roadsync.conflict.read"],
    readOnly: true,
    link: (id) => (id ? `/roadsync/conflicts/${id}/lab` : "/roadsync/conflicts"),
    async run(actor, args) {
      const auth = toIdentityActor(actor);
      if (!auth) return { status: "DENIED", facts: [{ id: "T.denied", label: "simulation", value: "Authentication required." }] };
      const w = await whoIs(auth);
      const res = await simulate(w, args.conflictId, args.levers as Lever[]);
      if (!res.ok) return mapSimFail(res, "simulation");

      const sim = res.result;
      const ref = { type: "RoadsyncConflict", id: args.conflictId, label: args.conflictId };
      const facts: CopilotFact[] = [
        {
          id: "T.s1",
          label: "simulation_verdict",
          value: `verdict=${sim.verdict} | actionable=${sim.actionable} | coverage=${sim.coverageNote}`,
          ref,
          basis: "RECORDED",
        },
        {
          id: "T.s2",
          label: "pair_impact",
          value: `beforeScore=${sim.pair.before.score} (${sim.pair.before.band}) -> afterScore=${sim.pair.after.score} (${sim.pair.after.band})`,
          ref,
          basis: "RECORDED",
        },
        {
          id: "T.s3",
          label: "request_impact",
          value: `beforeConflicts=${sim.request.before.conflictCount} (maxBand=${sim.request.before.maxBand ?? "none"}, riskIndex=${sim.request.before.riskIndex}) -> afterConflicts=${sim.request.after.conflictCount} (maxBand=${sim.request.after.maxBand ?? "none"}, riskIndex=${sim.request.after.riskIndex})`,
          ref,
          basis: "RECORDED",
        },
        {
          id: "T.s4",
          label: "third_party_impact",
          value: `newConflicts=${sim.thirdParty.newConflicts} | worsened=${sim.thirdParty.worsened} | cleared=${sim.thirdParty.cleared}`,
          ref,
          basis: "RECORDED",
        },
      ];

      for (const [idx, lv] of sim.levers.entries()) {
        facts.push({
          id: `T.lv_${idx + 1}`,
          label: "simulation_lever",
          value: `kind=${lv.kind} | assumption=${lv.assumption} | scoreEffect=${lv.scoreEffect}`,
          ref,
          basis: "RECORDED",
        });
      }

      return { status: "OK", primaryRecordId: args.conflictId, facts: cap(facts) };
    },
  }),
};

/** Combined read-only tool lookup: searches COPILOT_TOOLS first, then NEXUS_TOOLS. */
export function getAgentTool(name: string): CopilotToolDefinition<Record<string, unknown>> | undefined {
  return COPILOT_TOOLS[name] ?? NEXUS_TOOLS[name];
}
