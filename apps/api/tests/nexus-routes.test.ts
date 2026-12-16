import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { NexusEvent } from "@infraos/shared-types";

const cfg = vi.hoisted(() => ({
  baseUrl: "http://127.0.0.1:9999",
  secret: "s".repeat(40),
  configured: true,
  processingEnabled: true,
  jobConcurrency: 1,
  dailyTokenBudget: 1_000_000,
  maxTokensPerDoc: 100_000,
  embedModel: "baai/bge-m3",
  pricePerMTokensMinor: undefined as number | undefined,
  timeoutsMs: {
    health: 2000,
    extract: 5000,
    index: 5000,
    search: 5000,
    delete: 5000,
    answer: 5000,
    map: 5000,
    reduce: 5000,
    extractLlm: 5000,
    nexusPlan: 5000,
    nexusSynthesize: 5000,
    ragDecompose: 5000,
    ragGrade: 5000,
  },
  chat: {
    model: "test/chat-low",
    strongModel: "test/chat-strong",
    dailyTokenBudget: 1_000_000,
    qaMaxOutputTokens: 800,
    summaryMaxInputTokens: 200_000,
    redactContext: true,
    interactionTtlDays: 90,
    priceInputPerMMinor: 10,
    priceOutputPerMMinor: 40,
  },
  rag: {
    topK: 24,
    contextChunks: 8,
    contextMaxChars: 12_000,
    minScore: 0.45,
    perDocCap: 4,
    requestsPer10Min: 20,
  },
}));

const orchestratorMock = vi.hoisted(() => ({
  runInvestigation: vi.fn(),
}));

vi.mock("../src/modules/ai/ai.config.js", () => ({ aiConfig: cfg, loadAiConfig: () => cfg }));
vi.mock("../src/modules/ai/nexus/orchestrator.js", () => ({
  runInvestigation: orchestratorMock.runInvestigation,
}));

import { createApp } from "../src/app.js";
import { AiSettings } from "../src/modules/ai/governance/settings.model.js";
import { AiRateBucket } from "../src/modules/ai/governance/rate-bucket.model.js";
import { AiUsageDaily } from "../src/modules/ai/governance/usage-daily.model.js";
import { AiUsageRecord } from "../src/modules/ai/usage.model.js";
import { NexusInvestigation } from "../src/modules/ai/nexus/investigation.model.js";
import { appendEvents, MAX_PERSISTED_EVENTS } from "../src/modules/ai/nexus/investigation.service.js";
import { AuditLog } from "../src/modules/audit/models/audit-log.model.js";
import { ConflictRecord } from "../src/modules/roadsync/models/conflict-record.model.js";
import { WorkRequest } from "../src/modules/roadsync/models/work-request.model.js";
import { planNexusSync, syncNexusPermissions } from "../src/modules/identity/seed/sync-nexus-permissions.js";
import { contractorWorld, makeProject, useTokenSecrets, type World } from "./helpers/contractor-world.js";
import { clearCoreCollections, startIsolatedMongo, stopIsolatedMongo } from "./helpers/mongo-memory.js";

const app = createApp();
const as = (token: string) => ({
  get: (p: string) => request(app).get(`/api/v1${p}`).set("Authorization", `Bearer ${token}`),
  post: (p: string, b: unknown = {}) =>
    request(app)
      .post(`/api/v1${p}`)
      .set("Authorization", `Bearer ${token}`)
      .send(b as object),
});

function defaultOrchestratorResult() {
  return {
    status: "COMPLETED" as const,
    brief: {
      summary: "Verified investigation summary.",
      findings: [
        {
          agent: "spatial" as const,
          text: "No active overlap found.",
          sourceRefs: [1],
          severity: "info" as const,
          supported: true,
        },
      ],
      alternatives: [],
      recommendation: null,
      evidence: { level: "VERIFIED" as const, unverifiedFigures: [], droppedClaims: 0 },
      sources: [
        {
          n: 1,
          type: "record" as const,
          label: "Conflict check",
          tool: "get_roadsync_conflicts",
          agent: "spatial" as const,
        },
      ],
      humanDecisionRequired: true as const,
    },
    events: [
      {
        seq: 1,
        at: new Date().toISOString(),
        agent: "supervisor" as const,
        kind: "AGENT_START" as const,
        status: "OK" as const,
        labelKey: "nexus.supervisor.start",
        durationMs: 0,
      },
      {
        seq: 2,
        at: new Date().toISOString(),
        agent: "supervisor" as const,
        kind: "AGENT_END" as const,
        status: "OK" as const,
        labelKey: "nexus.supervisor.end",
        durationMs: 12,
      },
    ],
    usage: { inputTokens: 120, outputTokens: 45 },
    model: "test/chat-strong",
    promptVersions: { nexusSynthesize: "nexus-synthesize.v1" },
  };
}

async function waitForStatus(
  token: string,
  id: string,
  expected: string[],
  timeoutMs = 3000,
) {
  const deadline = Date.now() + timeoutMs;
  let lastBody: Record<string, unknown> | undefined;
  while (Date.now() < deadline) {
    const res = await as(token).get(`/nexus/investigations/${id}`);
    lastBody = res.body as Record<string, unknown>;
    const status = (res.body as { data?: { status?: string } })?.data?.status;
    if (status && expected.includes(status)) {
      return res;
    }
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`Timed out waiting for status ${expected.join("|")}. Last body: ${JSON.stringify(lastBody)}`);
}

describe("NEXUS Phase 6 routes, persistence, ai-gate, and audit", { timeout: 120_000 }, () => {
  let w: World;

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
    orchestratorMock.runInvestigation.mockReset();
    orchestratorMock.runInvestigation.mockResolvedValue(defaultOrchestratorResult());
  });

  afterEach(async () => {
    await clearCoreCollections();
    await Promise.all([
      NexusInvestigation.deleteMany({}),
      AiSettings.deleteMany({}),
      AiRateBucket.deleteMany({}),
      AiUsageDaily.deleteMany({}),
      AiUsageRecord.deleteMany({}),
      ConflictRecord.deleteMany({}),
      WorkRequest.deleteMany({}),
      AuditLog.collection.deleteMany({}),
    ]);
  });

  it("rejects unauthenticated requests with 401 across all NEXUS endpoints", async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    expect((await request(app).post("/api/v1/nexus/investigations").send({ kind: "question", text: "hi" })).status).toBe(401);
    expect((await request(app).get("/api/v1/nexus/investigations")).status).toBe(401);
    expect((await request(app).get(`/api/v1/nexus/investigations/${fakeId}`)).status).toBe(401);
    expect((await request(app).post(`/api/v1/nexus/investigations/${fakeId}/cancel`).send({})).status).toBe(401);
  });

  it("rejects CONTRACTOR and CITIZEN without nexus.investigate with 403", async () => {
    const contractorRes = await as(w.contractorUser.token).post("/nexus/investigations", {
      kind: "question",
      text: "Check project conflicts",
    });
    expect(contractorRes.status).toBe(403);

    const citizenRes = await as(w.citizen.token).post("/nexus/investigations", {
      kind: "question",
      text: "Check project conflicts",
    });
    expect(citizenRes.status).toBe(403);

    const contractorList = await as(w.contractorUser.token).get("/nexus/investigations");
    expect(contractorList.status).toBe(403);
  });

  it("returns 400 validation errors on invalid subjects and bad query params", async () => {
    const badKind = await as(w.officer.token).post("/nexus/investigations", { kind: "unknown" });
    expect(badKind.status).toBe(400);
    expect(badKind.body.error.code).toBe("VALIDATION_ERROR");

    const badConflictId = await as(w.officer.token).post("/nexus/investigations", {
      kind: "conflict",
      conflictId: "not-an-objectid",
    });
    expect(badConflictId.status).toBe(400);

    const emptyQuestion = await as(w.officer.token).post("/nexus/investigations", {
      kind: "question",
      text: "   ",
    });
    expect(emptyQuestion.status).toBe(400);

    const tooLongQuestion = await as(w.officer.token).post("/nexus/investigations", {
      kind: "question",
      text: "x".repeat(801),
    });
    expect(tooLongQuestion.status).toBe(400);

    const badQuery = await as(w.officer.token).get("/nexus/investigations?limit=999");
    expect(badQuery.status).toBe(400);
  });

  it("returns 404 when starting an investigation on an unreadable conflict of another agency", async () => {
    const at = (days: number) => new Date(Date.now() + days * 86_400_000);
    const p1 = await makeProject(w.sibling._id);
    const p2 = await makeProject(w.other._id);
    const wr1 = await WorkRequest.create({
      agencyId: w.sibling._id,
      projectId: p1._id,
      status: "SUBMITTED",
      geometry: { type: "LineString", coordinates: [[79.86, 6.93], [79.87, 6.93]] },
      workType: "PIPELINE_INSTALLATION",
      priority: "NORMAL",
      plannedStart: at(10),
      plannedEnd: at(20),
    });
    await WorkRequest.create({
      agencyId: w.other._id,
      projectId: p2._id,
      status: "SUBMITTED",
      geometry: { type: "LineString", coordinates: [[79.865, 6.925], [79.865, 6.935]] },
      workType: "ELECTRIC_CABLE_WORK",
      priority: "CRITICAL",
      plannedStart: at(12),
      plannedEnd: at(18),
    });

    await as(w.siblingOfficer.token).post(`/roadsync/work-requests/${wr1._id.toString()}/detection/run`, {});
    const deadline = Date.now() + 5000;
    let otherConflict = await ConflictRecord.findOne({ recordType: "conflict" }).lean();
    while (!otherConflict && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 30));
      otherConflict = await ConflictRecord.findOne({ recordType: "conflict" }).lean();
    }
    expect(otherConflict).toBeTruthy();

    // w.officer belongs to w.child — cannot read conflict between w.sibling and w.other
    const res = await as(w.officer.token).post("/nexus/investigations", {
      kind: "conflict",
      conflictId: otherConflict!._id.toString(),
    });
    expect(res.status).toBe(404);
    expect(orchestratorMock.runInvestigation).not.toHaveBeenCalled();
  });

  it("runs async investigation to COMPLETED, enforces creator-only ownership (404), and writes privacy-safe audit rows", async () => {
    const secretQuestion = "Investigate confidential Galle Road corridor conflict 998877";
    const startRes = await as(w.officer.token).post("/nexus/investigations", {
      kind: "question",
      text: secretQuestion,
    });
    expect(startRes.status).toBe(202);
    expect(startRes.body.data.status).toBe("QUEUED");
    const invId = startRes.body.data.id as string;
    expect(invId).toMatch(/^[a-f0-9]{24}$/);

    const completedRes = await waitForStatus(w.officer.token, invId, ["COMPLETED"]);
    expect(completedRes.status).toBe(200);
    expect(completedRes.body.data.brief.humanDecisionRequired).toBe(true);
    expect(completedRes.body.data.brief.summary).toBe("Verified investigation summary.");
    expect(completedRes.body.data.usage).toEqual({ inputTokens: 120, outputTokens: 45 });

    // List mine returns the investigation
    const listRes = await as(w.officer.token).get("/nexus/investigations?page=1&limit=10");
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.total).toBe(1);
    expect(listRes.body.data.items[0].id).toBe(invId);

    // Another user (even in sibling agency or super admin) gets 404 (creator-only ownership)
    const otherGet = await as(w.siblingOfficer.token).get(`/nexus/investigations/${invId}`);
    expect(otherGet.status).toBe(404);

    const otherCancel = await as(w.siblingOfficer.token).post(`/nexus/investigations/${invId}/cancel`, {});
    expect(otherCancel.status).toBe(404);

    // Audit rows written with NO question text
    const audits = await AuditLog.find({
      action: { $in: ["nexus.investigation_started", "nexus.investigation_completed"] },
    }).lean();
    expect(audits.map((a) => a.action).sort()).toEqual([
      "nexus.investigation_completed",
      "nexus.investigation_started",
    ]);
    const serializedAudits = JSON.stringify(audits);
    expect(serializedAudits).not.toContain("998877");
    expect(serializedAudits).not.toContain("confidential");
  });

  it("returns existing ai-gate error shape when NEXUS feature is disabled by policy", async () => {
    await AiSettings.create({
      scope: "PLATFORM",
      featureToggles: { nexusEnabled: false },
      version: 1,
    });

    const res = await as(w.officer.token).post("/nexus/investigations", {
      kind: "question",
      text: "Check corridor",
    });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe("FEATURE_DISABLED");
  });

  it("enforces per-user concurrency (1) with 429 AI_CONCURRENCY_EXCEEDED and releases in finally", async () => {
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    orchestratorMock.runInvestigation.mockImplementationOnce(async () => {
      await firstGate;
      return defaultOrchestratorResult();
    });

    const first = await as(w.officer.token).post("/nexus/investigations", {
      kind: "question",
      text: "First running investigation",
    });
    expect(first.status).toBe(202);

    // Second concurrent start by same user must fail with AI_CONCURRENCY_EXCEEDED (429)
    const second = await as(w.officer.token).post("/nexus/investigations", {
      kind: "question",
      text: "Second concurrent investigation",
    });
    expect(second.status).toBe(429);
    expect(second.body.error.code).toBe("AI_CONCURRENCY_EXCEEDED");

    // Release first and wait until it completes
    releaseFirst();
    await waitForStatus(w.officer.token, first.body.data.id, ["COMPLETED"]);

    // Wait a tick for finally() to release concurrency
    await new Promise((r) => setTimeout(r, 30));

    // Third start now succeeds
    const third = await as(w.officer.token).post("/nexus/investigations", {
      kind: "question",
      text: "Third investigation after completion",
    });
    expect(third.status).toBe(202);
    await waitForStatus(w.officer.token, third.body.data.id, ["COMPLETED"]);
  });

  it("transitions an in-flight investigation to CANCELLED and writes NEXUS_INVESTIGATION_CANCELLED audit", async () => {
    let seenCancel = false;
    orchestratorMock.runInvestigation.mockImplementationOnce(
      async ({ isCancelled }: { isCancelled: () => Promise<boolean> }) => {
        for (let i = 0; i < 40; i++) {
          if (await isCancelled()) {
            seenCancel = true;
            return { ...defaultOrchestratorResult(), status: "CANCELLED" as const };
          }
          await new Promise((r) => setTimeout(r, 20));
        }
        return defaultOrchestratorResult();
      },
    );

    const startRes = await as(w.officer.token).post("/nexus/investigations", {
      kind: "question",
      text: "Long running query",
    });
    expect(startRes.status).toBe(202);
    const invId = startRes.body.data.id as string;

    const cancelRes = await as(w.officer.token).post(`/nexus/investigations/${invId}/cancel`, {});
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe("CANCELLED");
    expect(cancelRes.body.data.cancelled).toBe(true);

    const finalRes = await waitForStatus(w.officer.token, invId, ["CANCELLED"]);
    expect(finalRes.body.data.status).toBe("CANCELLED");
    expect(seenCancel).toBe(true);

    const cancelAudit = await AuditLog.findOne({ action: "nexus.investigation_cancelled" }).lean();
    expect(cancelAudit).toBeTruthy();
  });

  it("caps persisted events strictly at 200", async () => {
    const doc = await NexusInvestigation.create({
      actorId: w.officer.user._id,
      agencyId: w.child._id,
      subject: { kind: "question", text: "Cap test" },
      language: "en",
      status: "RUNNING",
      events: [],
      usage: { inputTokens: 0, outputTokens: 0 },
      expiresAt: new Date(Date.now() + 86_400_000),
    });

    const batch: NexusEvent[] = Array.from({ length: 250 }, (_, idx) => ({
      seq: idx + 1,
      at: new Date().toISOString(),
      agent: "spatial",
      kind: "TOOL_CALL",
      tool: "get_roadsync_conflicts",
      status: "OK",
      labelKey: "nexus.tool.call",
      durationMs: 5,
      factCount: 1,
    }));

    await appendEvents(doc._id.toString(), batch);
    const reloaded = await NexusInvestigation.findById(doc._id).lean();
    expect(reloaded?.events.length).toBe(MAX_PERSISTED_EVENTS);
    expect(MAX_PERSISTED_EVENTS).toBe(200);
  });

  it("planNexusSync and syncNexusPermissions are additive, idempotent, and never grant to CONTRACTOR/CITIZEN", async () => {
    const plan = planNexusSync("AGENCY_OFFICER", ["project.read"]);
    expect(plan.add).toEqual(["nexus.investigate"]);

    const contractorPlan = planNexusSync("CONTRACTOR", ["project.read"]);
    expect(contractorPlan.add).toEqual([]);

    const citizenPlan = planNexusSync("CITIZEN", ["project.read"]);
    expect(citizenPlan.add).toEqual([]);

    const dryRun = await syncNexusPermissions(false);
    expect(dryRun.every((r) => r.applied === false)).toBe(true);
  });
});
