import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { NexusInvestigation } from "../src/modules/ai/nexus/investigation.model.js";
import { AuditLog } from "../src/modules/audit/models/audit-log.model.js";
import { Notification } from "../src/modules/notifications/models/notification.model.js";
import { Project } from "../src/modules/projects/models/project.model.js";
import { adviceFor } from "../src/modules/roadsync/advisor.service.js";
import { whoIs } from "../src/modules/roadsync/conflict-record.service.js";
import { Candidate } from "../src/modules/roadsync/models/candidate.model.js";
import { ConflictRecord } from "../src/modules/roadsync/models/conflict-record.model.js";
import { CoordinationRequest } from "../src/modules/roadsync/models/coordination.model.js";
import { Recommendation } from "../src/modules/roadsync/models/recommendation.model.js";
import { Scenario } from "../src/modules/roadsync/models/scenario.model.js";
import { WorkRequest } from "../src/modules/roadsync/models/work-request.model.js";
import { contractorWorld, makeProject, useTokenSecrets, type World } from "./helpers/contractor-world.js";
import { clearCoreCollections, startIsolatedMongo, stopIsolatedMongo } from "./helpers/mongo-memory.js";

const app = createApp();
const as = (token: string) => ({
  post: (p: string, b: unknown = {}) =>
    request(app)
      .post(`/api/v1${p}`)
      .set("Authorization", `Bearer ${token}`)
      .send(b as object),
});
const at = (days: number) => new Date(Date.now() + days * 86_400_000);

describe("NEXUS Phase 7 human decision endpoint & RoadSync draft handoff", { timeout: 180_000 }, () => {
  let w: World;
  let conflictId: string;
  let planKey: string;

  beforeAll(async () => {
    useTokenSecrets();
    await startIsolatedMongo();
    await NexusInvestigation.syncIndexes();
  }, 180_000);

  afterAll(async () => {
    await stopIsolatedMongo();
  });

  beforeEach(async () => {
    w = await contractorWorld();

    const pA = await makeProject(w.child._id);
    const pB = await makeProject(w.sibling._id);

    const mine = await WorkRequest.create({
      agencyId: w.child._id,
      projectId: pA._id,
      status: "SUBMITTED",
      geometry: { type: "LineString", coordinates: [[79.86, 6.93], [79.87, 6.93]] },
      workType: "PIPELINE_INSTALLATION",
      priority: "NORMAL",
      plannedStart: at(10),
      plannedEnd: at(20),
    });
    await WorkRequest.create({
      agencyId: w.sibling._id,
      projectId: pB._id,
      status: "SUBMITTED",
      geometry: { type: "LineString", coordinates: [[79.865, 6.925], [79.865, 6.935]] },
      workType: "ELECTRIC_CABLE_WORK",
      priority: "CRITICAL",
      plannedStart: at(12),
      plannedEnd: at(18),
    });

    await as(w.officer.token).post(`/roadsync/work-requests/${mine._id.toString()}/detection/run`, {});
    const deadline = Date.now() + 8000;
    let rec = await ConflictRecord.findOne({ recordType: "conflict" }).lean();
    while (!rec && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 40));
      rec = await ConflictRecord.findOne({ recordType: "conflict" }).lean();
    }
    if (!rec) throw new Error("Conflict not created");
    conflictId = rec._id.toString();

    const officerWho = (await whoIs({
      userId: w.officer.user._id.toString(),
      roleId: String(w.officer.user.roleId),
      roleKey: "AGENCY_OFFICER",
      agencyId: w.child._id.toString(),
      credentialEpoch: 0,
    }))!;
    const advice = await adviceFor(officerWho, conflictId, { refresh: false, canWrite: true });
    if ("ok" in advice || !advice.plans.length) throw new Error("Advisor plans missing");
    planKey = advice.plans[0]!.planKey;
  });

  afterEach(async () => {
    await Promise.all([
      NexusInvestigation.deleteMany({}),
      Recommendation.deleteMany({}),
      Scenario.deleteMany({}),
      CoordinationRequest.deleteMany({}),
      ConflictRecord.deleteMany({}),
      Candidate.deleteMany({}),
      WorkRequest.deleteMany({}),
      Project.deleteMany({}),
      Notification.deleteMany({}),
      AuditLog.collection.deleteMany({}),
    ]);
    await clearCoreCollections();
  });

  async function seedInvestigation(actorId: mongoose.Types.ObjectId, agencyId: mongoose.Types.ObjectId, status = "COMPLETED") {
    return NexusInvestigation.create({
      actorId,
      agencyId,
      subject: { kind: "conflict", conflictId },
      language: "en",
      status,
      events: [],
      brief: {
        summary: "Verified conflict brief.",
        findings: [
          {
            agent: "spatial",
            text: "Overlap detected on Galle Road corridor.",
            sourceRefs: [1],
            severity: "high",
            supported: true,
          },
        ],
        alternatives: [
          {
            key: "A",
            label: "Baseline",
            scenarioSource: "current",
            metrics: { overlapDays: 6, riskBand: "high", score: 70, durationDays: null, costLkr: null },
            assumptions: ["No recorded cost basis"],
            actionable: true,
            sourceRefs: [1],
          },
          {
            key: "B",
            label: `Option B (${planKey})`,
            planKey,
            scenarioSource: "simulation",
            metrics: { overlapDays: 0, riskBand: "info", score: 0, durationDays: 7, costLkr: null },
            assumptions: ["No recorded cost basis"],
            actionable: true,
            sourceRefs: [1],
          },
        ],
        recommendation: {
          alternativeKey: "B",
          rationale: "Clears overlap.",
          sourceRefs: [1],
          openConstraints: [],
        },
        evidence: { level: "VERIFIED", unverifiedFigures: [], droppedClaims: 0 },
        sources: [
          {
            n: 1,
            type: "engine",
            recordId: conflictId,
            label: "Advisor plan",
            tool: "get_advisor_plans",
            agent: "scenario",
          },
        ],
        humanDecisionRequired: true,
      },
      usage: { inputTokens: 100, outputTokens: 50 },
      expiresAt: new Date(Date.now() + 86_400_000),
    });
  }

  it("returns 404 when a non-owner attempts to record a decision", async () => {
    const inv = await seedInvestigation(w.officer.user._id, w.child._id);
    const res = await as(w.siblingOfficer.token).post(`/nexus/investigations/${inv._id.toString()}/decision`, {
      action: "reject",
      reasonCode: "not_feasible",
    });
    expect(res.status).toBe(404);
    const reloaded = await NexusInvestigation.findById(inv._id).lean();
    expect(reloaded?.decision).toBeUndefined();
  });

  it("returns 403 and stores nothing when actor lacks roadsync.coordination.respond for advisor handoff", async () => {
    // PROJECT_MANAGER holds nexus.investigate + roadsync.conflict.read, but NOT roadsync.coordination.respond
    const inv = await seedInvestigation(w.manager.user._id, w.child._id);
    const res = await as(w.manager.token).post(`/nexus/investigations/${inv._id.toString()}/decision`, {
      action: "accept",
      alternativeKey: "B",
    });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");

    const reloaded = await NexusInvestigation.findById(inv._id).lean();
    expect(reloaded?.decision).toBeUndefined();
  });

  it("accepts an advisor-backed alternative, returns handoff drafts only (zero CoordinationRequest/Scenario created), enforces 409 on double decision, and writes audit row", async () => {
    const inv = await seedInvestigation(w.officer.user._id, w.child._id);
    const coordBefore = await CoordinationRequest.countDocuments({});
    const scenarioBefore = await Scenario.countDocuments({});

    const res = await as(w.officer.token).post(
      `/nexus/investigations/${inv._id.toString()}/decision?target=coordination`,
      {
        action: "accept",
        alternativeKey: "B",
      },
    );
    expect(res.status).toBe(200);
    expect(res.body.data.decision.action).toBe("accept");
    expect(res.body.data.decision.alternativeKey).toBe("B");
    expect(res.body.data.decision.byUserId).toBe(w.officer.user._id.toString());
    expect(res.body.data.handoff).toBeDefined();
    expect(res.body.data.handoff.target).toBe("coordination");
    expect(res.body.data.handoff.banner.planKey).toBe(planKey);
    expect(Array.isArray(res.body.data.handoff.drafts)).toBe(true);

    // Zero side-effect records created
    expect(await CoordinationRequest.countDocuments({})).toBe(coordBefore);
    expect(await Scenario.countDocuments({})).toBe(scenarioBefore);

    // Audit row present
    const audit = await AuditLog.findOne({ action: "nexus.decision_recorded" }).lean();
    expect(audit).toBeTruthy();

    // Second decision -> 409 CONFLICT
    const second = await as(w.officer.token).post(`/nexus/investigations/${inv._id.toString()}/decision`, {
      action: "defer",
    });
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe("CONFLICT");
  });

  it("rejects decision on non-terminal investigation with 409", async () => {
    const inv = await seedInvestigation(w.officer.user._id, w.child._id, "RUNNING");
    const res = await as(w.officer.token).post(`/nexus/investigations/${inv._id.toString()}/decision`, {
      action: "defer",
    });
    expect(res.status).toBe(409);
  });
});
