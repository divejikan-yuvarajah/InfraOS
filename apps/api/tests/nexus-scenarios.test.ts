import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { NexusAlternative } from "@infraos/shared-types";

import { createApp } from "../src/app.js";
import { buildAlternatives } from "../src/modules/ai/nexus/scenarios.js";
import { validateBriefOutput, type ValidatableFact } from "../src/modules/ai/nexus/validator.js";
import type { AuthenticatedActor } from "../src/modules/ai/copilot/copilot.types.js";
import { Role } from "../src/modules/identity/models/role.model.js";
import { Notification } from "../src/modules/notifications/models/notification.model.js";
import { Project } from "../src/modules/projects/models/project.model.js";
import { adviceFor } from "../src/modules/roadsync/advisor.service.js";
import { whoIs } from "../src/modules/roadsync/conflict-record.service.js";
import { Candidate } from "../src/modules/roadsync/models/candidate.model.js";
import { ConflictRecord } from "../src/modules/roadsync/models/conflict-record.model.js";
import { Recommendation } from "../src/modules/roadsync/models/recommendation.model.js";
import { Scenario } from "../src/modules/roadsync/models/scenario.model.js";
import { WorkRequest } from "../src/modules/roadsync/models/work-request.model.js";
import { simulate } from "../src/modules/roadsync/simulator.js";
import { contractorWorld, makeProject, useTokenSecrets, type World } from "./helpers/contractor-world.js";
import { clearCoreCollections, startIsolatedMongo, stopIsolatedMongo } from "./helpers/mongo-memory.js";

const app = createApp();
const at = (days: number) => new Date(Date.now() + days * 86_400_000);

describe("NEXUS Phase 7 deterministic scenarios (A/B/C) & validator constraints", { timeout: 180_000 }, () => {
  let w: World;
  let officerActor: AuthenticatedActor;
  let conflictId: string;
  let projectId: string;

  beforeAll(async () => {
    useTokenSecrets();
    await startIsolatedMongo();
    w = await contractorWorld();

    const officerRole = (await Role.findOne({ key: "AGENCY_OFFICER" }).lean())!;
    officerActor = {
      userId: w.officer.user._id.toString(),
      roleId: officerRole._id.toString(),
      roleKey: "AGENCY_OFFICER",
      agencyId: w.child._id.toString(),
      credentialEpoch: 0,
      permissions: [...officerRole.permissions],
    };

    const pA = await makeProject(w.child._id);
    const pB = await makeProject(w.sibling._id);
    projectId = pA._id.toString();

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

    await request(app)
      .post(`/api/v1/roadsync/work-requests/${mine._id.toString()}/detection/run`)
      .set("Authorization", `Bearer ${w.officer.token}`)
      .send();

    const deadline = Date.now() + 8000;
    let rec = await ConflictRecord.findOne({ recordType: "conflict" }).lean();
    while (!rec && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 40));
      rec = await ConflictRecord.findOne({ recordType: "conflict" }).lean();
    }
    if (!rec) throw new Error("Expected conflict record to be created");
    conflictId = rec._id.toString();
  }, 240_000);

  afterAll(async () => {
    for (const m of [Recommendation, Scenario, ConflictRecord, Candidate, WorkRequest, Project, Notification]) {
      await m.deleteMany({});
    }
    await clearCoreCollections();
    await stopIsolatedMongo();
  });

  it("builds A/B/C with metrics matching RoadSync advisor and simulator outputs exactly without persisting Scenario docs", async () => {
    const scenariosBefore = await Scenario.countDocuments({});

    const built = await buildAlternatives({
      actor: officerActor,
      subject: { kind: "conflict", conflictId },
      factPool: [],
      nextFactNumber: 500,
    });

    const scenariosAfter = await Scenario.countDocuments({});
    expect(scenariosAfter).toBe(scenariosBefore);

    expect(built.alternatives.length).toBeGreaterThanOrEqual(2);
    expect(built.alternatives[0]!.key).toBe("A");
    expect(built.alternatives[0]!.scenarioSource).toBe("current");
    expect(built.alternatives[0]!.metrics.costLkr).toBeNull();
    expect(built.alternatives[0]!.assumptions).toContain("No recorded cost basis");
    expect(built.alternatives[0]!.sourceRefs.length).toBeGreaterThanOrEqual(1);

    // Cross-check B and C directly against advisor + simulator
    const who = (await whoIs({
      userId: officerActor.userId,
      roleId: officerActor.roleId ?? "",
      roleKey: officerActor.roleKey ?? "",
      agencyId: officerActor.agencyId ?? "",
      credentialEpoch: 0,
    }))!;
    const advice = await adviceFor(who, conflictId, { refresh: false, canWrite: false });
    expect("ok" in advice).toBe(false);
    if ("ok" in advice) return;

    const top2 = advice.plans.slice(0, 2);
    expect(built.validPlanKeys.size).toBe(top2.length);

    for (let i = 0; i < top2.length; i++) {
      const plan = top2[i]!;
      const alt = built.alternatives[i + 1]!;
      expect(alt.planKey).toBe(plan.planKey);
      expect(built.validPlanKeys.has(plan.planKey)).toBe(true);

      const sim = await simulate(who, conflictId, plan.levers);
      expect(sim.ok).toBe(true);
      if (sim.ok) {
        expect(alt.metrics.score).toBe(sim.result.pair.after.score);
        expect(alt.metrics.riskBand).toBe(sim.result.pair.after.band);
        expect(alt.metrics.durationDays).toBe(plan.metrics.estimateDays);
        expect(alt.actionable).toBe(Boolean(sim.result.actionable) && plan.moves.every((m) => m.mine));
        if (!alt.actionable) {
          expect(alt.assumptions.some((a) => a.includes("counterpart") || a.includes("foreign"))).toBe(true);
        }
      }
      expect(alt.sourceRefs.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("populates costLkr only when an authorized finance fact is present in the fact pool", async () => {
    const built = await buildAlternatives({
      actor: officerActor,
      subject: { kind: "conflict", conflictId },
      factPool: [
        {
          n: 42,
          tool: "get_project_finance_summary",
          text: "Allocated budget LKR 12,500,000",
          deniedOrError: false,
        },
      ],
      nextFactNumber: 600,
    });

    expect(built.alternatives[0]!.metrics.costLkr).toBe(12_500_000);
    expect(built.alternatives[0]!.sourceRefs).toContain(42);
    expect(built.alternatives[0]!.assumptions).not.toContain("No recorded cost basis");
  });

  it("returns empty alternatives for project and question subjects (no fabricated alternatives)", async () => {
    const projRes = await buildAlternatives({
      actor: officerActor,
      subject: { kind: "project", projectId },
      factPool: [],
      nextFactNumber: 1,
    });
    expect(projRes.alternatives).toEqual([]);
    expect(projRes.engineFacts).toEqual([]);

    const qRes = await buildAlternatives({
      actor: officerActor,
      subject: { kind: "question", text: "What is the status?" },
      factPool: [],
      nextFactNumber: 1,
    });
    expect(qRes.alternatives).toEqual([]);
  });

  it("validator drops invented alternativeKey, unverified planKey, and non-actionable recommendations", () => {
    const facts = new Map<number, ValidatableFact>([
      [1, { n: 1, text: "Conflict score 65 high band overlap 6 days.", deniedOrError: false }],
    ]);
    const pool = new Set<string>([conflictId]);

    const alts: NexusAlternative[] = [
      {
        key: "A",
        label: "Baseline",
        scenarioSource: "current",
        metrics: { overlapDays: 6, riskBand: "high", score: 65, durationDays: null, costLkr: null },
        assumptions: ["No recorded cost basis"],
        actionable: false,
        sourceRefs: [1],
      },
      {
        key: "B",
        label: "Foreign shift",
        planKey: "abcdef123456",
        scenarioSource: "simulation",
        metrics: { overlapDays: 0, riskBand: "info", score: 0, durationDays: 7, costLkr: null },
        assumptions: ["Requires counterpart agency"],
        actionable: false,
        sourceRefs: [1],
      },
    ];

    // 1. Invented alternativeKey "C" -> null + openConstraint
    const invented = validateBriefOutput({
      findings: [{ agent: "spatial", text: "Conflict score 65 with overlap 6 days.", sourceRefs: [1] }],
      recommendation: {
        alternativeKey: "C",
        rationale: "Conflict score 65 warrants action.",
        sourceRefs: [1],
        openConstraints: [],
      },
      alternatives: alts,
      validPlanKeys: new Set(["abcdef123456"]),
      facts,
      provenancePool: pool,
    });
    expect(invented.recommendation?.alternativeKey).toBeNull();
    expect(invented.recommendation?.openConstraints.some((c) => c.includes("not present"))).toBe(true);

    // 2. PlanKey not in advisor validPlanKeys -> null + openConstraint
    const badPlanKey = validateBriefOutput({
      findings: [{ agent: "spatial", text: "Conflict score 65 with overlap 6 days.", sourceRefs: [1] }],
      recommendation: {
        alternativeKey: "B",
        rationale: "Conflict score 65 warrants action.",
        sourceRefs: [1],
        openConstraints: [],
      },
      alternatives: [{ ...alts[1]!, actionable: true }],
      validPlanKeys: new Set(["differentkey1"]),
      facts,
      provenancePool: pool,
    });
    expect(badPlanKey.recommendation?.alternativeKey).toBeNull();
    expect(badPlanKey.recommendation?.openConstraints.some((c) => c.includes("planKey"))).toBe(true);

    // 3. All alternatives non-actionable -> null + openConstraint
    const nonActionable = validateBriefOutput({
      findings: [{ agent: "spatial", text: "Conflict score 65 with overlap 6 days.", sourceRefs: [1] }],
      recommendation: {
        alternativeKey: "B",
        rationale: "Conflict score 65 warrants action.",
        sourceRefs: [1],
        openConstraints: [],
      },
      alternatives: alts,
      validPlanKeys: new Set(["abcdef123456"]),
      facts,
      provenancePool: pool,
    });
    expect(nonActionable.recommendation?.alternativeKey).toBeNull();
    expect(nonActionable.recommendation?.openConstraints.some((c) => c.includes("not directly actionable"))).toBe(true);
  });
});
