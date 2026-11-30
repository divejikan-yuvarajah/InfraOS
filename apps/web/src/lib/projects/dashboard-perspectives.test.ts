import { describe, expect, it } from "vitest";

import {
  canPreviewAllRoles,
  perspectiveIdsFor,
  resolveEffectiveView,
  roleDefaultView,
  usesSharedDashboardLayout,
} from "./dashboard-perspectives";

const ROLES = ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER", "CONTRACTOR", "INSPECTOR"] as const;

describe("dashboard routing", () => {
  it.each(ROLES)("%s opens its own perspective by default", (role) => {
    expect(resolveEffectiveView("ROLE_DEFAULT", role)).toBe(role);
  });

  it("falls back to the civic overview for other roles", () => {
    expect(resolveEffectiveView("ROLE_DEFAULT", "CITIZEN")).toBe("CIVIC_COMMAND");
    expect(roleDefaultView("")).toBe("CIVIC_COMMAND");
  });

  it("every role view uses the shared dashboard layout; only the civic overview keeps the legacy page", () => {
    const shared = ROLES.filter((r) => usesSharedDashboardLayout(resolveEffectiveView("ROLE_DEFAULT", r)));
    expect(shared).toEqual([...ROLES]);
    expect(usesSharedDashboardLayout("CIVIC_COMMAND")).toBe(false);
  });
});

describe("perspective sets per role (unchanged by Phase 3A)", () => {
  it.each(["SUPER_ADMIN", "GOV_ADMIN"])("%s may preview every perspective", (role) => {
    expect(canPreviewAllRoles(role)).toBe(true);
    expect(perspectiveIdsFor(role)).toEqual([
      "CIVIC_COMMAND",
      "SUPER_ADMIN",
      "GOV_ADMIN",
      "AGENCY_OFFICER",
      "PROJECT_MANAGER",
      "CONTRACTOR",
      "INSPECTOR",
    ]);
  });

  it.each(["AGENCY_OFFICER", "PROJECT_MANAGER", "CONTRACTOR", "INSPECTOR"])(
    "%s may open only its own perspective and the overview",
    (role) => {
      expect(canPreviewAllRoles(role)).toBe(false);
      expect(perspectiveIdsFor(role)).toEqual([role, "CIVIC_COMMAND"]);
    },
  );

  it("other roles only get the overview", () => {
    expect(perspectiveIdsFor("CITIZEN")).toEqual(["CIVIC_COMMAND"]);
  });
});
