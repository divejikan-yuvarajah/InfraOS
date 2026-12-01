import { createServer, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { hash } from "bcryptjs";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { Agency } from "../src/modules/agencies/models/agency.model.js";
import { signAccessToken } from "../src/modules/identity/auth/jwt.js";
import { Role } from "../src/modules/identity/models/role.model.js";
import { User } from "../src/modules/identity/models/user.model.js";
import { SYSTEM_ROLE_PERMISSIONS } from "../src/modules/identity/seed/system-role-permissions.js";
import { CitizenIssue } from "../src/modules/issues/models/citizen-issue.model.js";
import { Notification } from "../src/modules/notifications/models/notification.model.js";
import { closeRealtime, emitToUsers, initRealtime } from "../src/modules/notifications/realtime.js";
import { Project } from "../src/modules/projects/models/project.model.js";
import { clearCoreCollections, startIsolatedMongo, stopIsolatedMongo } from "./helpers/mongo-memory.js";
import { fixtures } from "./helpers/domain-fixtures.js";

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

async function createActor(email: string, roleKey: RoleKey, agencyId: unknown) {
  const role = await ensureRole(roleKey);
  const user = await User.create({
    firstName: "Test",
    lastName: roleKey,
    email,
    passwordHash,
    roleId: role._id,
    agencyId,
    status: "ACTIVE",
    emailVerified: true,
    credentialEpoch: 0,
  });
  const { token } = await signAccessToken(user._id.toString(), user.credentialEpoch);
  return { user, token };
}

async function eioHandshake(baseUrl: string, origin: string) {
  const openRes = await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling`, {
    headers: { Origin: origin },
  });
  const text = await openRes.text();
  return { status: openRes.status, text };
}

function parseSid(openText: string): string {
  const jsonStart = openText.indexOf("{");
  const parsed = JSON.parse(openText.slice(jsonStart)) as { sid: string };
  return parsed.sid;
}

describe("Phase 6 Part D: reports, search, issues, notifications, realtime", { timeout: 60_000 }, () => {
  beforeAll(async () => {
    env.ACCESS_TOKEN_SECRET = "phase6-partd-access-secret-0123456789";
    env.REFRESH_TOKEN_SECRET = "phase6-partd-refresh-secret-0123456789";
    passwordHash = await hash("test-password-123", 4);
    await startIsolatedMongo();
  }, 300_000);

  afterAll(async () => {
    await closeRealtime();
    await stopIsolatedMongo();
  });

  beforeEach(async () => {
    await closeRealtime();
    await clearCoreCollections();
  });

  it("reports: enforces auth, role denial, validation, and happy path", async () => {
    const agency = await Agency.create({ code: "RPT_A", name: "Reports A", type: "DEPARTMENT", status: "ACTIVE" });
    const admin = await createActor("rpt-adm@test.lk", "GOV_ADMIN", agency._id);
    const citizen = await createActor("rpt-cit@test.lk", "CITIZEN", agency._id);

    expect((await request(app).get("/api/v1/reports/overview")).status).toBe(401);
    expect(
      (await request(app).get("/api/v1/reports/overview").set("Authorization", `Bearer ${citizen.token}`)).status,
    ).toBe(403);
    expect(
      (await request(app).get("/api/v1/reports/export.csv?kind=projects").set("Authorization", `Bearer ${citizen.token}`)).status,
    ).toBe(403);

    const csvOk = await request(app)
      .get("/api/v1/reports/export.csv?kind=invalid_kind")
      .set("Authorization", `Bearer ${admin.token}`);
    expect(csvOk.status).toBe(200);
    expect(csvOk.headers["content-type"]).toContain("text/csv");

    const ok = await request(app)
      .get("/api/v1/reports/overview")
      .set("Authorization", `Bearer ${admin.token}`);
    expect(ok.status).toBe(200);
    expect(ok.body.success).toBe(true);
  });

  it("search: enforces auth, validation bounds, and scoped happy path", async () => {
    const agency = await Agency.create({ code: "SR_A", name: "Search A", type: "DEPARTMENT", status: "ACTIVE" });
    const pm = await createActor("sr-pm@test.lk", "PROJECT_MANAGER", agency._id);
    await Project.create(
      fixtures.Project({
        projectCode: "INF-ROAD-0101",
        title: "GalleHarbourViaduct",
        agencyId: agency._id,
        createdBy: pm.user._id,
      }).toObject(),
    );

    expect((await request(app).get("/api/v1/search?q=Galle")).status).toBe(401);
    expect(
      (await request(app).get("/api/v1/search?q=a").set("Authorization", `Bearer ${pm.token}`)).status,
    ).toBe(400);
    expect(
      (await request(app).get(`/api/v1/search?q=${"x".repeat(101)}`).set("Authorization", `Bearer ${pm.token}`)).status,
    ).toBe(400);

    const ok = await request(app)
      .get("/api/v1/search?q=GalleHarbourViaduct")
      .set("Authorization", `Bearer ${pm.token}`);
    expect(ok.status).toBe(200);
    expect(ok.body.data.projects.length).toBe(1);
  });

  it("issues: enforces auth, role denial, validation, and happy path", async () => {
    const agency = await Agency.create({ code: "ISS_A", name: "Issues A", type: "DEPARTMENT", status: "ACTIVE" });
    const officer = await createActor("iss-off@test.lk", "AGENCY_OFFICER", agency._id);
    const contractor = await createActor("iss-con@test.lk", "CONTRACTOR", agency._id);
    const citizen = await createActor("iss-cit@test.lk", "CITIZEN", agency._id);
    const issue = await CitizenIssue.create(
      fixtures.CitizenIssue({
        citizenId: citizen.user._id,
        assignedAgency: agency._id,
        description: "Broken culvert near junction",
      }).toObject(),
    );

    expect((await request(app).get("/api/v1/issues")).status).toBe(401);
    expect(
      (await request(app).get("/api/v1/issues").set("Authorization", `Bearer ${contractor.token}`)).status,
    ).toBe(403);
    expect(
      (await request(app).get("/api/v1/issues/not-an-id").set("Authorization", `Bearer ${officer.token}`)).status,
    ).toBe(404);
    expect(
      (
        await request(app)
          .patch(`/api/v1/issues/${issue._id.toString()}/status`)
          .set("Authorization", `Bearer ${officer.token}`)
          .set("Content-Type", "application/json")
          .send({ status: "BOGUS_STATUS" })
      ).status,
    ).toBe(400);

    const ok = await request(app)
      .get(`/api/v1/issues/${issue._id.toString()}`)
      .set("Authorization", `Bearer ${officer.token}`);
    expect(ok.status).toBe(200);
    expect(ok.body.success).toBe(true);
  });

  it("notifications: enforces auth, strict user isolation, validation, and happy path", async () => {
    const agency = await Agency.create({ code: "NOT_A", name: "Notify A", type: "DEPARTMENT", status: "ACTIVE" });
    const userA = await createActor("not-a@test.lk", "AGENCY_OFFICER", agency._id);
    const userB = await createActor("not-b@test.lk", "AGENCY_OFFICER", agency._id);
    const noteA = await Notification.create(
      fixtures.Notification({
        userId: userA.user._id,
        title: "PrivateAlertForUserA",
        message: "Only user A may see this",
      }).toObject(),
    );

    expect((await request(app).get("/api/v1/notifications")).status).toBe(401);

    // User B cannot see User A's notification in list or mark it read
    const listB = await request(app)
      .get("/api/v1/notifications")
      .set("Authorization", `Bearer ${userB.token}`);
    expect(listB.status).toBe(200);
    expect(JSON.stringify(listB.body.data)).not.toContain("PrivateAlertForUserA");

    const markB = await request(app)
      .patch(`/api/v1/notifications/${noteA._id.toString()}/read`)
      .set("Authorization", `Bearer ${userB.token}`);
    expect([403, 404]).toContain(markB.status);

    // Validation
    const badId = await request(app)
      .patch("/api/v1/notifications/invalid-id/read")
      .set("Authorization", `Bearer ${userA.token}`);
    expect(badId.status).toBe(400);

    // Happy path for User A
    const countA = await request(app)
      .get("/api/v1/notifications/unread-count")
      .set("Authorization", `Bearer ${userA.token}`);
    expect(countA.status).toBe(200);
    expect(countA.body.data.count).toBe(1);

    const markA = await request(app)
      .patch(`/api/v1/notifications/${noteA._id.toString()}/read`)
      .set("Authorization", `Bearer ${userA.token}`);
    expect(markA.status).toBe(200);
  });

  it("realtime: rejects disallowed origin, rejects unauthenticated socket, isolates user rooms", async () => {
    const agency = await Agency.create({ code: "RT_A", name: "RT A", type: "DEPARTMENT", status: "ACTIVE" });
    const userA = await createActor("rt-a@test.lk", "AGENCY_OFFICER", agency._id);
    const userB = await createActor("rt-b@test.lk", "AGENCY_OFFICER", agency._id);

    const server: HttpServer = createServer();
    initRealtime(server, { allowInTest: true });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as AddressInfo).port;
    const baseUrl = `http://127.0.0.1:${port}`;
    const allowedOrigin = env.FRONTEND_ORIGIN;

    try {
      // 1. Disallowed origin rejected at Engine.IO handshake
      const badOrigin = await eioHandshake(baseUrl, "https://evil.example");
      expect(badOrigin.status).toBe(403);
      expect(badOrigin.text).toContain("ORIGIN_NOT_ALLOWED");

      // 2. Unauthenticated connection rejected by Socket.IO auth middleware
      const openUnauth = await eioHandshake(baseUrl, allowedOrigin);
      expect(openUnauth.status).toBe(200);
      const unauthSid = parseSid(openUnauth.text);
      await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${unauthSid}`, {
        method: "POST",
        headers: { Origin: allowedOrigin, "Content-Type": "text/plain;charset=UTF-8" },
        body: "40",
      });
      const unauthReply = await (
        await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${unauthSid}`, {
          headers: { Origin: allowedOrigin },
        })
      ).text();
      expect(unauthReply).toContain("AUTH_REQUIRED");

      // 3. Authenticated User A and User B connect; emitToUsers([userA]) reaches only User A
      const openA = await eioHandshake(baseUrl, allowedOrigin);
      const sidA = parseSid(openA.text);
      await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${sidA}`, {
        method: "POST",
        headers: { Origin: allowedOrigin, "Content-Type": "text/plain;charset=UTF-8" },
        body: `40${JSON.stringify({ token: userA.token })}`,
      });
      const connA = await (
        await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${sidA}`, {
          headers: { Origin: allowedOrigin },
        })
      ).text();
      expect(connA).toContain("40{");

      const openB = await eioHandshake(baseUrl, allowedOrigin);
      const sidB = parseSid(openB.text);
      await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${sidB}`, {
        method: "POST",
        headers: { Origin: allowedOrigin, "Content-Type": "text/plain;charset=UTF-8" },
        body: `40${JSON.stringify({ token: userB.token })}`,
      });
      const connB = await (
        await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${sidB}`, {
          headers: { Origin: allowedOrigin },
        })
      ).text();
      expect(connB).toContain("40{");

      // Emit to User A only and verify User A receives it while User B receives only its own event
      emitToUsers([userA.user._id.toString()], "notification:new", { secret: "ONLY_FOR_A" });
      emitToUsers([userB.user._id.toString()], "notification:new", { secret: "ONLY_FOR_B" });

      const pollA = await (
        await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${sidA}`, {
          headers: { Origin: allowedOrigin },
        })
      ).text();
      const pollB = await (
        await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${sidB}`, {
          headers: { Origin: allowedOrigin },
        })
      ).text();

      expect(pollA).toContain("ONLY_FOR_A");
      expect(pollA).not.toContain("ONLY_FOR_B");
      expect(pollB).toContain("ONLY_FOR_B");
      expect(pollB).not.toContain("ONLY_FOR_A");
    } finally {
      await closeRealtime();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
