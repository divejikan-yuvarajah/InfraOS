import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import {
  ROLE_FIXTURE_KEYS,
  ROLE_KEYS,
  roleFixtureState,
} from "@/lib/projects/dashboard/role-fixtures";

import { RoleDashboard } from "./role-dashboard";

function render(role: (typeof ROLE_KEYS)[number], key: (typeof ROLE_FIXTURE_KEYS)[number], locale: "en" | "si" | "ta" = "en") {
  return renderToStaticMarkup(
    React.createElement(RoleDashboard, {
      state: roleFixtureState(role, key, locale),
      copy: getDashboardCopy(locale),
      locale,
    }),
  );
}

describe.each(ROLE_KEYS)("RoleDashboard %s", (role) => {
  const copy = getDashboardCopy("en");

  it("renders every state without throwing", () => {
    for (const key of ROLE_FIXTURE_KEYS) expect(render(role, key).length).toBeGreaterThan(0);
  });

  it("normal: layout sections, distinct role edition, and at most four KPI cards", () => {
    const html = render(role, "normal");
    const expectedEdition: Record<(typeof ROLE_KEYS)[number], string> = {
      SUPER_ADMIN: "governance-console",
      GOV_ADMIN: "national-portfolio-atlas",
      AGENCY_OFFICER: "coordination-desk",
      CONTRACTOR: "execution-board",
      INSPECTOR: "field-brief",
    };
    expect(html).toContain(`data-dashboard-edition="${expectedEdition[role]}"`);
    expect(html).toContain(copy.attention);
    expect((html.match(/data-slot="kpi-card"/g) ?? []).length).toBeLessThanOrEqual(4);
    expect(html).toContain(copy.storedRecords);
  });

  it("loading, error and forbidden show honest messages and no figures", () => {
    expect(render(role, "loading")).toContain('aria-busy="true"');
    expect(render(role, "error")).toContain(copy.unavailable);
    expect(render(role, "forbidden")).toContain(copy.forbidden);
    expect(render(role, "error")).not.toContain(copy.attention);
  });

  it("empty shows the empty text; stale shows the refresh-failed notice", () => {
    if (role !== "SUPER_ADMIN") expect(render(role, "empty")).toContain(copy.empty);
    expect(render(role, "stale")).toContain(copy.staleNotice);
    expect(render(role, "normal")).not.toContain(copy.staleNotice);
  });

  it.each(["si", "ta"] as const)("renders in %s", (locale) => {
    expect(render(role, "normal", locale)).toContain("<h2");
  });
});
