import { hash } from "bcryptjs";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { Agency } from "../src/modules/agencies/models/agency.model.js";
import { AuditLog } from "../src/modules/audit/models/audit-log.model.js";
import { Contractor } from "../src/modules/contractors/models/contractor.model.js";
import { ProjectPayment } from "../src/modules/finance/models/project-payment.model.js";
import { signAccessToken } from "../src/modules/identity/auth/jwt.js";
import { Role } from "../src/modules/identity/models/role.model.js";
import { User } from "../src/modules/identity/models/user.model.js";
import { SYSTEM_ROLE_PERMISSIONS } from "../src/modules/identity/seed/system-role-permissions.js";
import { Inspection } from "../src/modules/inspections/models/inspection.model.js";
import { Project } from "../src/modules/projects/models/project.model.js";
import { clearCoreCollections, startIsolatedMongo, stopIsolatedMongo } from "./helpers/mongo-memory.js";
import { dates, fixtures } from "./helpers/domain-fixtures.js";

const app = createApp();
let passwordHash = "";

type RoleKey = keyof typeof SYSTEM_ROLE_PERMISSIONS;

async function ensureRole(key: RoleKey) {
  const existing = await Role.findOne({ key });
  if (existing) return existing;
  const scopeType =
    key === "SUPER_ADMIN" || key === "GOV_ADMIN"
      ? "PLATFORM"
      : key === "CONTRACTOR" || key === "CITIZEN"
        ? "OWN_RECORD"
        : "AGENCY";
  return Role.create({
    key,
    name: key,
    description: `Test role ${key}`,
    permissions: [...SYSTEM_ROLE_PERMISSIONS[key]],
    scopeType,
    isActive: true,
  });
}

async function createActor(opts: {
  email: string;
  roleKey: RoleKey;
  agencyId?: unknown;
  credentialEpoch?: number;
}) {
  const role = await ensureRole(opts.roleKey);
  const user = await User.create({
    firstName: "Test",
    lastName: opts.roleKey,
    email: opts.email,
    passwordHash,
    roleId: role._id,
    agencyId: opts.agencyId,
    status: "ACTIVE",
    emailVerified: true,
    credentialEpoch: opts.credentialEpoch ?? 0,
  });
  const { token } = await signAccessToken(
    user._id.toString(),
    user.credentialEpoch,
  );
  return { user, token };
}

function assertNoLeak(body: unknown, secretStrings: string[]) {
  const text = JSON.stringify(body ?? {});
  for (const secret of secretStrings) {
    expect(text).not.toContain(secret);
  }
}

describe("Phase 6 Part A: denial tests for handler-checked routes", { timeout: 60_000 }, () => {
  beforeAll(async () => {
    env.ACCESS_TOKEN_SECRET = "phase6-access-secret-0123456789abcdef";
    env.REFRESH_TOKEN_SECRET = "phase6-refresh-secret-0123456789abcdef";
    passwordHash = await hash("test-password-123", 4);
    await startIsolatedMongo();
  }, 300_000);

  afterAll(async () => {
    await stopIsolatedMongo();
  });

  beforeEach(async () => {
    await clearCoreCollections();
  });

  it("POST /api/v1/finance/payments/:id/cancel enforces auth, stale epoch, role, agency scope, and allows owner", async () => {
    const agencyA = await Agency.create({ code: "AG_A", name: "Agency A", type: "DEPARTMENT", status: "ACTIVE" });
    const agencyB = await Agency.create({ code: "AG_B", name: "Agency B", type: "DEPARTMENT", status: "ACTIVE" });
    const pmA = await createActor({ email: "pma@test.lk", roleKey: "PROJECT_MANAGER", agencyId: agencyA._id });
    const pmB = await createActor({ email: "pmb@test.lk", roleKey: "PROJECT_MANAGER", agencyId: agencyB._id });
    const citizen = await createActor({ email: "cit@test.lk", roleKey: "CITIZEN", agencyId: agencyA._id });
    const contractor = await Contractor.create(fixtures.Contractor({ registrationNumber: "FIN-001" }).toObject());
    const projectA = await Project.create(
      fixtures.Project({
        projectCode: "INF-ROAD-0001",
        title: "Secret Finance Bridge A",
        agencyId: agencyA._id,
        createdBy: pmA.user._id,
        managerId: pmA.user._id,
      }).toObject(),
    );
    const payment = await ProjectPayment.create(
      fixtures.ProjectPayment({
        projectId: projectA._id,
        agencyId: agencyA._id,
        contractorId: contractor._id,
        createdBy: pmA.user._id,
      }).toObject(),
    );
    const url = `/api/v1/finance/payments/${payment._id.toString()}/cancel`;
    const body = { reason: "Duplicate payment request" };

    // 1. Unauthenticated
    const rUnauth = await request(app).post(url).set("Content-Type", "application/json").send(body);
    expect(rUnauth.status).toBe(401);
    assertNoLeak(rUnauth.body, ["Secret Finance Bridge A", payment._id.toString()]);

    // 2. Wrong role
    const rWrongRole = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${citizen.token}`)
      .set("Content-Type", "application/json")
      .send(body);
    expect(rWrongRole.status).toBe(403);
    assertNoLeak(rWrongRole.body, ["Secret Finance Bridge A"]);

    // 3. Wrong agency scope
    const rWrongAgency = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${pmB.token}`)
      .set("Content-Type", "application/json")
      .send(body);
    expect([403, 404]).toContain(rWrongAgency.status);
    assertNoLeak(rWrongAgency.body, ["Secret Finance Bridge A"]);

    // 4. Stale / revoked credentialEpoch
    await User.updateOne({ _id: pmA.user._id }, { $inc: { credentialEpoch: 1 } });
    const rStale = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${pmA.token}`)
      .set("Content-Type", "application/json")
      .send(body);
    expect(rStale.status).toBe(401);
    assertNoLeak(rStale.body, ["Secret Finance Bridge A"]);

    // 5. Allowed with fresh token
    const { token: freshToken } = await signAccessToken(pmA.user._id.toString(), pmA.user.credentialEpoch + 1);
    const rOk = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${freshToken}`)
      .set("Content-Type", "application/json")
      .send(body);
    expect(rOk.status).toBe(200);
    expect(rOk.body.success).toBe(true);
  });

  it("GET /api/v1/finance/projects/:projectId/ledger enforces auth, stale epoch, role, agency scope, and allows agency PM", async () => {
    const agencyA = await Agency.create({ code: "LED_A", name: "Ledger A", type: "DEPARTMENT", status: "ACTIVE" });
    const agencyB = await Agency.create({ code: "LED_B", name: "Ledger B", type: "DEPARTMENT", status: "ACTIVE" });
    const pmA = await createActor({ email: "led-pma@test.lk", roleKey: "PROJECT_MANAGER", agencyId: agencyA._id });
    const pmB = await createActor({ email: "led-pmb@test.lk", roleKey: "PROJECT_MANAGER", agencyId: agencyB._id });
    const citizen = await createActor({ email: "led-cit@test.lk", roleKey: "CITIZEN", agencyId: agencyA._id });
    const projectA = await Project.create(
      fixtures.Project({
        projectCode: "INF-ROAD-0002",
        title: "Confidential Ledger Project",
        agencyId: agencyA._id,
        createdBy: pmA.user._id,
      }).toObject(),
    );
    const url = `/api/v1/finance/projects/${projectA._id.toString()}/ledger`;

    const rUnauth = await request(app).get(url);
    expect(rUnauth.status).toBe(401);
    assertNoLeak(rUnauth.body, ["Confidential Ledger Project", "INF-LED-A1"]);

    const rWrongRole = await request(app).get(url).set("Authorization", `Bearer ${citizen.token}`);
    expect(rWrongRole.status).toBe(403);
    assertNoLeak(rWrongRole.body, ["Confidential Ledger Project", "INF-LED-A1"]);

    const rWrongAgency = await request(app).get(url).set("Authorization", `Bearer ${pmB.token}`);
    expect([403, 404]).toContain(rWrongAgency.status);
    assertNoLeak(rWrongAgency.body, ["Confidential Ledger Project", "INF-LED-A1"]);

    await User.updateOne({ _id: pmA.user._id }, { $inc: { credentialEpoch: 1 } });
    const rStale = await request(app).get(url).set("Authorization", `Bearer ${pmA.token}`);
    expect(rStale.status).toBe(401);

    const { token: freshToken } = await signAccessToken(pmA.user._id.toString(), pmA.user.credentialEpoch + 1);
    const rOk = await request(app).get(url).set("Authorization", `Bearer ${freshToken}`);
    expect(rOk.status).toBe(200);
    expect(rOk.body.success).toBe(true);
  });

  it("POST /api/v1/inspections/:id/decision enforces auth, stale epoch, role, agency scope, and allows reviewer", async () => {
    const agencyA = await Agency.create({ code: "INS_A", name: "Insp A", type: "DEPARTMENT", status: "ACTIVE" });
    const agencyB = await Agency.create({ code: "INS_B", name: "Insp B", type: "DEPARTMENT", status: "ACTIVE" });
    const inspectorA = await createActor({ email: "insp-a@test.lk", roleKey: "INSPECTOR", agencyId: agencyA._id });
    const pmA = await createActor({ email: "ins-pma@test.lk", roleKey: "AGENCY_OFFICER", agencyId: agencyA._id });
    const pmB = await createActor({ email: "ins-pmb@test.lk", roleKey: "AGENCY_OFFICER", agencyId: agencyB._id });
    const citizen = await createActor({ email: "ins-cit@test.lk", roleKey: "CITIZEN", agencyId: agencyA._id });
    const projectA = await Project.create(
      fixtures.Project({
        projectCode: "INF-ROAD-0003",
        title: "Protected Inspection Site",
        agencyId: agencyA._id,
        createdBy: pmA.user._id,
        managerId: pmA.user._id,
      }).toObject(),
    );
    const inspection = await Inspection.create(
      fixtures.Inspection({
        projectId: projectA._id,
        agencyId: agencyA._id,
        inspectorId: inspectorA.user._id,
        status: "SUBMITTED",
        submittedAt: dates.start,
        report: {
          revision: 1,
          siteObservations: "Private site finding details",
          inspectorDeclaration: true,
          checklist: [{ key: "surface", result: "PASS" }],
        },
        submissions: [
          {
            no: 1,
            submittedBy: inspectorA.user._id,
            submittedAt: dates.start,
            reportSnapshot: {
              revision: 1,
              siteObservations: "Private site finding details",
              inspectorDeclaration: true,
              checklist: [{ key: "surface", result: "PASS" }],
            },
          },
        ],
      }).toObject(),
    );
    const url = `/api/v1/inspections/${inspection._id.toString()}/decision`;
    const body = { decision: "APPROVE", note: "Looks complete" };

    const rUnauth = await request(app).post(url).set("Content-Type", "application/json").send(body);
    expect(rUnauth.status).toBe(401);
    assertNoLeak(rUnauth.body, ["Private site finding details"]);

    const rWrongRole = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${citizen.token}`)
      .set("Content-Type", "application/json")
      .send(body);
    expect(rWrongRole.status).toBe(403);
    assertNoLeak(rWrongRole.body, ["Private site finding details"]);

    const rWrongAgency = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${pmB.token}`)
      .set("Content-Type", "application/json")
      .send(body);
    expect([403, 404]).toContain(rWrongAgency.status);
    assertNoLeak(rWrongAgency.body, ["Private site finding details"]);

    await User.updateOne({ _id: pmA.user._id }, { $inc: { credentialEpoch: 1 } });
    const rStale = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${pmA.token}`)
      .set("Content-Type", "application/json")
      .send(body);
    expect(rStale.status).toBe(401);

    const { token: freshPmA } = await signAccessToken(pmA.user._id.toString(), pmA.user.credentialEpoch + 1);
    const rOk = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${freshPmA}`)
      .set("Content-Type", "application/json")
      .send(body);
    expect(rOk.status).toBe(200);
    expect(rOk.body.success).toBe(true);
  });

  it("POST /api/v1/projects/:id/transition enforces auth, stale epoch, role, agency scope, and allows agency PM", async () => {
    const agencyA = await Agency.create({ code: "PRJ_A", name: "Proj A", type: "DEPARTMENT", status: "ACTIVE" });
    const agencyB = await Agency.create({ code: "PRJ_B", name: "Proj B", type: "DEPARTMENT", status: "ACTIVE" });
    const pmA = await createActor({ email: "prj-pma@test.lk", roleKey: "PROJECT_MANAGER", agencyId: agencyA._id });
    const pmB = await createActor({ email: "prj-pmb@test.lk", roleKey: "PROJECT_MANAGER", agencyId: agencyB._id });
    const citizen = await createActor({ email: "prj-cit@test.lk", roleKey: "CITIZEN", agencyId: agencyA._id });
    const projectA = await Project.create(
      fixtures.Project({
        projectCode: "INF-ROAD-0004",
        title: "Restricted Transition Highway",
        agencyId: agencyA._id,
        createdBy: pmA.user._id,
        managerId: pmA.user._id,
        status: "ACTIVE",
      }).toObject(),
    );
    const url = `/api/v1/projects/${projectA._id.toString()}/transition`;
    const body = { action: "HOLD", revision: 0, reason: "Monsoon weather hold" };

    const rUnauth = await request(app).post(url).set("Content-Type", "application/json").send(body);
    expect(rUnauth.status).toBe(401);
    assertNoLeak(rUnauth.body, ["Restricted Transition Highway"]);

    const rWrongRole = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${citizen.token}`)
      .set("Content-Type", "application/json")
      .send(body);
    expect(rWrongRole.status).toBe(403);
    assertNoLeak(rWrongRole.body, ["Restricted Transition Highway"]);

    const rWrongAgency = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${pmB.token}`)
      .set("Content-Type", "application/json")
      .send(body);
    expect([403, 404]).toContain(rWrongAgency.status);
    assertNoLeak(rWrongAgency.body, ["Restricted Transition Highway"]);

    await User.updateOne({ _id: pmA.user._id }, { $inc: { credentialEpoch: 1 } });
    const rStale = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${pmA.token}`)
      .set("Content-Type", "application/json")
      .send(body);
    expect(rStale.status).toBe(401);

    const { token: freshPmA } = await signAccessToken(pmA.user._id.toString(), pmA.user.credentialEpoch + 1);
    const rOk = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${freshPmA}`)
      .set("Content-Type", "application/json")
      .send(body);
    expect(rOk.status).toBe(200);
    expect(rOk.body.success).toBe(true);
  });

  it("GET /api/v1/admin/audit-logs and /governance enforce auth, stale epoch, and admin role", async () => {
    const agencyA = await Agency.create({ code: "AUD_A", name: "Audit A", type: "DEPARTMENT", status: "ACTIVE" });
    const admin = await createActor({ email: "aud-adm@test.lk", roleKey: "GOV_ADMIN", agencyId: agencyA._id });
    const pm = await createActor({ email: "aud-pm@test.lk", roleKey: "PROJECT_MANAGER", agencyId: agencyA._id });
    const officer = await createActor({ email: "aud-off@test.lk", roleKey: "AGENCY_OFFICER", agencyId: agencyA._id });
    await AuditLog.create(
      fixtures.AuditLog({
        userId: admin.user._id,
        action: "role.updated",
        resourceType: "ROLE",
        newValue: { secretNote: "SensitiveAuditMarker" },
      }).toObject(),
    );

    for (const url of ["/api/v1/admin/audit-logs", "/api/v1/admin/audit-logs/governance"]) {
      const rUnauth = await request(app).get(url);
      expect(rUnauth.status).toBe(401);
      assertNoLeak(rUnauth.body, ["SensitiveAuditMarker", "role.updated"]);

      const rPm = await request(app).get(url).set("Authorization", `Bearer ${pm.token}`);
      expect(rPm.status).toBe(403);
      assertNoLeak(rPm.body, ["SensitiveAuditMarker", "role.updated"]);

      const rOff = await request(app).get(url).set("Authorization", `Bearer ${officer.token}`);
      expect(rOff.status).toBe(403);
      assertNoLeak(rOff.body, ["SensitiveAuditMarker", "role.updated"]);
    }

    await User.updateOne({ _id: admin.user._id }, { $inc: { credentialEpoch: 1 } });
    const rStale = await request(app)
      .get("/api/v1/admin/audit-logs")
      .set("Authorization", `Bearer ${admin.token}`);
    expect(rStale.status).toBe(401);

    const { token: freshAdmin } = await signAccessToken(admin.user._id.toString(), admin.user.credentialEpoch + 1);
    const rList = await request(app)
      .get("/api/v1/admin/audit-logs")
      .set("Authorization", `Bearer ${freshAdmin}`);
    expect(rList.status).toBe(200);
    expect(rList.body.data.items.length).toBeGreaterThanOrEqual(1);

    const rGov = await request(app)
      .get("/api/v1/admin/audit-logs/governance")
      .set("Authorization", `Bearer ${freshAdmin}`);
    expect(rGov.status).toBe(200);
    expect(rGov.body.success).toBe(true);
  });

  it("GET /api/v1/search enforces auth, stale epoch, and agency scoping without leaking cross-agency projects", async () => {
    const agencyA = await Agency.create({ code: "SRC_A", name: "Search A", type: "DEPARTMENT", status: "ACTIVE" });
    const agencyB = await Agency.create({ code: "SRC_B", name: "Search B", type: "DEPARTMENT", status: "ACTIVE" });
    const pmA = await createActor({ email: "src-pma@test.lk", roleKey: "PROJECT_MANAGER", agencyId: agencyA._id });
    const pmB = await createActor({ email: "src-pmb@test.lk", roleKey: "PROJECT_MANAGER", agencyId: agencyB._id });
    const citizen = await createActor({ email: "src-cit@test.lk", roleKey: "CITIZEN", agencyId: agencyA._id });
    await Project.create(
      fixtures.Project({
        projectCode: "INF-ROAD-0005",
        title: "KandyTunnelAlpha99",
        agencyId: agencyA._id,
        createdBy: pmA.user._id,
      }).toObject(),
    );

    const url = "/api/v1/search?q=KandyTunnelAlpha99";
    const rUnauth = await request(app).get(url);
    expect(rUnauth.status).toBe(401);
    assertNoLeak(rUnauth.body, ["KandyTunnelAlpha99"]);

    const rCit = await request(app).get(url).set("Authorization", `Bearer ${citizen.token}`);
    expect([200, 403]).toContain(rCit.status);
    if (rCit.status === 200) expect(rCit.body.data.projects).toEqual([]);

    const rWrongAgency = await request(app).get(url).set("Authorization", `Bearer ${pmB.token}`);
    expect(rWrongAgency.status).toBe(200);
    expect(rWrongAgency.body.data.projects).toEqual([]);

    await User.updateOne({ _id: pmA.user._id }, { $inc: { credentialEpoch: 1 } });
    const rStale = await request(app).get(url).set("Authorization", `Bearer ${pmA.token}`);
    expect(rStale.status).toBe(401);

    const { token: freshPmA } = await signAccessToken(pmA.user._id.toString(), pmA.user.credentialEpoch + 1);
    const rOk = await request(app).get(url).set("Authorization", `Bearer ${freshPmA}`);
    expect(rOk.status).toBe(200);
    expect(JSON.stringify(rOk.body.data)).toContain("KandyTunnelAlpha99");
  });

  it("GET /api/v1/ai/about is intentionally public transparency and returns no private data", async () => {
    const rPublic = await request(app).get("/api/v1/ai/about");
    expect(rPublic.status).toBe(200);
    expect(rPublic.body.success).toBe(true);
    const bodyText = JSON.stringify(rPublic.body.data);
    expect(bodyText).not.toContain("@test.lk");
    expect(bodyText).not.toContain("passwordHash");
    expect(bodyText).not.toContain("ACCESS_TOKEN_SECRET");
    expect(bodyText).not.toContain("GEMINI_API_KEY");
  });
});
