import type { SystemRoleKey } from "@infraos/shared-types";

import { grantCeiling } from "../admin-roles/admin-role.policy.js";
import { Role } from "../models/role.model.js";
import { SYSTEM_ROLE_PERMISSIONS } from "./system-role-permissions.js";

/**
 * NEXUS Phase 6 grants (nexus.investigate, nexus.brief.executive).
 * Granted to SUPER_ADMIN, GOV_ADMIN (both) and AGENCY_OFFICER, PROJECT_MANAGER (investigate).
 * CONTRACTOR, INSPECTOR, and CITIZEN never hold nexus.* permissions.
 */
export const NEXUS_PHASE6_GRANTS: Partial<Record<SystemRoleKey, readonly string[]>> = {
  SUPER_ADMIN: ["nexus.investigate", "nexus.brief.executive"],
  GOV_ADMIN: ["nexus.investigate", "nexus.brief.executive"],
  AGENCY_OFFICER: ["nexus.investigate"],
  PROJECT_MANAGER: ["nexus.investigate"],
};

const ROLES = Object.keys(NEXUS_PHASE6_GRANTS) as SystemRoleKey[];

export type NexusSyncPlan = { role: SystemRoleKey; found: boolean; add: string[] };

/** Pure planner: additive only, limited to canonical NEXUS grants inside each role's policy ceiling. */
export function planNexusSync(role: SystemRoleKey, current: readonly string[] | null): NexusSyncPlan {
  if (!current) return { role, found: false, add: [] };
  const have = new Set(current);
  const ceiling = grantCeiling(role);
  const canonical = new Set<string>(SYSTEM_ROLE_PERMISSIONS[role]);
  return {
    role,
    found: true,
    add: (NEXUS_PHASE6_GRANTS[role] ?? []).filter((p) => canonical.has(p) && ceiling.has(p) && !have.has(p)),
  };
}

/** $addToSet per system role: idempotent, safe under concurrent runs, cannot remove a grant. Dry run (apply=false) writes nothing. */
export async function syncNexusPermissions(apply: boolean): Promise<(NexusSyncPlan & { applied: boolean })[]> {
  const out: (NexusSyncPlan & { applied: boolean })[] = [];
  for (const key of ROLES) {
    const role = await Role.findOne({ key, isSystem: true }).select("permissions").lean();
    const plan = planNexusSync(key, role ? [...(role.permissions ?? [])] : null);
    let applied = false;
    if (apply && plan.found && plan.add.length) {
      const res = await Role.updateOne({ key, isSystem: true }, { $addToSet: { permissions: { $each: plan.add } } });
      applied = res.modifiedCount === 1;
    }
    out.push({ ...plan, applied });
  }
  return out;
}
