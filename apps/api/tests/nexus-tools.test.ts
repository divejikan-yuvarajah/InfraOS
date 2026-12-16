import { hash } from "bcryptjs";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SystemRoleKey } from "@infraos/shared-types";

import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { Agency } from "../src/modules/agencies/models/agency.model.js";
import { COPILOT_TOOLS } from "../src/modules/ai/copilot/tool-registry.js";
import type { AuthenticatedActor, ToolRunContext } from "../src/modules/ai/copilot/copilot.types.js";
import { getAgentTool, NEXUS_TOOLS } from "../src/modules/ai/nexus/tools/nexus-tools.js";
import { signAccessToken } from "../src/modules/identity/auth/jwt.js";
import { Role } from "../src/modules/identity/models/role.model.js";
import { User } from "../src/modules/identity/models/user.model.js";
import { SYSTEM_ROLE_META, SYSTEM_ROLE_PERMISSIONS } from "../src/modules/identity/seed/system-role-permissions.js";
import { Notification } from "../src/modules/notifications/models/notification.model.js";
import { ProjectDependency } from "../src/modules/projects/models/project-dependency.model.js";
import { Project } from "../src/modules/projects/models/project.model.js";
import { Candidate } from "../src/modules/roadsync/models/candidate.model.js";
import { ConflictRecord } from "../src/modules/roadsync/models/conflict-record.model.js";
import { Recommendation } from "../src/modules/roadsync/models/recommendation.model.js";
import { Scenario } from "../src/modules/roadsync/models/scenario.model.js";
import { WorkRequest } from "../src/modules/roadsync/models/work-request.model.js";
import { clearCoreCollections, startIsolatedMongo, stopIsolatedMongo } from "./helpers/mongo-memory.js";

const waitFor = async (check: () => Promise<boolean>) => {
  for (let i = 0; i < 150 && !(await check()); i += 1) {
    await new Promise((r) => setTimeout(r, 100));
  }
};
const at = (n: number) =>
  new Date(`${new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)}T04:00:00.000Z`);

const makeCtx = (permissions: readonly string[]): ToolRunContext => ({
  requestId: "req-nexus-tools",
  provenancePool: new Set<string>(),
  permissions,
});

describe("NEXUS Phase 2 read-only authorized tools", { timeout: 240_000 }, () => {
  const app = createApp();
  let officerA!: AuthenticatedActor;
  let officerC!: AuthenticatedActor;
  let unauthActor!: AuthenticatedActor;
  let cid!: string;
  let projectAId!: string;
  let projectPreId!: string;
  let mineReqId!: string;
  let theirsReqId!: string;

  beforeAll(async () => {
    env.ACCESS_TOKEN_SECRET = "access-secret-nexus-p2-0123456789abcdef";
    env.REFRESH_TOKEN_SECRET = "refresh-secret-nexus-p2-0123456789abcdef";
    await startIsolatedMongo();
    for (const m of [WorkRequest, Candidate, Project, ProjectDependency, ConflictRecord, Notification, Scenario, Recommendation]) {
      await m.init();
    }

    for (const key of Object.keys(SYSTEM_ROLE_PERMISSIONS) as SystemRoleKey[]) {
      await Role.create({
        key,
        name: SYSTEM_ROLE_META[key].name,
        description: SYSTEM_ROLE_META[key].description,
        permissions: [...SYSTEM_ROLE_PERMISSIONS[key]],
        scopeType: SYSTEM_ROLE_META[key].scopeType,
        isSystem: true,
        isActive: true,
      });
    }

    const [agA, agB, agC] = await Promise.all(
      ["A", "B", "C"].map((c) => Agency.create({ code: `NX_AG_${c}`, name: `Nexus Agency ${c}`, type: "DEPARTMENT", status: "ACTIVE" })),
    );
    const officerRole = (await Role.findOne({ key: "AGENCY_OFFICER" }))!;
    const mkUser = async (email: string, agencyId: unknown) => {
      const user = await User.create({
        firstName: "Nimal",
        lastName: "Perera",
        email,
        passwordHash: await hash("correct-horse-battery", 4),
        roleId: officerRole._id,
        agencyId,
        status: "ACTIVE",
        emailVerified: true,
        credentialEpoch: 1,
      });
      const token = (await signAccessToken(user._id.toString(), 1)).token;
      const actor: AuthenticatedActor = {
        userId: user._id.toString(),
        roleId: officerRole._id.toString(),
        roleKey: "AGENCY_OFFICER",
        agencyId: String(agencyId),
        credentialEpoch: 1,
        permissions: [...officerRole.permissions],
      };
      return { user, token, actor };
    };

    const uA = await mkUser("nx-oa@example.com", agA!._id);
    const uC = await mkUser("nx-oc@example.com", agC!._id);
    officerA = uA.actor;
    officerC = uC.actor;
    unauthActor = { userId: "", roleKey: "", permissions: [] };

    const mkProj = (code: string, agencyId: unknown) =>
      Project.create({
        projectCode: code,
        title: `Project ${code}`,
        projectType: "ROAD",
        agencyId,
        managerId: uA.user._id,
        budget: { amountMinor: 500_000, currency: "LKR" },
        status: "APPROVED",
        physicalProgress: 20,
        financialProgress: 10,
        location: { province: "Western Province", district: "Colombo", locality: "Fort" },
        geometry: { type: "LineString", coordinates: [[79.86, 6.93], [79.87, 6.93]] },
        createdBy: uA.user._id,
      });

    const [pA, pPre, pB] = await Promise.all([
      mkProj("INF-NX-001", agA!._id),
      mkProj("INF-NX-000", agA!._id),
      mkProj("INF-NX-002", agB!._id),
    ]);
    projectAId = pA!._id.toString();
    projectPreId = pPre!._id.toString();

    await ProjectDependency.create({
      projectId: pA!._id,
      prerequisiteProjectId: pPre!._id,
      agencyId: agA!._id,
      type: "PREREQUISITE",
      createdBy: uA.user._id,
    });

    const mine = await WorkRequest.create({
      agencyId: agA!._id,
      projectId: pA!._id,
      status: "SUBMITTED",
      geometry: { type: "LineString", coordinates: [[79.86, 6.93], [79.87, 6.93]] },
      workType: "PIPELINE_INSTALLATION",
      priority: "NORMAL",
      plannedStart: at(10),
      plannedEnd: at(20),
    });
    const theirs = await WorkRequest.create({
      agencyId: agB!._id,
      projectId: pB!._id,
      status: "SUBMITTED",
      geometry: { type: "LineString", coordinates: [[79.865, 6.925], [79.865, 6.935]] },
      workType: "ELECTRIC_CABLE_WORK",
      priority: "CRITICAL",
      plannedStart: at(12),
      plannedEnd: at(18),
    });
    mineReqId = mine._id.toString();
    theirsReqId = theirs._id.toString();

    await request(app)
      .post(`/api/v1/roadsync/work-requests/${mine.id}/detection/run`)
      .set("Authorization", `Bearer ${uA.token}`)
      .send();
    await waitFor(async () => (await ConflictRecord.countDocuments({ recordType: "conflict" })) === 1);
    const rec = (await ConflictRecord.findOne({ recordType: "conflict" }).lean())!;
    cid = String(rec._id);
  }, 300_000);

  afterAll(async () => {
    for (const m of [Recommendation, Scenario, ConflictRecord, Candidate, WorkRequest, ProjectDependency, Project, Notification]) {
      await m.deleteMany({});
    }
    await clearCoreCollections();
    await stopIsolatedMongo();
  });

  it("keeps COPILOT_TOOLS catalog unchanged and registers all 6 readOnly NEXUS tools in getAgentTool", () => {
    expect(Object.keys(COPILOT_TOOLS).sort()).toEqual([
      "ask_documents",
      "get_asset_summary",
      "get_contractor_performance",
      "get_inspection_summary",
      "get_project_finance_summary",
      "get_project_milestones",
      "get_project_risk",
      "get_project_summary",
      "get_quick_facts",
      "get_roadsync_conflicts",
      "list_assets",
      "list_projects",
      "list_risky_projects",
      "search_documents",
      "search_projects",
    ]);

    const nexusNames = Object.keys(NEXUS_TOOLS).sort();
    expect(nexusNames).toEqual([
      "get_advisor_plans",
      "get_conflict_record",
      "get_conflict_schedule_analysis",
      "get_nearby_works",
      "get_project_dependencies",
      "simulate_conflict_scenario",
    ]);

    for (const name of nexusNames) {
      const t = NEXUS_TOOLS[name]!;
      expect(t.readOnly).toBe(true);
      expect(t.requires.length).toBeGreaterThan(0);
      expect(getAgentTool(name)).toBe(t);
    }
    expect(getAgentTool("list_projects")).toBe(COPILOT_TOOLS.list_projects);
  });

  it("get_conflict_record: happy path, other-agency NOT_FOUND, unauthenticated DENIED, invalid args rejected", async () => {
    const tool = NEXUS_TOOLS.get_conflict_record!;
    expect(tool.argsSchema.safeParse({ conflictId: "not-an-id" }).success).toBe(false);

    const ok = await tool.run(officerA, { conflictId: cid }, makeCtx(officerA.permissions!));
    expect(ok.status).toBe("OK");
    expect(ok.facts.length).toBeGreaterThan(0);
    expect(ok.facts.length).toBeLessThanOrEqual(15);

    const other = await tool.run(officerC, { conflictId: cid }, makeCtx(officerC.permissions!));
    expect(other.status).toBe("NOT_FOUND");

    const unauth = await tool.run(unauthActor, { conflictId: cid }, makeCtx([]));
    expect(unauth.status).toBe("DENIED");
  });

  it("get_conflict_schedule_analysis: happy path, other-agency NOT_FOUND, unauthenticated DENIED, invalid args rejected", async () => {
    const tool = NEXUS_TOOLS.get_conflict_schedule_analysis!;
    expect(tool.argsSchema.safeParse({ conflictId: "bad" }).success).toBe(false);

    const ok = await tool.run(officerA, { conflictId: cid }, makeCtx(officerA.permissions!));
    expect(ok.status).toBe("OK");
    expect(ok.facts.length).toBeLessThanOrEqual(15);
    expect(ok.facts.some((f) => f.label === "temporal_relation" && String(f.value).includes("overlapDays="))).toBe(true);

    const other = await tool.run(officerC, { conflictId: cid }, makeCtx(officerC.permissions!));
    expect(other.status).toBe("NOT_FOUND");

    const unauth = await tool.run(unauthActor, { conflictId: cid }, makeCtx([]));
    expect(unauth.status).toBe("DENIED");
  });

  it("get_nearby_works: requires exactly one id and radiusM <= 2000; happy path and cross-agency NOT_FOUND", async () => {
    const tool = NEXUS_TOOLS.get_nearby_works!;
    expect(tool.argsSchema.safeParse({}).success).toBe(false);
    expect(tool.argsSchema.safeParse({ conflictId: cid, projectId: projectAId }).success).toBe(false);
    expect(tool.argsSchema.safeParse({ conflictId: cid, radiusM: 5000 }).success).toBe(false);

    const okConflict = await tool.run(officerA, { conflictId: cid, radiusM: 500 }, makeCtx(officerA.permissions!));
    expect(okConflict.status).toBe("OK");
    expect(okConflict.facts.length).toBeLessThanOrEqual(15);

    const okProject = await tool.run(officerA, { projectId: projectAId, radiusM: 500 }, makeCtx(officerA.permissions!));
    expect(okProject.status).toBe("OK");
    expect(okProject.facts.length).toBeLessThanOrEqual(15);

    const other = await tool.run(officerC, { conflictId: cid, radiusM: 500 }, makeCtx(officerC.permissions!));
    expect(other.status).toBe("NOT_FOUND");

    const unauth = await tool.run(unauthActor, { conflictId: cid, radiusM: 500 }, makeCtx([]));
    expect(unauth.status).toBe("DENIED");
  });

  it("get_project_dependencies: happy path returns prerequisite, other-agency NOT_FOUND, unauthenticated DENIED", async () => {
    const tool = NEXUS_TOOLS.get_project_dependencies!;
    expect(tool.argsSchema.safeParse({ projectId: "bad" }).success).toBe(false);

    const ok = await tool.run(officerA, { projectId: projectAId }, makeCtx(officerA.permissions!));
    expect(ok.status).toBe("OK");
    expect(ok.facts.length).toBeLessThanOrEqual(15);
    expect(ok.facts.some((f) => String(f.value).includes("INF-NX-000") && f.ref?.id === projectPreId)).toBe(true);

    const other = await tool.run(officerC, { projectId: projectAId }, makeCtx(officerC.permissions!));
    expect(other.status).toBe("NOT_FOUND");

    const unauth = await tool.run(unauthActor, { projectId: projectAId }, makeCtx([]));
    expect(unauth.status).toBe("DENIED");
  });

  it("get_advisor_plans: happy path returns deterministic plans, other-agency NOT_FOUND, unauthenticated DENIED", async () => {
    const tool = NEXUS_TOOLS.get_advisor_plans!;
    expect(tool.argsSchema.safeParse({ conflictId: "123" }).success).toBe(false);

    const ok = await tool.run(officerA, { conflictId: cid }, makeCtx(officerA.permissions!));
    expect(ok.status).toBe("OK");
    expect(ok.facts.length).toBeGreaterThan(0);
    expect(ok.facts.length).toBeLessThanOrEqual(15);
    expect(ok.facts.some((f) => f.label === "advisor_baseline")).toBe(true);

    const other = await tool.run(officerC, { conflictId: cid }, makeCtx(officerC.permissions!));
    expect(other.status).toBe("NOT_FOUND");

    const unauth = await tool.run(unauthActor, { conflictId: cid }, makeCtx([]));
    expect(unauth.status).toBe("DENIED");
  });

  it("simulate_conflict_scenario: non-persisting (Scenario count unchanged), foreign lever is assumption + actionable=false, other-agency NOT_FOUND", async () => {
    const tool = NEXUS_TOOLS.simulate_conflict_scenario!;
    // Reject > 8 levers or empty levers
    expect(tool.argsSchema.safeParse({ conflictId: cid, levers: [] }).success).toBe(false);
    expect(
      tool.argsSchema.safeParse({
        conflictId: cid,
        levers: Array.from({ length: 9 }, () => ({ kind: "buffer", days: 5 })),
      }).success,
    ).toBe(false);

    const beforeCount = await Scenario.countDocuments({});

    // Own-agency shift lever (happy path)
    const ownSim = await tool.run(
      officerA,
      {
        conflictId: cid,
        levers: [{ kind: "shift", requestId: mineReqId, start: at(25).toISOString(), end: at(35).toISOString() }],
      },
      makeCtx(officerA.permissions!),
    );
    expect(ownSim.status).toBe("OK");
    expect(ownSim.facts.length).toBeLessThanOrEqual(15);

    // Foreign-agency shift lever (shifting AG_B's work request as AG_A officer)
    const foreignSim = await tool.run(
      officerA,
      {
        conflictId: cid,
        levers: [{ kind: "shift", requestId: theirsReqId, start: at(25).toISOString(), end: at(31).toISOString() }],
      },
      makeCtx(officerA.permissions!),
    );
    expect(foreignSim.status).toBe("OK");
    expect(foreignSim.facts.some((f) => f.label === "simulation_verdict" && String(f.value).includes("actionable=false"))).toBe(true);
    expect(foreignSim.facts.some((f) => f.label === "simulation_lever" && String(f.value).includes("assumption=true"))).toBe(true);

    // Assert NO Scenario documents were created
    const afterCount = await Scenario.countDocuments({});
    expect(afterCount).toBe(beforeCount);

    const other = await tool.run(
      officerC,
      { conflictId: cid, levers: [{ kind: "buffer", days: 3 }] },
      makeCtx(officerC.permissions!),
    );
    expect(other.status).toBe("NOT_FOUND");

    const unauth = await tool.run(
      unauthActor,
      { conflictId: cid, levers: [{ kind: "buffer", days: 3 }] },
      makeCtx([]),
    );
    expect(unauth.status).toBe("DENIED");
  });
});
