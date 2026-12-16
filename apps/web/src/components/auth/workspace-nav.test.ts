import { describe, expect, it } from "vitest";

import {
  ACCOUNT_NAV_ITEMS,
  PRIMARY_NAV_GROUPS,
  ROLE_LABELS,
  getPrimaryNavForRole,
  getReachableHrefsForRole,
  initialsOf,
  navCurrent,
  navLabel,
} from "./workspace-nav";

/**
 * Snapshot of every href each role could reach BEFORE Phase 2.
 * Hard rule: no role may ever gain access to a route it could not reach before.
 */
const LEGACY_REACHABLE_HREFS_BY_ROLE: Record<string, readonly string[]> = {
  SUPER_ADMIN: [
    "/dashboard",
    "/portal/public",
    "/projects",
    "/projects/reviews",
    "/inspections",
    "/roadsync",
    "/roadsync/work-requests",
    "/roadsync/conflicts",
    "/roadsync/coordination",
    "/roadsync/approvals",
    "/roadsync/history",
    "/inframap",
    "/finance",
    "/contractors",
    "/assets",
    "/maintenance",
    "/documents",
    "/nexus",
    "/documents/ai",
    "/documents/processing",
    "/issues",
    "/alerts",
    "/risk",
    "/insights/coordination",
    "/reports",
    "/admin/governance",
    "/admin/users",
    "/admin/registrations",
    "/admin/agencies",
    "/admin/roles",
    "/admin/audit-logs",
    "/admin/system",
    "/admin/security-alerts",
    "/notifications",
    "/profile",
    "/settings",
    "/settings/ai",
  ],
  GOV_ADMIN: [
    "/dashboard",
    "/portal/public",
    "/projects",
    "/projects/reviews",
    "/inspections",
    "/roadsync",
    "/roadsync/work-requests",
    "/roadsync/conflicts",
    "/roadsync/coordination",
    "/roadsync/approvals",
    "/roadsync/history",
    "/inframap",
    "/finance",
    "/contractors",
    "/assets",
    "/maintenance",
    "/documents",
    "/nexus",
    "/documents/ai",
    "/documents/processing",
    "/issues",
    "/alerts",
    "/risk",
    "/insights/coordination",
    "/reports",
    "/admin/governance",
    "/admin/users",
    "/admin/registrations",
    "/admin/agencies",
    "/admin/roles",
    "/admin/audit-logs",
    "/admin/system",
    "/admin/security-alerts",
    "/notifications",
    "/profile",
    "/settings",
    "/settings/ai",
  ],
  AGENCY_OFFICER: [
    "/dashboard",
    "/portal/public",
    "/projects",
    "/projects/reviews",
    "/inspections",
    "/roadsync",
    "/roadsync/work-requests",
    "/roadsync/conflicts",
    "/roadsync/coordination",
    "/roadsync/approvals",
    "/roadsync/history",
    "/inframap",
    "/finance",
    "/contractors",
    "/assets",
    "/maintenance",
    "/documents",
    "/nexus",
    "/documents/ai",
    "/documents/processing",
    "/issues",
    "/alerts",
    "/risk",
    "/insights/coordination",
    "/reports",
    "/notifications",
    "/profile",
    "/settings",
    "/settings/ai",
  ],
  PROJECT_MANAGER: [
    "/dashboard",
    "/portal/public",
    "/projects",
    "/projects/reviews",
    "/inspections",
    "/roadsync",
    "/roadsync/work-requests",
    "/roadsync/conflicts",
    "/roadsync/coordination",
    "/roadsync/approvals",
    "/roadsync/history",
    "/inframap",
    "/finance",
    "/contractors",
    "/assets",
    "/maintenance",
    "/documents",
    "/nexus",
    "/documents/ai",
    "/documents/processing",
    "/issues",
    "/alerts",
    "/risk",
    "/insights/coordination",
    "/reports",
    "/notifications",
    "/profile",
    "/settings",
    "/settings/ai",
  ],
  INSPECTOR: [
    "/dashboard",
    "/portal/public",
    "/projects",
    "/projects/reviews",
    "/inspections",
    "/roadsync",
    "/roadsync/work-requests",
    "/roadsync/conflicts",
    "/roadsync/coordination",
    "/roadsync/approvals",
    "/roadsync/history",
    "/inframap",
    "/contractors",
    "/assets",
    "/maintenance",
    "/documents",
    "/documents/ai",
    "/issues",
    "/alerts",
    "/notifications",
    "/profile",
    "/settings",
    "/settings/ai",
  ],
  CONTRACTOR: [
    "/dashboard",
    "/portal/public",
    "/projects",
    "/projects/reviews",
    "/roadsync",
    "/roadsync/work-requests",
    "/roadsync/conflicts",
    "/roadsync/coordination",
    "/roadsync/approvals",
    "/roadsync/history",
    "/inframap",
    "/contractors",
    "/notifications",
    "/profile",
    "/settings",
  ],
  CITIZEN: [
    "/dashboard",
    "/portal/public",
    "/projects",
    "/projects/reviews",
    "/roadsync",
    "/roadsync/work-requests",
    "/roadsync/conflicts",
    "/roadsync/coordination",
    "/roadsync/approvals",
    "/roadsync/history",
    "/inframap",
    "/contractors",
    "/notifications",
    "/profile",
    "/settings",
  ],
};

describe("workspace nav", () => {
  it("highlights Projects for nested project routes but not review routes", () => {
    expect(navCurrent("/projects/123/timeline", "/projects")).toBe(true);
    expect(navCurrent("/projects/123/review", "/projects")).toBe(false);
    expect(navCurrent("/projects/123/review", "/projects/reviews")).toBe(true);
    expect(navCurrent("/projects/reviews", "/projects/reviews")).toBe(true);
    expect(navCurrent("/projects/reviews", "/projects")).toBe(false);
  });

  it("matches admin and singular routes exactly or by prefix", () => {
    expect(navCurrent("/admin/users", "/admin/users")).toBe(true);
    expect(navCurrent("/admin/registrations", "/admin/registrations")).toBe(true);
    expect(navCurrent("/admin/users", "/admin/roles")).toBe(false);
    expect(navCurrent("/dashboard", "/dashboard")).toBe(true);
    expect(navCurrent("/settings", "/settings")).toBe(true);
    expect(navCurrent("/settings/ai", "/settings")).toBe(false);
    expect(navCurrent("/settings/ai", "/settings/ai")).toBe(true);
  });

  it("derives initials safely", () => {
    expect(initialsOf("Nimal Perera")).toBe("NP");
    expect(initialsOf("தமிழ்")).not.toBe("?");
    expect(initialsOf("")).toBe("?");
  });

  it.each(Object.keys(ROLE_LABELS))(
    "limits primary sidebar items to 7 or fewer and never expands reachability for %s",
    (role) => {
      const primaryGroups = getPrimaryNavForRole(role);
      const primaryItems = primaryGroups.flatMap((g) => g.items);
      expect(primaryItems.length).toBeLessThanOrEqual(7);
      expect(primaryItems.length).toBeGreaterThanOrEqual(4);

      const reachable = getReachableHrefsForRole(role);
      const allowedBefore = new Set(LEGACY_REACHABLE_HREFS_BY_ROLE[role]);

      for (const href of reachable) {
        expect(allowedBefore.has(href)).toBe(true);
      }
      expect(reachable.length).toBe(allowedBefore.size);
    },
  );

  it("provides Sinhala and Tamil labels for every primary, secondary, and account item", () => {
    for (const group of PRIMARY_NAV_GROUPS) {
      expect(group.i18n.si.trim().length).toBeGreaterThan(0);
      expect(group.i18n.ta.trim().length).toBeGreaterThan(0);
      for (const item of group.items) {
        expect(navLabel(item, "si").trim().length).toBeGreaterThan(0);
        expect(navLabel(item, "ta").trim().length).toBeGreaterThan(0);
        for (const child of item.children ?? []) {
          expect(navLabel(child, "si").trim().length).toBeGreaterThan(0);
          expect(navLabel(child, "ta").trim().length).toBeGreaterThan(0);
        }
      }
    }
    for (const acc of ACCOUNT_NAV_ITEMS) {
      expect(navLabel(acc, "si").trim().length).toBeGreaterThan(0);
      expect(navLabel(acc, "ta").trim().length).toBeGreaterThan(0);
    }
  });

  it("exposes /nexus only to OFFICE_ROLES and never to INSPECTOR, CONTRACTOR, or CITIZEN", () => {
    for (const allowed of ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER"]) {
      expect(getReachableHrefsForRole(allowed)).toContain("/nexus");
    }
    for (const denied of ["INSPECTOR", "CONTRACTOR", "CITIZEN"]) {
      expect(getReachableHrefsForRole(denied)).not.toContain("/nexus");
    }
  });
});
