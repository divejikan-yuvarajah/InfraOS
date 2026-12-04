import type mongoose from "mongoose";

import { Role } from "../../../modules/identity/models/role.model.js";
import { User } from "../../../modules/identity/models/user.model.js";
import { Milestone } from "../../../modules/projects/models/milestone.model.js";
import { DEMO_USER_EMAIL_DOMAIN, NON_LOGIN_PASSWORD_HASH } from "../helpers/fixture-users.js";
import { d } from "../helpers/dates.js";
import { ctxId, type DemoContext } from "./context.js";

/**
 * Synthetic contractor accounts covering every membership scenario. All use the reserved demo email domain (so the demo reset
 * removes them), the non-login fixture hash (they can never sign in) and never match a contractor by name or email.
 *
 *  - alpha.engineer + alpha.manager : TWO users in ONE organisation (Alpha, DEMO_RDA).
 *  - beta.engineer                  : a different organisation (Beta, DEMO_WATER) whose projects Alpha must never see.
 *  - delta.engineer                 : linked to a SUSPENDED organisation, so access is denied.
 *  - unlinked.engineer              : no organisation, so access is denied (fail closed).
 */
type Account = { key: string; firstName: string; lastName: string; agency: string; contractor: string | null };
const ACCOUNTS: Account[] = [
  { key: "alpha.engineer", firstName: "Demo Alpha", lastName: "Site Engineer", agency: "DEMO_RDA", contractor: "SYNTH/ALPHA-001" },
  { key: "alpha.manager", firstName: "Demo Alpha", lastName: "Contract Manager", agency: "DEMO_RDA", contractor: "SYNTH/ALPHA-001" },
  { key: "beta.engineer", firstName: "Demo Beta", lastName: "Site Engineer", agency: "DEMO_WATER", contractor: "SYNTH/BETA-001" },
  { key: "delta.engineer", firstName: "Demo Delta", lastName: "Site Engineer", agency: "DEMO_RDA", contractor: "SYNTH/DELTA-001" },
  { key: "unlinked.engineer", firstName: "Demo Unlinked", lastName: "Site Engineer", agency: "DEMO_RDA", contractor: null },
];

export const demoContractorAccountEmail = (key: string): string => `demo.contractor.${key}@${DEMO_USER_EMAIL_DOMAIN}`;

/** Fixed-calendar delivery commitments on Beta's active water project: one overdue and one upcoming (demo dates are never relative). */
const BETA_MILESTONES = [
  { title: "Pipeline pressure test and commissioning (Synthetic)", plannedStart: d("2026-03-01T00:00:00.000Z"), plannedEnd: d("2026-04-30T00:00:00.000Z"), progress: 40, status: "DELAYED" as const },
  { title: "Reinstatement and handover (Synthetic)", plannedStart: d("2027-01-05T00:00:00.000Z"), plannedEnd: d("2027-02-20T00:00:00.000Z"), progress: 0, status: "NOT_STARTED" as const },
];

export async function seedDemoContractorAccounts(context: DemoContext): Promise<{ accounts: number; linked: number; milestones: number }> {
  const role = await Role.findOne({ key: "CONTRACTOR" });
  if (!role) throw new Error("Missing role CONTRACTOR — run core seed first");
  let linked = 0;
  for (const a of ACCOUNTS) {
    const contractorId = a.contractor ? ctxId(context.contractors, a.contractor) : null;
    const email = demoContractorAccountEmail(a.key);
    await User.findOneAndUpdate(
      { email },
      {
        $set: {
          firstName: a.firstName, lastName: a.lastName, roleId: role._id, agencyId: ctxId(context.agencies, a.agency),
          status: "PENDING", emailVerified: false, contractorId,
        },
        $setOnInsert: { email, passwordHash: NON_LOGIN_PASSWORD_HASH },
      },
      { upsert: true, new: true, runValidators: true },
    );
    if (contractorId) linked += 1;
  }
  const waterProject = ctxId(context.projects as unknown as Map<string, mongoose.Types.ObjectId>, "INF-WATER-001");
  for (const m of BETA_MILESTONES) {
    await Milestone.findOneAndUpdate(
      { projectId: waterProject, title: m.title },
      { $set: { plannedStart: m.plannedStart, plannedEnd: m.plannedEnd, progress: m.progress, status: m.status }, $setOnInsert: { projectId: waterProject, title: m.title } },
      { upsert: true, new: true, runValidators: true },
    );
  }
  return { accounts: ACCOUNTS.length, linked, milestones: BETA_MILESTONES.length };
}
