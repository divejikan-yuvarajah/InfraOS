import { beforeEach, describe, expect, it } from "vitest";

import { classifyAppPath, privateAccessDecision } from "@/lib/auth/route-access";
import {
  getAuthSnapshot,
  resetAuthMemoryForTests,
  setAuthenticated,
} from "@/lib/auth/state";
import {
  ROLE_LABELS,
  WORKSPACE_NAV,
  getReachableHrefsForRole,
} from "./workspace-nav";

const ROLES = Object.keys(ROLE_LABELS);

const SENSITIVE_ROUTES = [
  "/admin/governance",
  "/admin/users",
  "/admin/registrations",
  "/admin/agencies",
  "/admin/roles",
  "/admin/audit-logs",
  "/admin/system",
  "/admin/security-alerts",
  "/finance",
  "/finance/payments",
  "/finance/expenses",
  "/inspections",
  "/documents/ai",
  "/roadsync/approvals",
  "/settings/ai",
] as const;

const ALL_NAV_ROUTES = Array.from(
  new Set(WORKSPACE_NAV.flatMap((group) => group.items.map((item) => item.href))),
);

const MATRIX_ROUTES = Array.from(
  new Set([...ALL_NAV_ROUTES, ...SENSITIVE_ROUTES]),
);

const EXPECTED_ROLE_ALLOWLIST: Record<string, readonly string[]> = {
  "/admin/governance": ["SUPER_ADMIN", "GOV_ADMIN"],
  "/admin/users": ["SUPER_ADMIN", "GOV_ADMIN"],
  "/admin/registrations": ["SUPER_ADMIN", "GOV_ADMIN"],
  "/admin/agencies": ["SUPER_ADMIN", "GOV_ADMIN"],
  "/admin/roles": ["SUPER_ADMIN", "GOV_ADMIN"],
  "/admin/audit-logs": ["SUPER_ADMIN", "GOV_ADMIN"],
  "/admin/system": ["SUPER_ADMIN", "GOV_ADMIN"],
  "/admin/security-alerts": ["SUPER_ADMIN", "GOV_ADMIN"],
  "/finance": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER"],
  "/finance/payments": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER"],
  "/finance/expenses": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER"],
  "/documents/processing": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER"],
  "/risk": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER"],
  "/insights/coordination": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER"],
  "/reports": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER"],
  "/inspections": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER", "INSPECTOR"],
  "/assets": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER", "INSPECTOR"],
  "/maintenance": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER", "INSPECTOR"],
  "/documents": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER", "INSPECTOR"],
  "/documents/ai": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER", "INSPECTOR"],
  "/issues": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER", "INSPECTOR"],
  "/alerts": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER", "INSPECTOR"],
  "/settings/ai": ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER", "INSPECTOR"],
};

function isNavReachableOrPrefixAllowed(role: string, route: string): boolean {
  const reachable = getReachableHrefsForRole(role);
  if (reachable.includes(route)) return true;
  if (route.startsWith("/finance/")) return reachable.includes("/finance");
  return false;
}

describe("Route permission matrix (role x route)", () => {
  beforeEach(() => {
    resetAuthMemoryForTests();
  });

  it("denies unauthenticated visitors on every private route in the matrix", () => {
    const unauthSnapshot = { ...getAuthSnapshot(), bootSettled: true };
    for (const route of MATRIX_ROUTES) {
      const pathClass = classifyAppPath(route);
      if (pathClass === "private") {
        const decision = privateAccessDecision({
          availability: "live",
          snapshot: unauthSnapshot,
        });
        expect(decision).not.toBe("content");
      } else {
        expect(route).toBe("/portal/public");
      }
    }
  });

  it.each(ROLES)(
    "enforces role x route visibility and ensures nothing in nav is denied by guard for %s",
    (role) => {
      setAuthenticated({
        accessToken: `token-${role}`,
        user: {
          id: `user-${role}`,
          email: `${role.toLowerCase()}@demo.infraos.lk`,
          firstName: "Demo",
          lastName: "User",
          displayName: `Demo ${role}`,
          roleKey: role,
          agencyId: role === "SUPER_ADMIN" ? null : "agency-rda",
          status: "ACTIVE",
        },
      });
      const authSnapshot = {
        ...getAuthSnapshot(),
        bootSettled: true,
        identityConfirmed: true,
      };

      for (const route of MATRIX_ROUTES) {
        const allowedRoles = EXPECTED_ROLE_ALLOWLIST[route] ?? ROLES;
        const shouldAllow = allowedRoles.includes(role);
        const navAllows = isNavReachableOrPrefixAllowed(role, route);

        // Roles without access must be denied in navigation
        expect(navAllows).toBe(shouldAllow);

        // Nothing reachable in the nav may be denied by the guard
        if (navAllows && classifyAppPath(route) === "private") {
          const decision = privateAccessDecision({
            availability: "live",
            snapshot: authSnapshot,
          });
          expect(decision).toBe("content");
        }
      }
    },
  );

  it("records where route-access-guard checks authentication only (delegating RBAC to page/API)", () => {
    setAuthenticated({
      accessToken: "token-contractor",
      user: {
        id: "u-contractor",
        email: "contractor@demo.infraos.lk",
        firstName: "Demo",
        lastName: "Contractor",
        displayName: "Demo Contractor",
        roleKey: "CONTRACTOR",
        agencyId: null,
        status: "ACTIVE",
      },
    });
    const snapshot = {
      ...getAuthSnapshot(),
      bootSettled: true,
      identityConfirmed: true,
    };

    // Nav denies CONTRACTOR on sensitive routes:
    expect(isNavReachableOrPrefixAllowed("CONTRACTOR", "/admin/users")).toBe(false);
    expect(isNavReachableOrPrefixAllowed("CONTRACTOR", "/finance/payments")).toBe(false);
    expect(isNavReachableOrPrefixAllowed("CONTRACTOR", "/inspections")).toBe(false);
    expect(isNavReachableOrPrefixAllowed("CONTRACTOR", "/documents/ai")).toBe(false);
    expect(isNavReachableOrPrefixAllowed("CONTRACTOR", "/settings/ai")).toBe(false);

    // Guard itself only checks authentication, returning "content" regardless of roleKey:
    expect(
      privateAccessDecision({ availability: "live", snapshot }),
    ).toBe("content");
  });
});
