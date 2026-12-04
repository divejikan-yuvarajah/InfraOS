import mongoose from "mongoose";

import { AuditLog } from "../audit/models/audit-log.model.js";
import { Role } from "../identity/models/role.model.js";
import { User } from "../identity/models/user.model.js";
import { Contractor } from "./models/contractor.model.js";

/**
 * Idempotent, dry-run-first migration that links CONTRACTOR-role accounts to contractor organisations from a VERIFIED mapping.
 *
 * Rules (enforced per row, never inferred):
 *  - The mapping is explicit input (user email -> contractor registration number + reason). Nothing is matched by name or email similarity.
 *  - The user must exist, hold the CONTRACTOR role and not be DISABLED.
 *  - The contractor must exist, be ACTIVE and not archived, and be registered by the user's own agency (legacy unowned organisations are skipped).
 *  - A user already linked to a DIFFERENT contractor is reported as a conflict and left unchanged (changes go through the audited admin API).
 *  - Re-running the same mapping is a no-op (`already_linked`).
 *  - Commit writes bump credentialEpoch (ending existing sessions) and write one audit row per change.
 */
export type LinkMapping = { userEmail: string; contractorRegistrationNumber: string; reason: string };
export type LinkRowResult = {
  userEmail: string;
  contractorRegistrationNumber: string;
  outcome: "would_link" | "linked" | "already_linked" | "skipped";
  reason?:
    | "user_not_found"
    | "not_contractor_role"
    | "user_disabled"
    | "contractor_not_found"
    | "contractor_inactive"
    | "contractor_unowned"
    | "agency_mismatch"
    | "linked_to_other_contractor"
    | "invalid_mapping";
};
export type LinkReport = { mode: "dry-run" | "commit"; total: number; counts: Record<string, number>; rows: LinkRowResult[] };

const REQUEST_ID = "migration-contractor-user-links";

export async function ensureContractorLinkIndex(): Promise<void> {
  await User.collection.createIndex({ contractorId: 1 }, { sparse: true, name: "user_contractor_id_sparse" });
}

export async function migrateContractorUserLinks(mappings: readonly LinkMapping[], commit: boolean): Promise<LinkReport> {
  const contractorRole = await Role.findOne({ key: "CONTRACTOR" }).select("_id");
  const rows: LinkRowResult[] = [];
  if (commit) await ensureContractorLinkIndex();
  for (const raw of mappings) {
    const row = { userEmail: String(raw.userEmail ?? "").trim().toLowerCase(), contractorRegistrationNumber: String(raw.contractorRegistrationNumber ?? "").trim().toUpperCase() };
    const reason = String(raw.reason ?? "").trim();
    if (!row.userEmail || !row.contractorRegistrationNumber || reason.length < 5) {
      rows.push({ ...row, outcome: "skipped", reason: "invalid_mapping" });
      continue;
    }
    const user = await User.findOne({ email: row.userEmail }).select("roleId status agencyId contractorId credentialEpoch");
    if (!user) { rows.push({ ...row, outcome: "skipped", reason: "user_not_found" }); continue; }
    if (!contractorRole || user.roleId.toString() !== contractorRole._id.toString()) { rows.push({ ...row, outcome: "skipped", reason: "not_contractor_role" }); continue; }
    if (user.status === "DISABLED") { rows.push({ ...row, outcome: "skipped", reason: "user_disabled" }); continue; }
    const contractor = await Contractor.findOne({ registrationNumber: row.contractorRegistrationNumber }).select("status archivedAt registeredByAgencyId");
    if (!contractor) { rows.push({ ...row, outcome: "skipped", reason: "contractor_not_found" }); continue; }
    if (contractor.status !== "ACTIVE" || contractor.archivedAt) { rows.push({ ...row, outcome: "skipped", reason: "contractor_inactive" }); continue; }
    if (!contractor.registeredByAgencyId) { rows.push({ ...row, outcome: "skipped", reason: "contractor_unowned" }); continue; }
    if (!user.agencyId || !contractor.registeredByAgencyId.equals(user.agencyId)) { rows.push({ ...row, outcome: "skipped", reason: "agency_mismatch" }); continue; }
    if (user.contractorId) {
      if (user.contractorId.equals(contractor._id)) { rows.push({ ...row, outcome: "already_linked" }); continue; }
      rows.push({ ...row, outcome: "skipped", reason: "linked_to_other_contractor" });
      continue;
    }
    if (!commit) { rows.push({ ...row, outcome: "would_link" }); continue; }
    const epoch = user.credentialEpoch ?? 0;
    const updated = await User.updateOne({ _id: user._id, contractorId: null, credentialEpoch: epoch }, { $set: { contractorId: contractor._id, credentialEpoch: epoch + 1 }, $inc: { __v: 1 } });
    if (updated.modifiedCount !== 1) { rows.push({ ...row, outcome: "skipped", reason: "linked_to_other_contractor" }); continue; }
    await AuditLog.create({
      action: "identity.user.contractor_linked", resourceType: "USER", resourceId: user._id, requestId: REQUEST_ID, agencyId: user.agencyId,
      oldValue: { contractorId: null }, newValue: { contractorId: contractor._id, reason: `migration: ${reason}`.slice(0, 300) },
    });
    rows.push({ ...row, outcome: "linked" });
  }
  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.outcome] = (counts[r.outcome] ?? 0) + 1;
  return { mode: commit ? "commit" : "dry-run", total: rows.length, counts, rows };
}

/** Rollback: unlink exactly the named accounts (audited). Dry-run by default. Does not delete the field definition or the index. */
export async function rollbackContractorUserLinks(userEmails: readonly string[], commit: boolean): Promise<{ mode: "dry-run" | "commit"; unlinked: string[]; skipped: string[] }> {
  const unlinked: string[] = [];
  const skipped: string[] = [];
  for (const raw of userEmails) {
    const email = raw.trim().toLowerCase();
    const user = await User.findOne({ email }).select("agencyId contractorId credentialEpoch");
    if (!user || !user.contractorId) { skipped.push(email); continue; }
    if (commit) {
      const previous = user.contractorId;
      const epoch = user.credentialEpoch ?? 0;
      await User.updateOne({ _id: user._id }, { $set: { contractorId: null, credentialEpoch: epoch + 1 }, $inc: { __v: 1 } });
      await AuditLog.create({
        action: "identity.user.contractor_unlinked", resourceType: "USER", resourceId: user._id, requestId: REQUEST_ID, agencyId: user.agencyId,
        oldValue: { contractorId: previous }, newValue: { contractorId: null, reason: "migration rollback" },
      });
    }
    unlinked.push(email);
  }
  return { mode: commit ? "commit" : "dry-run", unlinked, skipped };
}

export type LinkIntegrityReport = { checked: number; problems: { userId: string; problem: "not_contractor_role" | "contractor_missing" | "contractor_inactive" | "agency_mismatch" }[]; ok: boolean };

/** Read-only integrity verification of every stored link. Invalid links are fail-closed at runtime; this makes them visible. */
export async function verifyContractorUserLinks(): Promise<LinkIntegrityReport> {
  const contractorRole = await Role.findOne({ key: "CONTRACTOR" }).select("_id");
  const users = await User.find({ contractorId: { $ne: null } }).select("roleId agencyId contractorId");
  const problems: LinkIntegrityReport["problems"] = [];
  const ids = [...new Set(users.map((u) => String(u.contractorId)))].map((id) => new mongoose.Types.ObjectId(id));
  const contractors = new Map((await Contractor.find({ _id: { $in: ids } }).select("status archivedAt registeredByAgencyId")).map((c) => [c._id.toString(), c]));
  for (const u of users) {
    const userId = u._id.toString();
    if (!contractorRole || u.roleId.toString() !== contractorRole._id.toString()) { problems.push({ userId, problem: "not_contractor_role" }); continue; }
    const c = contractors.get(String(u.contractorId));
    if (!c) { problems.push({ userId, problem: "contractor_missing" }); continue; }
    if (c.status !== "ACTIVE" || c.archivedAt) { problems.push({ userId, problem: "contractor_inactive" }); continue; }
    if (!c.registeredByAgencyId || !u.agencyId || !c.registeredByAgencyId.equals(u.agencyId)) problems.push({ userId, problem: "agency_mismatch" });
  }
  return { checked: users.length, problems, ok: problems.length === 0 };
}
