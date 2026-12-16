import mongoose from "mongoose";
import type {
  AiLanguage,
  NexusDecision,
  NexusDecisionBrief,
  NexusEvent,
  NexusInvestigationDto,
  NexusStatus,
  NexusSubject,
} from "@infraos/shared-types";

import type { AuthenticatedActor as IdentityActor } from "../../identity/auth/require-authenticated.js";
import { projectReadFilter, resolveResourceScope } from "../../identity/authorization/resource-scope.js";
import { Project } from "../../projects/models/project.model.js";
import { addFeedback, adviceFor, handoff, type Handoff } from "../../roadsync/advisor.service.js";
import { getDossier } from "../../roadsync/conflict-record.read.js";
import { whoIs } from "../../roadsync/conflict-record.service.js";
import { assertLive } from "../../roadsync/work-requests.service.js";
import { writeAiAudit } from "../ai.audit.js";
import type { AuthenticatedActor } from "../copilot/copilot.types.js";
import {
  checkGate,
  recordGate,
  releaseUserConcurrency,
  type GateDenial,
} from "../governance/ai-gate.js";
import { NexusInvestigation, type NexusInvestigationDocument } from "./investigation.model.js";
import { runInvestigation } from "./orchestrator.js";

export const MAX_PERSISTED_EVENTS = 200;
const NEXUS_RETENTION_DAYS = 30;
const EVENT_FLUSH_BATCH_SIZE = 5;

const TERMINAL_STATUSES = new Set<NexusStatus>([
  "COMPLETED",
  "PARTIAL",
  "INSUFFICIENT_EVIDENCE",
  "FAILED",
  "CANCELLED",
]);

export class NexusError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(code);
    this.name = "NexusError";
  }
}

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

/**
 * Subject authorization pre-check: conflict/project must be readable by the actor before
 * starting an investigation. Returns 404 on unreadable or non-existent records to avoid
 * leaking existence across agencies.
 */
async function verifySubjectAccess(actor: AuthenticatedActor, subject: NexusSubject): Promise<void> {
  if (subject.kind === "question") return;

  const identityActor = toIdentityActor(actor);
  if (!identityActor) {
    throw new NexusError(404, "NOT_FOUND", { message: "Subject record not found or not accessible." });
  }

  if (subject.kind === "conflict") {
    const w = await whoIs(identityActor);
    if (!w) {
      throw new NexusError(404, "NOT_FOUND", { message: "Conflict record not found or not accessible." });
    }
    const dossier = await getDossier(w, subject.conflictId, { respond: false, note: false });
    if (!dossier) {
      throw new NexusError(404, "NOT_FOUND", { message: "Conflict record not found or not accessible." });
    }
    return;
  }

  if (subject.kind === "project") {
    if (!mongoose.Types.ObjectId.isValid(subject.projectId)) {
      throw new NexusError(404, "NOT_FOUND", { message: "Project record not found or not accessible." });
    }
    const scope = await resolveResourceScope(identityActor);
    const filter = projectReadFilter(scope);
    const found = await Project.findOne({
      $and: [filter, { _id: new mongoose.Types.ObjectId(subject.projectId) }],
    })
      .select("_id")
      .lean();
    if (!found) {
      throw new NexusError(404, "NOT_FOUND", { message: "Project record not found or not accessible." });
    }
  }
}

function toPersistedEvent(ev: NexusEvent) {
  return {
    seq: ev.seq,
    at: new Date(ev.at),
    agent: ev.agent,
    kind: ev.kind,
    ...(ev.tool ? { tool: ev.tool } : {}),
    status: ev.status,
    labelKey: ev.labelKey,
    ...(ev.params ? { params: ev.params } : {}),
    durationMs: Math.max(0, Math.round(ev.durationMs ?? 0)),
    ...(ev.factCount !== undefined ? { factCount: Math.max(0, Math.round(ev.factCount)) } : {}),
  };
}

/**
 * Appends real activity events to an investigation document while strictly capping the
 * stored array at MAX_PERSISTED_EVENTS (200).
 */
export async function appendEvents(
  investigationId: string,
  events: readonly NexusEvent[],
): Promise<void> {
  if (!events.length || !mongoose.Types.ObjectId.isValid(investigationId)) return;
  const serialized = events.map(toPersistedEvent);
  await NexusInvestigation.updateOne(
    { _id: new mongoose.Types.ObjectId(investigationId) },
    {
      $push: {
        events: {
          $each: serialized,
          $slice: MAX_PERSISTED_EVENTS,
        },
      },
    },
  );
}

function mapDocToDto(doc: NexusInvestigationDocument): NexusInvestigationDto {
  let subject: NexusSubject;
  if (doc.subject.kind === "conflict") {
    subject = { kind: "conflict", conflictId: doc.subject.conflictId ?? "" };
  } else if (doc.subject.kind === "project") {
    subject = { kind: "project", projectId: doc.subject.projectId ?? "" };
  } else {
    subject = {
      kind: "question",
      text: doc.subject.text ?? "",
      ...(doc.subject.pageContext
        ? {
            pageContext: {
              type: doc.subject.pageContext.type,
              ...(doc.subject.pageContext.recordId ? { recordId: doc.subject.pageContext.recordId } : {}),
            },
          }
        : {}),
    };
  }

  const events: NexusEvent[] = (doc.events ?? []).slice(0, MAX_PERSISTED_EVENTS).map((e) => ({
    seq: e.seq,
    at: e.at instanceof Date ? e.at.toISOString() : String(e.at),
    agent: e.agent,
    kind: e.kind,
    ...(e.tool ? { tool: e.tool } : {}),
    status: e.status,
    labelKey: e.labelKey,
    ...(e.params ? { params: e.params as Record<string, string | number> } : {}),
    durationMs: e.durationMs ?? 0,
    ...(e.factCount !== undefined && e.factCount !== null ? { factCount: e.factCount } : {}),
  }));

  let brief: NexusDecisionBrief | undefined;
  if (doc.brief) {
    brief = {
      summary: doc.brief.summary ?? "",
      findings: (doc.brief.findings ?? []).map((f) => ({
        agent: f.agent,
        text: f.text,
        sourceRefs: f.sourceRefs ?? [],
        ...(f.severity ? { severity: f.severity } : {}),
        supported: Boolean(f.supported),
      })),
      alternatives: (doc.brief.alternatives ?? []).map((a) => ({
        key: a.key,
        label: a.label,
        ...(a.planKey ? { planKey: a.planKey } : {}),
        scenarioSource: a.scenarioSource,
        metrics: {
          overlapDays: a.metrics.overlapDays ?? null,
          riskBand: a.metrics.riskBand ?? null,
          score: a.metrics.score ?? null,
          durationDays: a.metrics.durationDays ?? null,
          costLkr: a.metrics.costLkr ?? null,
        },
        assumptions: a.assumptions ?? [],
        actionable: Boolean(a.actionable),
        sourceRefs: a.sourceRefs ?? [],
      })),
      recommendation: doc.brief.recommendation
        ? {
            alternativeKey: doc.brief.recommendation.alternativeKey ?? null,
            rationale: doc.brief.recommendation.rationale,
            sourceRefs: doc.brief.recommendation.sourceRefs ?? [],
            openConstraints: doc.brief.recommendation.openConstraints ?? [],
          }
        : null,
      evidence: {
        level: doc.brief.evidence.level,
        unverifiedFigures: doc.brief.evidence.unverifiedFigures ?? [],
        droppedClaims: doc.brief.evidence.droppedClaims ?? 0,
      },
      sources: (doc.brief.sources ?? []).map((s) => ({
        n: s.n,
        type: s.type,
        ...(s.recordId ? { recordId: s.recordId } : {}),
        ...(s.documentId ? { documentId: s.documentId } : {}),
        ...(s.chunkId ? { chunkId: s.chunkId } : {}),
        label: s.label,
        ...(s.link ? { link: s.link } : {}),
        ...(s.asOf ? { asOf: s.asOf } : {}),
        tool: s.tool,
        agent: s.agent,
      })),
      humanDecisionRequired: true,
    };
  }

  return {
    id: doc._id.toString(),
    subject,
    status: doc.status as NexusStatus,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : String(doc.updatedAt),
    events,
    ...(brief ? { brief } : {}),
    ...(doc.decision
      ? {
          decision: {
            action: doc.decision.action,
            ...(doc.decision.alternativeKey ? { alternativeKey: doc.decision.alternativeKey } : {}),
            ...(doc.decision.reasonCode ? { reasonCode: doc.decision.reasonCode } : {}),
            at: doc.decision.at instanceof Date ? doc.decision.at.toISOString() : String(doc.decision.at),
            byUserId: doc.decision.byUserId,
          },
        }
      : {}),
    usage: {
      inputTokens: doc.usage?.inputTokens ?? 0,
      outputTokens: doc.usage?.outputTokens ?? 0,
    },
    ...(doc.errorCode ? { errorCode: doc.errorCode } : {}),
  };
}

export async function createInvestigation(
  actor: AuthenticatedActor,
  input: { subject: NexusSubject; language?: AiLanguage },
  requestId: string,
): Promise<{ id: string; status: "QUEUED" }> {
  // 1. Pre-check subject readability before consuming any AI gate or concurrency slot
  await verifySubjectAccess(actor, input.subject);

  // 2. Check AI governance gate (toggles, rate limit, daily budget, per-user concurrency)
  const gate = await checkGate({
    actor: { userId: actor.userId, agencyId: actor.agencyId, role: actor.roleKey },
    feature: "nexus",
    preferStrong: true,
  });

  if (!gate.allow) {
    throw new NexusError(gateDenialStatusCode(gate.deny), gate.deny.code, gate.deny);
  }

  // 3. Enforce configured max question length
  if (
    input.subject.kind === "question" &&
    input.subject.text.length > gate.settings.copilotMaxMessageLength
  ) {
    releaseUserConcurrency(actor.userId, "nexus");
    throw new NexusError(400, "VALIDATION_ERROR", {
      message: `Question exceeds maximum length of ${gate.settings.copilotMaxMessageLength} characters.`,
    });
  }

  const language: AiLanguage = input.language ?? "en";
  const expiresAt = new Date(Date.now() + NEXUS_RETENTION_DAYS * 86_400_000);

  let doc: NexusInvestigationDocument;
  try {
    doc = await NexusInvestigation.create({
      actorId: new mongoose.Types.ObjectId(actor.userId),
      ...(actor.agencyId && mongoose.Types.ObjectId.isValid(actor.agencyId)
        ? { agencyId: new mongoose.Types.ObjectId(actor.agencyId) }
        : {}),
      subject: input.subject,
      language,
      status: "QUEUED",
      events: [],
      usage: { inputTokens: 0, outputTokens: 0 },
      requestId,
      cancelRequested: false,
      expiresAt,
    });
  } catch (err) {
    releaseUserConcurrency(actor.userId, "nexus");
    throw err;
  }

  const investigationId = doc._id.toString();

  // Privacy rule: audit records machine-readable subject kind only, NEVER question text.
  await writeAiAudit(undefined, {
    action: "nexus.investigation_started",
    actorUserId: actor.userId,
    resourceType: "SYSTEM",
    resourceId: investigationId,
    agencyId: actor.agencyId,
    status: "QUEUED",
    reason: input.subject.kind,
    requestId,
  }).catch(() => undefined);

  const startedAtMs = Date.now();

  // Kick off async orchestrator execution; release concurrency in finally unconditionally
  setImmediate(async () => {
    const pendingEvents: NexusEvent[] = [];
    let persistedCount = 0;

    const flushEvents = async (): Promise<void> => {
      if (!pendingEvents.length) return;
      const remainingCap = MAX_PERSISTED_EVENTS - persistedCount;
      if (remainingCap <= 0) {
        pendingEvents.length = 0;
        return;
      }
      const batch = pendingEvents.splice(0, Math.min(pendingEvents.length, remainingCap));
      persistedCount += batch.length;
      await appendEvents(investigationId, batch).catch(() => undefined);
    };

    try {
      const startTransition = await NexusInvestigation.updateOne(
        { _id: doc._id, status: "QUEUED", cancelRequested: false },
        { $set: { status: "RUNNING" } },
      );

      // Cancelled before worker started
      if (startTransition.modifiedCount === 0) {
        const current = await NexusInvestigation.findById(doc._id).select("cancelRequested status").lean();
        if (current?.cancelRequested || current?.status === "CANCELLED") {
          await NexusInvestigation.updateOne(
            { _id: doc._id },
            { $set: { status: "CANCELLED" } },
          ).catch(() => undefined);
          return;
        }
      }

      const isCancelled = async (): Promise<boolean> => {
        const row = await NexusInvestigation.findById(doc._id)
          .select("cancelRequested status")
          .lean()
          .catch(() => null);
        return Boolean(row?.cancelRequested || row?.status === "CANCELLED");
      };

      const result = await runInvestigation({
        subject: input.subject,
        actor,
        language,
        requestId,
        isCancelled,
        emit: async (ev) => {
          pendingEvents.push(ev);
          if (pendingEvents.length >= EVENT_FLUSH_BATCH_SIZE) {
            await flushEvents();
          }
        },
      });

      await flushEvents();

      const cancelledNow = result.status === "CANCELLED" || (await isCancelled());
      const finalStatus: NexusStatus = cancelledNow ? "CANCELLED" : result.status;
      const cappedEvents = result.events.slice(0, MAX_PERSISTED_EVENTS).map(toPersistedEvent);

      await NexusInvestigation.updateOne(
        { _id: doc._id },
        {
          $set: {
            status: finalStatus,
            events: cappedEvents,
            brief: result.brief,
            usage: result.usage,
            model: result.model,
            promptVersions: result.promptVersions,
            ...(result.errorCode ? { errorCode: result.errorCode } : {}),
          },
        },
      );

      if (finalStatus !== "CANCELLED") {
        await writeAiAudit(undefined, {
          action: "nexus.investigation_completed",
          actorUserId: actor.userId,
          resourceType: "SYSTEM",
          resourceId: investigationId,
          agencyId: actor.agencyId,
          status: finalStatus,
          reason: input.subject.kind,
          requestId,
        }).catch(() => undefined);
      }

      await recordGate({
        actor: { userId: actor.userId, agencyId: actor.agencyId },
        agencyId: actor.agencyId,
        feature: "nexus",
        tier: gate.tier,
        model: result.model || gate.model,
        actual: {
          status: finalStatus === "FAILED" ? "ERROR" : "OK",
          inputTokens: result.usage.inputTokens,
          outputTokens: result.usage.outputTokens,
          latencyMs: Date.now() - startedAtMs,
          purpose: "NEXUS",
        },
      }).catch(() => undefined);
    } catch {
      await flushEvents().catch(() => undefined);
      await NexusInvestigation.updateOne(
        { _id: doc._id },
        {
          $set: {
            status: "FAILED",
            errorCode: "INTERNAL_ERROR",
          },
        },
      ).catch(() => undefined);

      await writeAiAudit(undefined, {
        action: "nexus.investigation_completed",
        actorUserId: actor.userId,
        resourceType: "SYSTEM",
        resourceId: investigationId,
        agencyId: actor.agencyId,
        status: "FAILED",
        reason: "INTERNAL_ERROR",
        requestId,
      }).catch(() => undefined);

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
    } finally {
      releaseUserConcurrency(actor.userId, "nexus");
    }
  });

  return { id: investigationId, status: "QUEUED" };
}

export async function getInvestigation(
  actor: AuthenticatedActor,
  id: string,
): Promise<NexusInvestigationDto> {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new NexusError(404, "NOT_FOUND");
  }

  // Ownership rule mirrors Copilot: only the creator can read their investigation.
  const doc = await NexusInvestigation.findOne({
    _id: new mongoose.Types.ObjectId(id),
    actorId: new mongoose.Types.ObjectId(actor.userId),
  }).lean();

  if (!doc) {
    throw new NexusError(404, "NOT_FOUND");
  }

  return mapDocToDto(doc as NexusInvestigationDocument);
}

export async function listInvestigations(
  actor: AuthenticatedActor,
  options: { page?: number; limit?: number } = {},
): Promise<{ items: NexusInvestigationDto[]; total: number; page: number; limit: number }> {
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.max(1, Math.min(50, options.limit ?? 20));
  const filter = { actorId: new mongoose.Types.ObjectId(actor.userId) };

  const [rows, total] = await Promise.all([
    NexusInvestigation.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    NexusInvestigation.countDocuments(filter),
  ]);

  return {
    items: rows.map((row) => mapDocToDto(row as NexusInvestigationDocument)),
    total,
    page,
    limit,
  };
}

export async function cancelInvestigation(
  actor: AuthenticatedActor,
  id: string,
  requestId: string,
): Promise<{ id: string; status: NexusStatus; cancelled: boolean }> {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new NexusError(404, "NOT_FOUND");
  }

  const filter = {
    _id: new mongoose.Types.ObjectId(id),
    actorId: new mongoose.Types.ObjectId(actor.userId),
  };

  const existing = await NexusInvestigation.findOne(filter).select("status cancelRequested").lean();
  if (!existing) {
    throw new NexusError(404, "NOT_FOUND");
  }

  const currentStatus = existing.status as NexusStatus;
  if (TERMINAL_STATUSES.has(currentStatus)) {
    return { id, status: currentStatus, cancelled: currentStatus === "CANCELLED" };
  }

  await NexusInvestigation.updateOne(filter, {
    $set: { cancelRequested: true, status: "CANCELLED" },
  });

  await writeAiAudit(undefined, {
    action: "nexus.investigation_cancelled",
    actorUserId: actor.userId,
    resourceType: "SYSTEM",
    resourceId: id,
    agencyId: actor.agencyId,
    status: "CANCELLED",
    requestId,
  }).catch(() => undefined);

  return { id, status: "CANCELLED", cancelled: true };
}

export type RecordDecisionInput = {
  action: "accept" | "reject" | "defer";
  alternativeKey?: "A" | "B" | "C";
  reasonCode?: string;
  target?: "coordination" | "resolution" | "simulator";
};

export type RecordDecisionResult = {
  decision: NexusDecision;
  handoff?: Handoff;
};

const DECISION_ELIGIBLE_STATUSES = new Set<NexusStatus>(["COMPLETED", "PARTIAL"]);

/**
 * Records an explicit human decision (accept / reject / defer) on a completed/partial
 * NEXUS investigation. Enforces creator-only ownership, single-decision immutability (409),
 * and RoadSync advisor handoff permissions (403) before persisting anything.
 * Returns RoadSync handoff drafts only — never creates or sends any RoadSync records.
 */
export async function recordDecision(
  actor: AuthenticatedActor,
  id: string,
  input: RecordDecisionInput,
  requestId: string,
): Promise<RecordDecisionResult> {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new NexusError(404, "NOT_FOUND");
  }

  const filter = {
    _id: new mongoose.Types.ObjectId(id),
    actorId: new mongoose.Types.ObjectId(actor.userId),
  };

  const doc = await NexusInvestigation.findOne(filter).lean();
  if (!doc) {
    throw new NexusError(404, "NOT_FOUND");
  }

  if (doc.decision) {
    throw new NexusError(409, "CONFLICT", {
      message: "A decision has already been recorded for this investigation.",
    });
  }

  const currentStatus = doc.status as NexusStatus;
  if (!DECISION_ELIGIBLE_STATUSES.has(currentStatus) || !doc.brief) {
    throw new NexusError(409, "CONFLICT", {
      message: "Investigation must be completed or partial with a brief before recording a decision.",
    });
  }

  const selectedAlt = input.alternativeKey
    ? (doc.brief.alternatives ?? []).find((a) => a.key === input.alternativeKey)
    : undefined;

  if (input.alternativeKey && !selectedAlt) {
    throw new NexusError(400, "VALIDATION_ERROR", {
      message: `Alternative ${input.alternativeKey} is not present in this investigation brief.`,
    });
  }

  // Check advisor handoff permission BEFORE storing anything when accepting an advisor-backed alternative
  let handoffOut: Handoff | undefined;
  const needsAdvisorHandoff =
    input.action === "accept" &&
    Boolean(selectedAlt?.planKey) &&
    doc.subject.kind === "conflict" &&
    Boolean(doc.subject.conflictId);

  if (needsAdvisorHandoff) {
    const identityActor = toIdentityActor(actor);
    if (!identityActor) {
      throw new NexusError(403, "FORBIDDEN", { message: "Handoff permission required." });
    }

    // Mirror advisor.routes.ts: require roadsync.conflict.read + (national OR roadsync.coordination.respond)
    try {
      await assertLive(identityActor, ["roadsync.conflict.read"]);
    } catch {
      throw new NexusError(403, "FORBIDDEN", { message: "RoadSync conflict read permission is required." });
    }

    const who = await whoIs(identityActor);
    if (!who) {
      throw new NexusError(403, "FORBIDDEN", { message: "RoadSync agency context is required." });
    }

    let canWrite = who.national;
    if (!canWrite) {
      try {
        await assertLive(identityActor, ["roadsync.coordination.respond"]);
        canWrite = true;
      } catch {
        canWrite = false;
      }
    }

    if (!canWrite) {
      throw new NexusError(403, "FORBIDDEN", {
        message: "Permission roadsync.coordination.respond is required to accept and hand off an advisor plan.",
      });
    }

    const conflictId = doc.subject.conflictId!;
    const planKey = selectedAlt!.planKey!;
    const advice = await adviceFor(who, conflictId, { refresh: false, canWrite: true });
    if ("ok" in advice || !advice.recNo) {
      throw new NexusError(409, "CONFLICT", {
        message: "RoadSync advisor recommendation is no longer available for handoff.",
      });
    }

    const fb = await addFeedback(who, advice.recNo, { planKey, action: "helpful" });
    if (fb !== "ok") {
      throw new NexusError(409, "CONFLICT", {
        message: "Advisor plan could not be matched for feedback.",
      });
    }

    const target = input.target ?? "coordination";
    const h = await handoff(who, advice.recNo, planKey, target);
    if (!h) {
      throw new NexusError(409, "CONFLICT", {
        message: "Failed to generate RoadSync handoff drafts for the selected plan.",
      });
    }
    handoffOut = h;
  }

  const decidedAt = new Date();
  const decisionRecord = {
    action: input.action,
    ...(input.alternativeKey ? { alternativeKey: input.alternativeKey } : {}),
    ...(input.reasonCode ? { reasonCode: input.reasonCode } : {}),
    at: decidedAt,
    byUserId: actor.userId,
  };

  // Atomic single-write guard: second concurrent decision returns 409
  const updated = await NexusInvestigation.updateOne(
    { ...filter, decision: { $exists: false } },
    { $set: { decision: decisionRecord } },
  );

  if (updated.modifiedCount !== 1) {
    throw new NexusError(409, "CONFLICT", {
      message: "A decision has already been recorded for this investigation.",
    });
  }

  await writeAiAudit(undefined, {
    action: "nexus.decision_recorded",
    actorUserId: actor.userId,
    resourceType: "SYSTEM",
    resourceId: id,
    agencyId: actor.agencyId,
    status: input.action.toUpperCase(),
    reason: input.alternativeKey ? `${input.action}_${input.alternativeKey}` : input.action,
    requestId,
  }).catch(() => undefined);

  const decisionDto: NexusDecision = {
    action: input.action,
    ...(input.alternativeKey ? { alternativeKey: input.alternativeKey } : {}),
    ...(input.reasonCode ? { reasonCode: input.reasonCode } : {}),
    at: decidedAt.toISOString(),
    byUserId: actor.userId,
  };

  return {
    decision: decisionDto,
    ...(handoffOut ? { handoff: handoffOut } : {}),
  };
}
