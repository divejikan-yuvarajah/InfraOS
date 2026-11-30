import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Sidebar } from "./sidebar";
import { SHELL_COPY } from "./shell-copy";

const noop = () => undefined;

function renderSidebar(role: string, pathname = "/dashboard", collapsed = false) {
  return renderToStaticMarkup(
    React.createElement(Sidebar, {
      pathname,
      locale: "en",
      role,
      agencyDisplay: "Demo agency",
      badgeCounts: { conflicts: 0, coordination: 0, notifications: 0 },
      collapsed,
      onToggleCollapse: noop,
      onSignOut: noop,
      loggingOut: false,
      copy: SHELL_COPY.en,
    }),
  );
}

describe("shell sidebar role visibility (UI hiding only; server and route guard still enforce)", () => {
  it.each(["CONTRACTOR", "CITIZEN"])("%s sees no admin, finance or inspections links", (role) => {
    const html = renderSidebar(role);
    expect(html).not.toContain('href="/admin');
    expect(html).not.toContain('href="/finance"');
    expect(html).not.toContain('href="/inspections"');
  });

  it("INSPECTOR sees no admin or finance links", () => {
    const html = renderSidebar("INSPECTOR");
    expect(html).not.toContain('href="/admin');
    expect(html).not.toContain('href="/finance"');
  });

  it.each(["AGENCY_OFFICER", "PROJECT_MANAGER"])("%s sees no admin links", (role) => {
    expect(renderSidebar(role)).not.toContain('href="/admin');
  });

  it("SUPER_ADMIN sees administration and finance", () => {
    const html = renderSidebar("SUPER_ADMIN");
    expect(html).toContain('href="/admin/governance"');
    expect(html).toContain('href="/finance"');
  });

  it("marks the active route with aria-current=page", () => {
    const html = renderSidebar("AGENCY_OFFICER", "/projects");
    expect(html).toContain('aria-current="page"');
  });

  it("renders in collapsed mode without throwing", () => {
    expect(renderSidebar("AGENCY_OFFICER", "/dashboard", true)).toContain("<nav");
  });
});
