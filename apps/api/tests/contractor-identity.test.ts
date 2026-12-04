import { hash } from "bcryptjs";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { Agency } from "../src/modules/agencies/models/agency.model.js";
import { AuditLog } from "../src/modules/audit/models/audit-log.model.js";
import { ProjectPayment } from "../src/modules/finance/models/project-payment.model.js";
import { ContractorAssignment } from "../src/modules/contractors/models/contractor-assignment.model.js";
import { Contractor } from "../src/modules/contractors/models/contractor.model.js";
import { migrateContractorUserLinks, rollbackContractorUserLinks, verifyContractorUserLinks } from "../src/modules/contractors/contractor-user-link.migration.js";
import { signAccessToken } from "../src/modules/identity/auth/jwt.js";
import type { AuthenticatedActor } from "../src/modules/identity/auth/require-authenticated.js";
import { adminUserAssignmentSchema, adminUserContractorLinkSchema } from "../src/modules/identity/admin-users/admin-user.schema.js";
import { listProjects, readProject } from "../src/modules/identity/authorization/resource-scope.js";
import { Role } from "../src/modules/identity/models/role.model.js";
import { User } from "../src/modules/identity/models/user.model.js";
import { staffProvisionSchema } from "../src/modules/identity/registration.schema.js";
import { SYSTEM_ROLE_META, SYSTEM_ROLE_PERMISSIONS } from "../src/modules/identity/seed/system-role-permissions.js";
import { Milestone } from "../src/modules/projects/models/milestone.model.js";
import { Project } from "../src/modules/projects/models/project.model.js";
import { clearCoreCollections, startIsolatedMongo, stopIsolatedMongo } from "./helpers/mongo-memory.js";
import type { SystemRoleKey } from "@infraos/shared-types";

const app = createApp();
type Id = mongoose.Types.ObjectId;

async function seedRoles() {
  for (const key of Object.keys(SYSTEM_ROLE_PERMISSIONS) as SystemRoleKey[]) {
    await Role.create({ key, name: SYSTEM_ROLE_META[key].name, description: SYSTEM_ROLE_META[key].description, permissions: [...SYSTEM_ROLE_PERMISSIONS[key]], scopeType: SYSTEM_ROLE_META[key].scopeType, isSystem: true, isActive: true });
  }
}

async function person(email: string, roleKey: SystemRoleKey, agencyId: Id, extra: Record<string, unknown> = {}) {
  const role = await Role.findOne({ key: roleKey });
  if (!role) throw new Error("missing role");
  const user = await User.create({ firstName: "Test", lastName: roleKey, email, passwordHash: await hash("correct-horse-battery", 4), roleId: role._id, agencyId, status: "ACTIVE", emailVerified: true, credentialEpoch: 1, ...extra });
  const token = (await signAccessToken(user._id.toString(), 1)).token;
  const actor: AuthenticatedActor = { userId: user._id.toString(), roleId: role._id.toString(), roleKey, agencyId: agencyId.toString(), credentialEpoch: 1 };
  return { user, token, actor };
}

async function freshToken(userId: Id) {
  const u = await User.findById(userId);
  return (await signAccessToken(userId.toString(), u?.credentialEpoch ?? 0)).token;
}

type World = Awaited<ReturnType<typeof buildWorld>>;
async function buildWorld() {
  await seedRoles();
  const agencyA = await Agency.create({ code: "RDA_T", name: "Roads Test", type: "MINISTRY", status: "ACTIVE" });
  const agencyB = await Agency.create({ code: "WATER_T", name: "Water Test", type: "MINISTRY", status: "ACTIVE" });
  const sup = await person("super@t.example", "SUPER_ADMIN", agencyA._id);
  const govA = await person("gova@t.example", "GOV_ADMIN", agencyA._id);
  const govB = await person("govb@t.example", "GOV_ADMIN", agencyB._id);
  const pm = await person("pm@t.example", "PROJECT_MANAGER", agencyA._id);
  const officer = await person("officer@t.example", "AGENCY_OFFICER", agencyA._id);
  const inspector = await person("insp@t.example", "INSPECTOR", agencyA._id);
  const alpha1 = await person("alpha1@t.example", "CONTRACTOR", agencyA._id);
  const alpha2 = await person("alpha2@t.example", "CONTRACTOR", agencyA._id);
  const beta1 = await person("beta1@t.example", "CONTRACTOR", agencyB._id);
  const unlinked = await person("unlinked@t.example", "CONTRACTOR", agencyA._id);
  const alpha = await Contractor.create({ name: "Alpha Works", registrationNumber: "T/ALPHA", registeredByAgencyId: agencyA._id, status: "ACTIVE" });
  const beta = await Contractor.create({ name: "Beta Works", registrationNumber: "T/BETA", registeredByAgencyId: agencyB._id, status: "ACTIVE" });
  const delta = await Contractor.create({ name: "Delta Works", registrationNumber: "T/DELTA", registeredByAgencyId: agencyA._id, status: "SUSPENDED" });
  const unowned = await Contractor.create({ name: "Legacy Works", registrationNumber: "T/LEGACY", status: "ACTIVE" });
  const mk = (code: string, agencyId: Id, status = "ACTIVE") => Project.create({ projectCode: code, title: code, projectType: "ROAD", agencyId, managerId: pm.user._id, budget: { amountMinor: 1000, currency: "LKR" }, status, physicalProgress: 10, financialProgress: 0, createdBy: pm.user._id });
  const p1 = await mk("INF-CT-1", agencyA._id);
  const p2 = await mk("INF-CT-2", agencyA._id, "COMPLETED");
  const p3 = await mk("INF-CT-3", agencyB._id);
  const p4 = await mk("INF-CT-4", agencyA._id);
  const assign = (project: { _id: Id; agencyId: Id }, contractor: { _id: Id }, status: "ACTIVE" | "ENDED") =>
    ContractorAssignment.create({ projectId: project._id, contractorId: contractor._id, agencyId: project.agencyId, role: "PRIMARY", status, startDate: new Date("2026-01-01"), ...(status === "ENDED" ? { endDate: new Date("2026-02-01"), endReason: "done" } : {}), assignedBy: pm.user._id });
  const a1 = await assign(p1, alpha, "ACTIVE");
  await assign(p2, alpha, "ENDED");
  await assign(p3, beta, "ACTIVE");
  await Milestone.create({ projectId: p1._id, title: "Overdue", status: "IN_PROGRESS", progress: 5, plannedStart: new Date("2026-01-01"), plannedEnd: new Date("2026-02-01") });
  await Milestone.create({ projectId: p1._id, title: "Later", status: "NOT_STARTED", progress: 0, plannedStart: new Date("2099-01-01"), plannedEnd: new Date("2099-02-01") });
  await Milestone.create({ projectId: p3._id, title: "Beta only", status: "NOT_STARTED", progress: 0, plannedStart: new Date("2099-01-01"), plannedEnd: new Date("2099-02-01") });
  return { agencyA, agencyB, sup, govA, govB, pm, officer, inspector, alpha1, alpha2, beta1, unlinked, alpha, beta, delta, unowned, p1, p2, p3, p4, a1 };
}

describe("contractor identity integration", { timeout: 180_000 }, () => {
  let w: World;
  beforeAll(async () => {
    env.ACCESS_TOKEN_SECRET = "access-secret-contractor-0123456789abcdef";
    env.REFRESH_TOKEN_SECRET = "refresh-secret-contractor-0123456789abcdef";
    await startIsolatedMongo();
  }, 300_000);
  beforeEach(async () => { w = await buildWorld(); });
  afterEach(async () => {
    await ProjectPayment.deleteMany({});
    await AuditLog.collection.deleteMany({});
    await Milestone.deleteMany({});
    await ContractorAssignment.deleteMany({});
    await Project.deleteMany({});
    await Contractor.deleteMany({});
    await clearCoreCollections();
  });
  afterAll(async () => { await stopIsolatedMongo(); });

  const link = (token: string, target: { user: { _id: Id } }, contractorId: string | null, revision?: number, reason = "Verified membership (test)") =>
    User.findById(target.user._id).then((u) =>
      request(app).post(`/api/v1/admin/users/${target.user._id}/contractor`).set("Authorization", `Bearer ${token}`).send({ revision: revision ?? u?.__v ?? 0, contractorId, reason }));
  const workspace = (token: string) => request(app).get("/api/v1/contractors/me/workspace").set("Authorization", `Bearer ${token}`);

  it("unlinked contractor accounts fail closed: no workspace data and no readable projects", async () => {
    const res = await workspace(w.unlinked.token);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ linked: false, reason: "unlinked" });
    const list = await listProjects(w.unlinked.actor, {});
    expect(list.ok && list.data.total).toBe(0);
    expect((await readProject(w.unlinked.actor, w.p1._id.toString())).ok).toBe(false);
  });

  it("valid membership exposes only that organisation's assigned projects, and ended assignments stay readable as history", async () => {
    expect((await link(w.govA.token, w.alpha1, w.alpha._id.toString())).status).toBe(200);
    const token = await freshToken(w.alpha1.user._id);
    const res = await workspace(token);
    expect(res.status).toBe(200);
    const data = res.body.data;
    expect(data.linked).toBe(true);
    expect(data.organisation.name).toBe("Alpha Works");
    expect(data.projects.map((p: { projectCode: string }) => p.projectCode).sort()).toEqual(["INF-CT-1", "INF-CT-2"]);
    expect(data.counts.activeAssignments).toBe(1);
    expect(data.milestones.overdue).toBe(1);
    expect(data.milestones.open).toBe(2);
    expect(JSON.stringify(data)).not.toContain("INF-CT-3");
    expect(JSON.stringify(data)).not.toContain("INF-CT-4");
    expect(JSON.stringify(data)).not.toContain("Beta only");
    expect(data.finance).toEqual({
      available: true,
      provisionalDisclosure: true,
      currency: "LKR",
      totalPaidMinor: 0,
      totalApprovedUnpaidMinor: 0,
      totalPendingMinor: 0,
      countsByStatus: {},
      items: [],
    });
    const list = await listProjects(w.alpha1.actor, {});
    expect(list.ok && list.data.projects.map((p) => p.title).sort()).toEqual(["INF-CT-1", "INF-CT-2"]);
    expect((await readProject(w.alpha1.actor, w.p1._id.toString())).ok).toBe(true);
  });

  it("supports multiple users in one organisation and counts members", async () => {
    await link(w.govA.token, w.alpha1, w.alpha._id.toString());
    await link(w.govA.token, w.alpha2, w.alpha._id.toString());
    const a = (await workspace(await freshToken(w.alpha1.user._id))).body.data;
    const b = (await workspace(await freshToken(w.alpha2.user._id))).body.data;
    expect(a.organisation.id).toBe(b.organisation.id);
    expect(a.organisation.memberCount).toBe(2);
    expect(b.projects).toHaveLength(2);
  });

  it("denies cross-contractor project access in both directions", async () => {
    await link(w.govA.token, w.alpha1, w.alpha._id.toString());
    await link(w.govB.token, w.beta1, w.beta._id.toString());
    expect((await readProject(w.alpha1.actor, w.p3._id.toString())).ok).toBe(false);
    expect((await readProject(w.alpha1.actor, w.p4._id.toString())).ok).toBe(false);
    expect((await readProject(w.beta1.actor, w.p1._id.toString())).ok).toBe(false);
    const beta = (await workspace(await freshToken(w.beta1.user._id))).body.data;
    expect(beta.projects.map((p: { projectCode: string }) => p.projectCode)).toEqual(["INF-CT-3"]);
    expect(JSON.stringify(beta)).not.toContain("INF-CT-1");
  });

  it("rejects unauthorized relationship assignment and modification at the API boundary", async () => {
    for (const who of [w.pm, w.officer, w.inspector, w.unlinked, w.alpha1]) {
      const res = await link(who.token, w.alpha2, w.alpha._id.toString());
      expect(res.status, `role ${who.actor.roleKey}`).toBe(403);
    }
    expect((await User.findById(w.alpha2.user._id))?.contractorId ?? null).toBeNull();
    // Self-assignment by the contractor account itself is refused too.
    expect((await link(w.alpha1.token, w.alpha1, w.alpha._id.toString())).status).toBe(403);
    // Unauthenticated.
    expect((await request(app).post(`/api/v1/admin/users/${w.alpha1.user._id}/contractor`).send({ revision: 0, contractorId: null, reason: "no auth here" })).status).toBe(401);
    // Modification of an existing link by an unauthorized role.
    await link(w.govA.token, w.alpha1, w.alpha._id.toString());
    expect((await link(w.pm.token, w.alpha1, null)).status).toBe(403);
    expect(String((await User.findById(w.alpha1.user._id))?.contractorId)).toBe(w.alpha._id.toString());
  });

  it("enforces agency, organisation lifecycle and role validity when linking", async () => {
    // GOV_ADMIN of another agency cannot even see the account.
    expect((await link(w.govB.token, w.alpha1, w.alpha._id.toString())).status).toBe(404);
    // Organisation registered by another agency is invisible to this agency.
    expect((await link(w.govA.token, w.alpha1, w.beta._id.toString())).status).toBe(404);
    // Suspended organisation cannot receive members.
    expect((await link(w.govA.token, w.alpha1, w.delta._id.toString())).status).toBe(409);
    // Legacy unowned organisation: only SUPER_ADMIN.
    expect((await link(w.govA.token, w.alpha1, w.unowned._id.toString())).status).toBe(404);
    expect((await link(w.sup.token, w.alpha1, w.unowned._id.toString())).status).toBe(200);
    await link(w.sup.token, w.alpha1, null);
    // Non-contractor accounts cannot be linked.
    expect((await link(w.govA.token, w.pm, w.alpha._id.toString())).status).toBe(409);
    // Unknown organisation, malformed id, missing reason, stale revision.
    expect((await link(w.govA.token, w.alpha1, new mongoose.Types.ObjectId().toString())).status).toBe(404);
    expect((await link(w.govA.token, w.alpha1, "not-an-id")).status).toBe(400);
    expect((await link(w.govA.token, w.alpha1, w.alpha._id.toString(), undefined, "")).status).toBe(400);
    expect((await link(w.govA.token, w.alpha1, w.alpha._id.toString(), 999)).status).toBe(409);
    expect((await User.findById(w.alpha1.user._id))?.contractorId ?? null).toBeNull();
  });

  it("records audit history, ends stale sessions, and is idempotent", async () => {
    const before = (await User.findById(w.alpha1.user._id))?.credentialEpoch ?? 0;
    const first = await link(w.govA.token, w.alpha1, w.alpha._id.toString());
    expect(first.status).toBe(200);
    expect(first.body.data.user.contractorName).toBe("Alpha Works");
    expect((await User.findById(w.alpha1.user._id))?.credentialEpoch).toBe(before + 1);
    // The pre-change token is now stale and must not authorize anything.
    expect((await workspace(w.alpha1.token)).status).toBe(401);
    const audit = await AuditLog.find({ resourceId: w.alpha1.user._id, action: "identity.user.contractor_linked" }).select("+newValue +oldValue");
    expect(audit).toHaveLength(1);
    expect(String(audit[0]!.newValue?.contractorId)).toBe(w.alpha._id.toString());
    // Re-applying the same link changes nothing and writes no second audit row.
    const again = await link(w.govA.token, w.alpha1, w.alpha._id.toString());
    expect(again.status).toBe(200);
    expect(await AuditLog.countDocuments({ resourceId: w.alpha1.user._id, action: "identity.user.contractor_linked" })).toBe(1);
    const removed = await link(w.govA.token, w.alpha1, null, undefined, "Left the organisation (test)");
    expect(removed.status).toBe(200);
    expect(await AuditLog.countDocuments({ resourceId: w.alpha1.user._id, action: "identity.user.contractor_unlinked" })).toBe(1);
    expect((await workspace(await freshToken(w.alpha1.user._id))).body.data).toEqual({ linked: false, reason: "unlinked" });
  });

  it("re-evaluates scope on every request: inactive organisation, ended assignment, deleted link", async () => {
    await link(w.govA.token, w.alpha1, w.alpha._id.toString());
    const token = await freshToken(w.alpha1.user._id);
    // Assignment removal takes effect immediately.
    await ContractorAssignment.updateOne({ _id: w.a1._id }, { $set: { status: "TERMINATED", endReason: "terminated (test)", endDate: new Date("2026-03-01") } });
    expect((await workspace(token)).body.data.projects.map((p: { projectCode: string }) => p.projectCode)).toEqual(["INF-CT-2"]);
    expect((await readProject(w.alpha1.actor, w.p1._id.toString())).ok).toBe(false);
    // Suspended organisation: denied without a new token.
    await Contractor.updateOne({ _id: w.alpha._id }, { $set: { status: "SUSPENDED" } });
    expect((await workspace(token)).body.data).toEqual({ linked: false, reason: "inactive_organisation" });
    expect((await readProject(w.alpha1.actor, w.p2._id.toString())).ok).toBe(false);
    await Contractor.updateOne({ _id: w.alpha._id }, { $set: { status: "ACTIVE" } });
    expect((await workspace(token)).body.data.linked).toBe(true);
    // Dangling relationship (organisation deleted) is invalid and fails closed.
    await Contractor.deleteOne({ _id: w.alpha._id });
    expect((await workspace(token)).body.data).toEqual({ linked: false, reason: "invalid_link" });
  });

  it("denies the workspace endpoint to every non-contractor role", async () => {
    for (const who of [w.sup, w.govA, w.pm, w.officer, w.inspector]) {
      expect((await workspace(who.token)).status, who.actor.roleKey).toBe(403);
    }
    expect((await request(app).get("/api/v1/contractors/me/workspace")).status).toBe(401);
  });

  it("does not grant general finance access to contractor accounts, and scopes contractor.payment.read strictly to own records", async () => {
    await link(w.govA.token, w.alpha1, w.alpha._id.toString());
    await link(w.govB.token, w.beta1, w.beta._id.toString());
    const alphaToken = await freshToken(w.alpha1.user._id);
    const betaToken = await freshToken(w.beta1.user._id);
    expect((await request(app).get("/api/v1/finance/payments").set("Authorization", `Bearer ${alphaToken}`)).status).toBe(403);
    expect((await request(app).get("/api/v1/finance/summary").set("Authorization", `Bearer ${alphaToken}`)).status).toBe(403);
    expect((await request(app).get("/api/v1/finance/expenses").set("Authorization", `Bearer ${alphaToken}`)).status).toBe(403);
    expect(SYSTEM_ROLE_PERMISSIONS.CONTRACTOR.filter((p) => p.startsWith("finance."))).toEqual([]);

    await ProjectPayment.create({
      paymentNo: "PAY-T-ALPHA-1",
      projectId: w.p1._id,
      agencyId: w.agencyA._id,
      contractorId: w.alpha._id,
      amount: { amountMinor: 250_000_00, currency: "LKR" },
      paymentType: "INTERIM",
      status: "PAID",
      invoiceReference: "INV-ALPHA-1",
      date: new Date("2026-03-01T00:00:00.000Z"),
      paidAt: new Date("2026-03-05T00:00:00.000Z"),
      paymentReference: "CHQ-ALPHA-1",
      decisionNote: "INTERNAL CONFIDENTIAL NOTE",
      createdBy: w.pm.user._id,
      approvedBy: w.govA.user._id,
      paidBy: w.govA.user._id,
      dupActive: true,
    });
    await ProjectPayment.create({
      paymentNo: "PAY-T-BETA-1",
      projectId: w.p3._id,
      agencyId: w.agencyB._id,
      contractorId: w.beta._id,
      amount: { amountMinor: 999_000_00, currency: "LKR" },
      paymentType: "ADVANCE",
      status: "APPROVED",
      invoiceReference: "INV-BETA-1",
      date: new Date("2026-03-02T00:00:00.000Z"),
      createdBy: w.govB.user._id,
      dupActive: true,
    });

    const aRes = await workspace(alphaToken);
    expect(aRes.status).toBe(200);
    expect(aRes.body.data.finance.available).toBe(true);
    expect(aRes.body.data.finance.totalPaidMinor).toBe(250_000_00);
    expect(aRes.body.data.finance.items).toHaveLength(1);
    expect(aRes.body.data.finance.items[0].paymentNo).toBe("PAY-T-ALPHA-1");
    expect(aRes.body.data.finance.items[0]).not.toHaveProperty("decisionNote");
    expect(aRes.body.data.finance.items[0]).not.toHaveProperty("createdBy");
    expect(aRes.body.data.finance.items[0]).not.toHaveProperty("approvedBy");
    expect(aRes.body.data.finance.items[0]).not.toHaveProperty("paidBy");
    expect(aRes.body.data.finance.items[0]).not.toHaveProperty("agencyId");

    const bRes = await workspace(betaToken);
    expect(bRes.status).toBe(200);
    expect(bRes.body.data.finance.items.map((x: { paymentNo: string }) => x.paymentNo)).toEqual(["PAY-T-BETA-1"]);
  });

  it("cannot be set through registration, provisioning or role-assignment payloads", () => {
    const base = { firstName: "A", lastName: "B", email: "x@y.example", roleKey: "CONTRACTOR", agencyCode: "RDA_T", password: "correct-horse-battery" };
    expect(staffProvisionSchema.safeParse({ ...base, contractorId: w.alpha._id.toString() }).success).toBe(false);
    expect(adminUserAssignmentSchema.safeParse({ revision: 0, roleKey: "CONTRACTOR", contractorId: w.alpha._id.toString() }).success).toBe(false);
    expect(adminUserContractorLinkSchema.safeParse({ revision: 0, contractorId: w.alpha._id.toString(), reason: "ok reason", email: "x@y.example" }).success).toBe(false);
  });

  it("migration is dry-run first, idempotent, verified-mapping only, and reversible", async () => {
    const mapping = [
      { userEmail: "alpha1@t.example", contractorRegistrationNumber: "T/ALPHA", reason: "Verified by owner" },
      { userEmail: "alpha2@t.example", contractorRegistrationNumber: "T/ALPHA", reason: "Verified by owner" },
      { userEmail: "beta1@t.example", contractorRegistrationNumber: "T/ALPHA", reason: "Wrong agency (must be skipped)" },
      { userEmail: "pm@t.example", contractorRegistrationNumber: "T/ALPHA", reason: "Not a contractor (must be skipped)" },
      { userEmail: "unlinked@t.example", contractorRegistrationNumber: "T/DELTA", reason: "Suspended organisation (skip)" },
      { userEmail: "ghost@t.example", contractorRegistrationNumber: "T/ALPHA", reason: "Unknown user (skip)" },
    ];
    const dry = await migrateContractorUserLinks(mapping, false);
    expect(dry.counts).toMatchObject({ would_link: 2, skipped: 4 });
    expect(await User.countDocuments({ contractorId: { $ne: null } })).toBe(0);
    const reasons = Object.fromEntries(dry.rows.map((r) => [r.userEmail, r.reason ?? r.outcome]));
    expect(reasons["beta1@t.example"]).toBe("agency_mismatch");
    expect(reasons["pm@t.example"]).toBe("not_contractor_role");
    expect(reasons["unlinked@t.example"]).toBe("contractor_inactive");
    expect(reasons["ghost@t.example"]).toBe("user_not_found");
    const run = await migrateContractorUserLinks(mapping, true);
    expect(run.counts).toMatchObject({ linked: 2, skipped: 4 });
    expect(await User.countDocuments({ contractorId: w.alpha._id })).toBe(2);
    expect(await AuditLog.countDocuments({ action: "identity.user.contractor_linked" })).toBe(2);
    const rerun = await migrateContractorUserLinks(mapping, true);
    expect(rerun.counts).toMatchObject({ already_linked: 2, skipped: 4 });
    expect(await AuditLog.countDocuments({ action: "identity.user.contractor_linked" })).toBe(2);
    expect((await verifyContractorUserLinks()).ok).toBe(true);
    // A different existing link is never overwritten by the migration.
    const conflict = await migrateContractorUserLinks([{ userEmail: "alpha1@t.example", contractorRegistrationNumber: "T/BETA", reason: "Attempt to move" }], true);
    expect(conflict.rows[0]!.reason).toBe("agency_mismatch");
    const rb = await rollbackContractorUserLinks(["alpha1@t.example", "alpha2@t.example"], true);
    expect(rb.unlinked).toHaveLength(2);
    expect(await User.countDocuments({ contractorId: { $ne: null } })).toBe(0);
    expect(await AuditLog.countDocuments({ action: "identity.user.contractor_unlinked" })).toBe(2);
  });

  it("integrity verification reports invalid stored relationships", async () => {
    await User.collection.updateOne({ _id: w.pm.user._id }, { $set: { contractorId: w.alpha._id } });
    await User.collection.updateOne({ _id: w.alpha2.user._id }, { $set: { contractorId: new mongoose.Types.ObjectId() } });
    await User.collection.updateOne({ _id: w.alpha1.user._id }, { $set: { contractorId: w.delta._id } });
    const report = await verifyContractorUserLinks();
    expect(report.ok).toBe(false);
    expect(report.problems.map((p) => p.problem).sort()).toEqual(["contractor_inactive", "contractor_missing", "not_contractor_role"]);
    // Each of those relationships is also denied at runtime.
    expect((await workspace(await freshToken(w.alpha1.user._id))).body.data.linked).toBe(false);
    expect((await workspace(await freshToken(w.alpha2.user._id))).body.data.reason).toBe("invalid_link");
  });
});
