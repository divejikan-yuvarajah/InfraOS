import mongoose from "mongoose";

import { Contractor } from "../../contractors/models/contractor.model.js";
import { ContractorAssignment } from "../../contractors/models/contractor-assignment.model.js";
import type { AuthenticatedActor } from "../auth/require-authenticated.js";
import { User } from "../models/user.model.js";

/**
 * Contractor organisation scope. The ONLY way a CONTRACTOR-role account reaches project data.
 *
 * Chain (every link is read fresh from the database on every call, so a membership change, a deactivated organisation or an
 * ended assignment takes effect on the next request without waiting for token expiry):
 *   User.contractorId -> Contractor (must exist and be ACTIVE) -> ContractorAssignment rows (ACTIVE | ENDED) -> projects.
 *
 * Anything unprovable resolves to { kind: "none" } so callers fall back to MATCH_NONE. Nothing here looks at email or name.
 */
export type ContractorScope =
  | {
      kind: "linked";
      contractorId: mongoose.Types.ObjectId;
      contractorName: string;
      /** Projects with an ACTIVE assignment: live delivery commitments. */
      activeProjectIds: mongoose.Types.ObjectId[];
      /** Active plus ENDED assignments: projects the organisation may still read as history. */
      readableProjectIds: mongoose.Types.ObjectId[];
    }
  | { kind: "none"; reason: "not_contractor" | "unlinked" | "invalid_link" | "inactive_organisation" | "invalid_actor" };

const OBJECT_ID = /^[a-f0-9]{24}$/i;

export async function resolveContractorScope(actor: Pick<AuthenticatedActor, "userId" | "roleKey">): Promise<ContractorScope> {
  if (actor.roleKey !== "CONTRACTOR") return { kind: "none", reason: "not_contractor" };
  if (!OBJECT_ID.test(actor.userId)) return { kind: "none", reason: "invalid_actor" };
  const user = await User.findById(actor.userId).select("contractorId");
  const linked = user?.contractorId ?? null;
  if (!linked) return { kind: "none", reason: "unlinked" };
  const contractor = await Contractor.findById(linked).select("name status archivedAt");
  if (!contractor) return { kind: "none", reason: "invalid_link" };
  if (contractor.status !== "ACTIVE" || contractor.archivedAt) return { kind: "none", reason: "inactive_organisation" };
  const rows = await ContractorAssignment.find({ contractorId: contractor._id, status: { $in: ["ACTIVE", "ENDED"] } }).select("projectId status");
  const active = new Map<string, mongoose.Types.ObjectId>();
  const readable = new Map<string, mongoose.Types.ObjectId>();
  for (const row of rows) {
    const key = row.projectId.toString();
    readable.set(key, row.projectId);
    if (row.status === "ACTIVE") active.set(key, row.projectId);
  }
  return {
    kind: "linked",
    contractorId: contractor._id,
    contractorName: contractor.name,
    activeProjectIds: [...active.values()],
    readableProjectIds: [...readable.values()],
  };
}

export function contractorProjectFilter(scope: ContractorScope): Record<string, unknown> {
  if (scope.kind !== "linked") return { _id: { $in: [] as mongoose.Types.ObjectId[] } };
  return { _id: { $in: scope.readableProjectIds } };
}
