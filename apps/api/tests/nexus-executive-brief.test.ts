import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NEXUS_EXECUTIVE_SECTION_KEYS } from "@infraos/shared-types";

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

const fakeAi = vi.hoisted(() => ({
  nexusSynthesize: vi.fn(),
}));

vi.mock("../src/modules/ai/ai.config.js", () => ({ aiConfig: cfg, loadAiConfig: () => cfg }));
vi.mock("../src/modules/ai/ai-client.js", () => ({ aiClient: () => fakeAi }));

import { createApp } from "../src/app.js";
import { AiRateBucket } from "../src/modules/ai/governance/rate-bucket.model.js";
import { AiSettings } from "../src/modules/ai/governance/settings.model.js";
import { AiUsageDaily } from "../src/modules/ai/governance/usage-daily.model.js";
import { AiUsageRecord } from "../src/modules/ai/usage.model.js";
import { AuditLog } from "../src/modules/audit/models/audit-log.model.js";
import { Inspection } from "../src/modules/inspections/models/inspection.model.js";
import { Project } from "../src/modules/projects/models/project.model.js";
import { contractorWorld, makeProject, useTokenSecrets, type World } from "./helpers/contractor-world.js";
import { clearCoreCollections, startIsolatedMongo, stopIsolatedMongo } from "./helpers/mongo-memory.js";

const app = createApp();
const postExec = (token: string, body: Record<string, unknown> = {}) =>
  request(app)
    .post("/api/v1/nexus/briefs/executive")
    .set("Authorization", `Bearer ${token}`)
    .send(body);

describe("NEXUS Phase 10 Part 1 — Executive Intelligence Brief API", { timeout: 120_000 }, () => {
  let w: World;

  beforeAll(async () => {
    useTokenSecrets();
    await startIsolatedMongo();
  }, 180_000);

  afterAll(async () => {
    await stopIsolatedMongo();
  });

  beforeEach(async () => {
    w = await contractorWorld();
    fakeAi.nexusSynthesize.mockReset();
  });

  afterEach(async () => {
    await Promise.all([
      Project.deleteMany({}),
      Inspection.deleteMany({}),
      AiSettings.deleteMany({}),
      AiRateBucket.deleteMany({}),
      AiUsageDaily.deleteMany({}),
      AiUsageRecord.deleteMany({}),
      AuditLog.collection.deleteMany({}),
    ]);
    await clearCoreCollections();
  });

  it("rejects non-admin roles (AGENCY_OFFICER, PROJECT_MANAGER, CONTRACTOR, CITIZEN) with 403", async () => {
    for (const token of [w.officer.token, w.manager.token, w.contractorUser.token, w.citizen.token]) {
      const res = await postExec(token);
      expect(res.status).toBe(403);
    }
    expect(fakeAi.nexusSynthesize).not.toHaveBeenCalled();
  });

  it("returns honest empty sections with zero LLM calls when no portfolio records exist in scope", async () => {
    const res = await postExec(w.gov.token);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("INSUFFICIENT_EVIDENCE");
    expect(res.body.data.provisionalFinanceNotice).toBe(true);
    expect(res.body.data.reportedProgressDisclaimer).toBe(true);
    expect(res.body.data.sections).toHaveLength(NEXUS_EXECUTIVE_SECTION_KEYS.length);
    for (const sec of res.body.data.sections) {
      expect(sec.empty).toBe(true);
      expect(sec.claims).toEqual([]);
    }
    expect(fakeAi.nexusSynthesize).not.toHaveBeenCalled();

    const audit = await AuditLog.findOne({ action: "nexus.executive_brief_generated" }).lean();
    expect(audit).toBeTruthy();
  });

  it("scopes agency GOV_ADMIN aggregates strictly to their own agency hierarchy (never leaks unrelated ministry)", async () => {
    await makeProject(w.child._id, { projectCode: "INF-MY-001", title: "My Ministry Road", status: "DELAYED" });
    await makeProject(w.other._id, { projectCode: "INF-OTH-999", title: "Secret Other Ministry Dam", status: "DELAYED" });

    fakeAi.nexusSynthesize.mockImplementationOnce(async (req: { facts: Array<{ n: number; text: string }> }) => {
      const joined = req.facts.map((f) => f.text).join(" ");
      expect(joined).toContain("INF-MY-001");
      expect(joined).not.toContain("INF-OTH-999");
      expect(joined).not.toContain("Secret Other Ministry Dam");

      return {
        output: {
          summary: "Portfolio overview for your agency scope.",
          findings: [],
          sections: [
            {
              key: "status",
              claims: [{ text: "Portfolio total: 1 projects with 1 delayed.", sourceRefs: [1] }],
            },
          ],
          missingInfo: [],
        },
        usage: { inputTokens: 200, outputTokens: 50 },
        model: "test/chat-strong",
        promptVersion: "nexus-synthesize.v1",
      };
    });

    const res = await postExec(w.gov.token, { language: "en" });
    expect(res.status).toBe(200);
    expect(res.body.data.scope).toBe("agency");
    expect(res.body.data.status).toBe("COMPLETED");
    const statusSec = res.body.data.sections.find((s: { key: string }) => s.key === "status");
    expect(statusSec.empty).toBe(false);
    expect(statusSec.claims).toHaveLength(1);
    const conflictSec = res.body.data.sections.find((s: { key: string }) => s.key === "unresolved_conflicts");
    expect(conflictSec.empty).toBe(true);
  });

  it("drops claims containing invented figures into unverifiedFigures and marks status PARTIAL", async () => {
    await makeProject(w.child._id, { projectCode: "INF-VAL-001", title: "Colombo Drain", status: "ACTIVE" });

    fakeAi.nexusSynthesize.mockResolvedValueOnce({
      output: {
        summary: "Portfolio summary.",
        findings: [],
        sections: [
          {
            key: "status",
            claims: [
              { text: "Portfolio total: 1 projects currently active.", sourceRefs: [1] },
              { text: "Estimated savings of LKR 99.9M projected next quarter.", sourceRefs: [1] },
            ],
          },
        ],
        missingInfo: [],
      },
      usage: { inputTokens: 180, outputTokens: 60 },
      model: "test/chat-strong",
      promptVersion: "nexus-synthesize.v1",
    });

    const res = await postExec(w.superUser.token);
    expect(res.status).toBe(200);
    expect(res.body.data.scope).toBe("platform");
    expect(res.body.data.status).toBe("PARTIAL");
    expect(res.body.data.evidence.level).toBe("PARTIAL");
    expect(res.body.data.evidence.droppedClaims).toBe(1);
    expect(res.body.data.evidence.unverifiedFigures.some((f: string) => f.includes("99.9"))).toBe(true);

    const statusSec = res.body.data.sections.find((s: { key: string }) => s.key === "status");
    expect(statusSec.claims).toHaveLength(1);
    expect(statusSec.claims[0].text).not.toContain("99.9M");
  });
});
