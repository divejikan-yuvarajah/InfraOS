import mongoose from "mongoose";
import {
  NEXUS_EXECUTIVE_SECTION_KEYS,
  type AiLanguage,
  type NexusAgentKey,
  type NexusExecutiveBriefDto,
  type NexusExecutiveSection,
  type NexusExecutiveSectionKey,
  type NexusSource,
} from "@infraos/shared-types";

import { financeSummary } from "../../finance/finance-dashboard.service.js";
import type { AuthenticatedActor as IdentityActor } from "../../identity/auth/require-authenticated.js";
import { projectReadFilter, resolveResourceScope } from "../../identity/authorization/resource-scope.js";
import { Inspection } from "../../inspections/models/inspection.model.js";
import { getProjectDashboard } from "../../projects/dashboard.service.js";
import { Project } from "../../projects/models/project.model.js";
import { RiskAssessment } from "../../risk/models/risk-assessment.model.js";
import { accessFilter } from "../../roadsync/conflict-record.read.js";
import { OPEN_LIKE } from "../../roadsync/conflict-record.rules.js";
import { whoIs } from "../../roadsync/conflict-record.service.js";
import { ConflictRecord } from "../../roadsync/models/conflict-record.model.js";
import { writeAiAudit } from "../ai.audit.js";
import { aiClient } from "../ai-client.js";
import type { AuthenticatedActor } from "../copilot/copilot.types.js";
import { addToProvenancePool } from "../copilot/id-provenance.js";
import {
  checkGate,
  recordGate,
  releaseUserConcurrency,
  type GateDenial,
} from "../governance/ai-gate.js";
import { NexusError } from "./investigation.service.js";
import { validateBriefOutput, type ValidatableFact } from "./validator.js";

const DAY_MS = 86_400_000;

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

function gateDenialStatusCode(deny: GateDenial): number {
  if (deny.code === "FEATURE_DISABLED" || deny.code === "MODEL_NOT_CONFIGURED") return 503;
  return 429;
}

function formatLkrMinor(minor: number): string {
  const major = Math.round(minor / 100);
  return `LKR ${new Intl.NumberFormat("en-LK").format(major)}`;
}

/**
 * Synchronous Executive Intelligence Brief for SUPER_ADMIN and GOV_ADMIN:
 * 1. Deterministic, scope-aware portfolio aggregates across Projects, RoadSync, Finance (provisional),
 *    Risk, and Inspections (next 14 days) — zero LLM involvement in counts/totals.
 * 2. Single bounded `nexusSynthesize(mode: "executive")` narrative call with sectionKeys.
 * 3. Phase 5 deterministic Validator applied to every claim in every section.
 * 4. Empty sections return `empty: true` with `claims: []` rather than fabricated prose.
 */
export async function generateExecutiveBrief(
  actor: AuthenticatedActor,
  input: { language?: AiLanguage },
  requestId: string,
): Promise<NexusExecutiveBriefDto> {
  const identityActor = toIdentityActor(actor);
  if (!identityActor) {
    throw new NexusError(403, "FORBIDDEN", { message: "Authenticated admin actor required." });
  }

  const gate = await checkGate({
    actor: { userId: actor.userId, agencyId: actor.agencyId, role: actor.roleKey },
    feature: "nexus",
    preferStrong: true,
  });

  if (!gate.allow) {
    throw new NexusError(gateDenialStatusCode(gate.deny), gate.deny.code, gate.deny);
  }

  const startedAtMs = Date.now();
  const now = new Date();
  const asOf = now.toISOString();
  const language: AiLanguage = input.language ?? "en";

  try {
    const scope = await resolveResourceScope(identityActor);
    const scopeLabel: "platform" | "agency" = scope.kind === "platform" ? "platform" : "agency";
    const projFilter = projectReadFilter(scope);

    const facts = new Map<number, ValidatableFact>();
    const sources: NexusSource[] = [];
    const synthFacts: Array<{ n: number; agent: string; tool: string; text: string }> = [];
    const provenancePool = new Set<string>();
    let nextN = 1;
    let anySourceDegraded = false;

    const addFact = (
      agent: NexusAgentKey,
      tool: string,
      label: string,
      text: string,
      link?: string,
      recordId?: string,
    ) => {
      const n = nextN++;
      facts.set(n, { n, text, deniedOrError: false });
      sources.push({
        n,
        type: "record",
        ...(recordId ? { recordId } : {}),
        label,
        ...(link ? { link } : {}),
        asOf,
        tool,
        agent,
      });
      if (synthFacts.length < 120) {
        synthFacts.push({ n, agent, tool, text: text.slice(0, 400) });
      }
      addToProvenancePool(provenancePool, { message: text });
      if (recordId) provenancePool.add(recordId);
    };

    // 1. Run deterministic scope-aware aggregates in parallel
    const in14Days = new Date(now.getTime() + 14 * DAY_MS);
    const [projDashRes, delayedRes, conflictsRes, financeRes, inspectionsRes, riskRes] =
      await Promise.allSettled([
        getProjectDashboard(identityActor, now),
        Project.find({ $and: [projFilter, { status: { $in: ["DELAYED", "ON_HOLD"] } }] })
          .sort({ updatedAt: -1 })
          .limit(8)
          .select("projectCode title status physicalProgress plannedEndDate")
          .lean(),
        (async () => {
          const who = await whoIs(identityActor);
          if (!who) return null;
          const openConflicts = await ConflictRecord.find({
            $and: [accessFilter(who), { recordType: "conflict", status: { $in: OPEN_LIKE } }],
          })
            .select("conflictNo severity.current.band severity.current.score status district")
            .sort({ "severity.current.score": -1 })
            .limit(50)
            .lean();
          return openConflicts;
        })(),
        financeSummary(identityActor, {}),
        (async () => {
          const scopedProjects = await Project.find(projFilter).select("_id projectCode title").limit(500).lean();
          const projIds = scopedProjects.map((p) => p._id);
          if (!projIds.length) return { items: [], codeById: new Map<string, string>() };
          const codeById = new Map(scopedProjects.map((p) => [String(p._id), p.projectCode]));
          const items = await Inspection.find({
            projectId: { $in: projIds },
            status: { $in: ["SCHEDULED", "IN_PROGRESS"] },
            inspectionDate: { $gte: now, $lte: in14Days },
          })
            .sort({ inspectionDate: 1 })
            .limit(15)
            .select("inspectionNo projectId inspectionDate status")
            .lean();
          return { items, codeById };
        })(),
        (async () => {
          const scopedProjects = await Project.find(projFilter).select("_id projectCode").limit(500).lean();
          const projIds = scopedProjects.map((p) => p._id);
          if (!projIds.length) return [];
          const codeById = new Map(scopedProjects.map((p) => [String(p._id), p.projectCode]));
          const rows = await RiskAssessment.find({
            projectId: { $in: projIds },
            overallLevel: { $in: ["HIGH", "CRITICAL"] },
          })
            .sort({ overallIndex: -1 })
            .limit(8)
            .select("projectId overallLevel overallIndex")
            .lean();
          return rows.map((r) => ({
            projectId: String(r.projectId),
            projectCode: codeById.get(String(r.projectId)) ?? String(r.projectId),
            level: r.overallLevel,
            score: r.overallIndex ?? 0,
          }));
        })(),
      ]);

    // Section: status & priority_decisions (Project portfolio)
    if (projDashRes.status === "fulfilled" && projDashRes.value.ok) {
      const dash = projDashRes.value.dashboard;
      const nonZeroStatuses = Object.entries(dash.counts.byStatus)
        .filter(([, count]) => count > 0)
        .map(([st, count]) => `${st}: ${count}`)
        .join(", ");

      if (dash.counts.total > 0) {
        addFact(
          "schedule",
          "get_project_milestones",
          "Portfolio project counts",
          `Portfolio total: ${dash.counts.total} projects (${nonZeroStatuses}). Active: ${dash.counts.active}, Delayed: ${dash.counts.delayed}, On Hold: ${dash.counts.onHold}. As of ${dash.asOf}.`,
          "/projects",
        );
      }

      if (dash.physical.reportedAt100StillNotCompleted > 0) {
        addFact(
          "schedule",
          "get_project_milestones",
          "Reported 100% not officially completed",
          `${dash.physical.reportedAt100StillNotCompleted} project(s) have reported 100% physical progress but are NOT officially verified as completed.`,
          "/projects",
        );
      }

      if (dash.milestones && (dash.milestones.overdue > 0 || dash.milestones.dueWithin14Days > 0)) {
        addFact(
          "schedule",
          "get_project_milestones",
          "Milestone schedule status",
          `Milestones: ${dash.milestones.overdue} overdue, ${dash.milestones.dueWithin14Days} due within 14 days.`,
          "/projects",
        );
      }

      if (dash.reviews && dash.reviews.pending > 0) {
        addFact(
          "supervisor",
          "get_project_milestones",
          "Pending project reviews",
          `${dash.reviews.pending} project review(s) awaiting administrative approval decision.`,
          "/projects/reviews",
        );
      }
    } else {
      anySourceDegraded = true;
    }

    // Section: critical_delays
    if (delayedRes.status === "fulfilled" && delayedRes.value.length > 0) {
      for (const p of delayedRes.value.slice(0, 6)) {
        const progressNote =
          p.physicalProgress === 100
            ? "reported 100% (not officially completed)"
            : `reported ${p.physicalProgress ?? 0}%`;
        addFact(
          "schedule",
          "get_project_milestones",
          `Project ${p.projectCode}`,
          `Project ${p.projectCode} (${p.title}) is ${p.status}, ${progressNote}.`,
          `/projects/${String(p._id)}`,
          String(p._id),
        );
      }
    }
    if (riskRes.status === "fulfilled" && riskRes.value.length > 0) {
      for (const r of riskRes.value.slice(0, 5)) {
        addFact(
          "risk",
          "get_project_risk",
          `Risk ${r.projectCode}`,
          `Project ${r.projectCode} carries ${r.level} risk (score ${r.score}).`,
          `/projects/${r.projectId}`,
          r.projectId,
        );
      }
    }

    // Section: unresolved_conflicts (RoadSync)
    if (conflictsRes.status === "fulfilled" && conflictsRes.value) {
      const list = conflictsRes.value;
      if (list.length > 0) {
        const byBand: Record<string, number> = {};
        for (const c of list) {
          const band = c.severity?.current?.band ?? "unknown";
          byBand[band] = (byBand[band] ?? 0) + 1;
        }
        const bandSummary = Object.entries(byBand)
          .map(([b, n]) => `${b}: ${n}`)
          .join(", ");
        addFact(
          "spatial",
          "get_roadsync_conflicts",
          "Open RoadSync conflicts by severity band",
          `${list.length} open RoadSync conflict(s) (${bandSummary}).`,
          "/roadsync/conflicts",
        );
        for (const top of list.slice(0, 4)) {
          addFact(
            "spatial",
            "get_conflict_record",
            `Conflict ${top.conflictNo}`,
            `Open conflict ${top.conflictNo} (${top.severity?.current?.band ?? "unknown"} band, score ${top.severity?.current?.score ?? 0}, status ${top.status}).`,
            `/roadsync/conflicts/${String(top._id)}`,
            String(top._id),
          );
        }
      }
    } else if (conflictsRes.status === "rejected") {
      anySourceDegraded = true;
    }

    // Section: financial_exceptions (provisional)
    if (financeRes.status === "fulfilled" && financeRes.value.ok) {
      const fin = financeRes.value.data as {
        projects: number;
        totals: { budgetMinor: number; committedMinor: number; paidMinor: number; pendingMinor: number };
        counts: { overBudget: number; nearBudget: number; flagged: number };
        inbox: { payments: number | null; expenses: number | null; revisions: number | null };
        topFlags: Array<{ projectId: string; code: string; flag: { code: string; severity: string } }>;
      };

      if (fin.projects > 0) {
        addFact(
          "finance",
          "get_project_finance_summary",
          "Portfolio finance summary (provisional)",
          `Provisional portfolio finance across ${fin.projects} project(s): budget ${formatLkrMinor(fin.totals.budgetMinor)}, committed ${formatLkrMinor(fin.totals.committedMinor)}, paid ${formatLkrMinor(fin.totals.paidMinor)}, pending ${formatLkrMinor(fin.totals.pendingMinor)}.`,
          "/finance",
        );
      }
      if (fin.counts.flagged > 0 || fin.counts.overBudget > 0 || fin.counts.nearBudget > 0) {
        addFact(
          "finance",
          "get_project_finance_summary",
          "Financial exceptions (provisional)",
          `Provisional financial exceptions: ${fin.counts.overBudget} over-budget, ${fin.counts.nearBudget} near-budget, ${fin.counts.flagged} flagged project(s).`,
          "/finance",
        );
      }
      for (const tf of (fin.topFlags ?? []).slice(0, 4)) {
        addFact(
          "finance",
          "get_project_finance_summary",
          `Finance flag ${tf.code} (provisional)`,
          `Provisional finance flag on ${tf.code}: ${tf.flag.code} (${tf.flag.severity}).`,
          `/projects/${tf.projectId}`,
          tf.projectId,
        );
      }
      const pendingApprovals = (fin.inbox.payments ?? 0) + (fin.inbox.expenses ?? 0) + (fin.inbox.revisions ?? 0);
      if (pendingApprovals > 0) {
        addFact(
          "finance",
          "get_project_finance_summary",
          "Pending finance approvals (provisional)",
          `Provisional finance approval queue: ${fin.inbox.payments ?? 0} payments, ${fin.inbox.expenses ?? 0} expenses, ${fin.inbox.revisions ?? 0} budget revisions.`,
          "/finance",
        );
      }
    }

    // Section: upcoming_inspections (next 14 days)
    if (inspectionsRes.status === "fulfilled" && inspectionsRes.value.items.length > 0) {
      const { items, codeById } = inspectionsRes.value;
      addFact(
        "risk",
        "get_inspection_summary",
        "Upcoming inspections (next 14 days)",
        `${items.length} inspection(s) scheduled within the next 14 days.`,
        "/inspections",
      );
      for (const ins of items.slice(0, 5)) {
        const projCode = codeById.get(String(ins.projectId)) ?? String(ins.projectId);
        const dt = ins.inspectionDate instanceof Date ? ins.inspectionDate.toISOString().slice(0, 10) : "";
        addFact(
          "risk",
          "get_inspection_summary",
          `Inspection ${ins.inspectionNo}`,
          `Inspection ${ins.inspectionNo} for project ${projCode} scheduled on ${dt} (${ins.status}).`,
          `/inspections/${String(ins._id)}`,
          String(ins._id),
        );
      }
    } else if (inspectionsRes.status === "rejected") {
      anySourceDegraded = true;
    }

    // Empty portfolio: return honest empty sections with ZERO LLM calls
    if (synthFacts.length === 0) {
      const emptySections: NexusExecutiveSection[] = NEXUS_EXECUTIVE_SECTION_KEYS.map((key) => ({
        key,
        claims: [],
        empty: true,
      }));
      await writeAiAudit(undefined, {
        action: "nexus.executive_brief_generated",
        actorUserId: actor.userId,
        resourceType: "SYSTEM",
        resourceId: new mongoose.Types.ObjectId(),
        agencyId: actor.agencyId,
        status: "INSUFFICIENT_EVIDENCE",
        reason: scopeLabel,
        requestId,
      }).catch(() => undefined);

      return {
        asOf,
        scope: scopeLabel,
        status: "INSUFFICIENT_EVIDENCE",
        summary: "No portfolio records were found within your authorized scope.",
        sections: emptySections,
        evidence: { level: "NONE", unverifiedFigures: [], droppedClaims: 0 },
        sources: [],
        usage: { inputTokens: 0, outputTokens: 0 },
        model: "none",
        provisionalFinanceNotice: true,
        reportedProgressDisclaimer: true,
      };
    }

    // 2. Single bounded strong-tier executive synthesis call
    let synthResp;
    try {
      synthResp = await aiClient().nexusSynthesize({
        language,
        mode: "executive",
        subjectSummary: `Executive Portfolio Intelligence Brief (${scopeLabel} scope, as of ${asOf}). Label all financial figures provisional and never treat reported 100% progress as officially completed.`,
        facts: synthFacts,
        sectionKeys: [...NEXUS_EXECUTIVE_SECTION_KEYS],
        strong: true,
        maxOutputTokens: 2500,
      });
    } catch {
      await recordGate({
        actor: { userId: actor.userId, agencyId: actor.agencyId },
        agencyId: actor.agencyId,
        feature: "nexus",
        tier: gate.tier,
        model: gate.model || "none",
        actual: {
          status: "ERROR",
          inputTokens: 0,
          outputTokens: 0,
          latencyMs: Date.now() - startedAtMs,
          purpose: "NEXUS",
        },
      }).catch(() => undefined);
      throw new NexusError(503, "AI_UNAVAILABLE", {
        message: "AI service is currently unavailable to synthesize the executive brief.",
      });
    }

    // 3. Validate EVERY claim in EVERY section using Phase 5 deterministic Validator
    const rawSectionByKey = new Map<string, Array<{ text: string; sourceRefs: number[] }>>();
    for (const sec of synthResp.output.sections ?? []) {
      rawSectionByKey.set(sec.key, sec.claims ?? []);
    }

    const unverifiedFigures: string[] = [];
    let totalDropped = 0;
    let totalKept = 0;
    const usedRefs = new Set<number>();

    const sections: NexusExecutiveSection[] = NEXUS_EXECUTIVE_SECTION_KEYS.map((key: NexusExecutiveSectionKey) => {
      const rawClaims = rawSectionByKey.get(key) ?? [];
      if (rawClaims.length === 0) {
        return { key, claims: [], empty: true };
      }

      const val = validateBriefOutput({
        findings: rawClaims.map((c) => ({
          agent: "synthesizer",
          text: c.text,
          sourceRefs: c.sourceRefs,
        })),
        recommendation: null,
        alternatives: [],
        facts,
        provenancePool,
      });

      totalDropped += val.droppedClaims;
      for (const fig of val.unverifiedFigures) {
        if (!unverifiedFigures.includes(fig)) unverifiedFigures.push(fig);
      }

      const claims = val.findings.map((f) => {
        for (const n of f.sourceRefs) usedRefs.add(n);
        return { text: f.text, sourceRefs: f.sourceRefs, supported: true };
      });
      totalKept += claims.length;

      return { key, claims, empty: claims.length === 0 };
    });

    const evidenceLevel =
      totalKept === 0 ? "NONE" : totalDropped > 0 || unverifiedFigures.length > 0 ? "PARTIAL" : "VERIFIED";
    const finalStatus: NexusExecutiveBriefDto["status"] =
      totalKept === 0
        ? "INSUFFICIENT_EVIDENCE"
        : anySourceDegraded || evidenceLevel === "PARTIAL"
          ? "PARTIAL"
          : "COMPLETED";

    await recordGate({
      actor: { userId: actor.userId, agencyId: actor.agencyId },
      agencyId: actor.agencyId,
      feature: "nexus",
      tier: gate.tier,
      model: synthResp.model || gate.model,
      actual: {
        status: "OK",
        inputTokens: synthResp.usage.inputTokens,
        outputTokens: synthResp.usage.outputTokens,
        latencyMs: Date.now() - startedAtMs,
        purpose: "NEXUS",
      },
    }).catch(() => undefined);

    await writeAiAudit(undefined, {
      action: "nexus.executive_brief_generated",
      actorUserId: actor.userId,
      resourceType: "SYSTEM",
      resourceId: new mongoose.Types.ObjectId(),
      agencyId: actor.agencyId,
      status: finalStatus,
      reason: scopeLabel,
      requestId,
    }).catch(() => undefined);

    return {
      asOf,
      scope: scopeLabel,
      status: finalStatus,
      summary:
        totalKept > 0
          ? synthResp.output.summary || "Executive portfolio intelligence brief compiled from authorized records."
          : "Insufficient verified claims remained after deterministic validation.",
      sections,
      evidence: {
        level: evidenceLevel,
        unverifiedFigures,
        droppedClaims: totalDropped,
      },
      sources: sources.filter((s) => usedRefs.size === 0 || usedRefs.has(s.n)),
      usage: {
        inputTokens: synthResp.usage.inputTokens,
        outputTokens: synthResp.usage.outputTokens,
      },
      model: synthResp.model,
      provisionalFinanceNotice: true,
      reportedProgressDisclaimer: true,
    };
  } finally {
    releaseUserConcurrency(actor.userId, "nexus");
  }
}
