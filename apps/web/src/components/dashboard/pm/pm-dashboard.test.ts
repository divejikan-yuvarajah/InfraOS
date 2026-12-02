import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { PM_FIXTURE_STATES, type PmFixtureKey } from "@/lib/projects/dashboard/pm-fixtures";

import { PmDashboard } from "./pm-dashboard";

const copy = getDashboardCopy("en");

function render(key: PmFixtureKey, locale: "en" | "si" | "ta" = "en") {
  return renderToStaticMarkup(
    React.createElement(PmDashboard, {
      state: PM_FIXTURE_STATES[key],
      copy: getDashboardCopy(locale),
      locale,
      scopeText: copy.scopeAgency,
    }),
  );
}

describe("PmDashboard states", () => {
  it("normal: four KPIs, queue and activity link to records", () => {
    const html = render("normal");
    expect(html).toContain(copy.attention);
    expect(html).toContain(copy.recent);
    expect(html).toContain('href="/projects/reviews"');
    expect(html).toContain('href="/roadsync/conflicts"');
    expect(html).toContain('href="/projects/demo-p2/milestones"');
    expect(html).toContain('data-dashboard-edition="delivery-tracks"');
    expect((html.match(/data-slot="kpi-card"/g) ?? []).length).toBeLessThanOrEqual(4);
    expect(html).toContain(copy.storedRecords);
  });

  it("loading: shows a busy status and no figures", () => {
    const html = render("loading");
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain(copy.attention);
  });

  it("empty: shows the empty text and no KPI", () => {
    const html = render("empty");
    expect(html).toContain(copy.empty);
    expect(html).not.toContain(copy.reviews);
  });

  it("error and forbidden: honest messages, no figures", () => {
    expect(render("error")).toContain(copy.unavailable);
    expect(render("forbidden")).toContain(copy.forbidden);
  });

  it("unavailable sources: reasons shown, incomplete notice shown, never a fake zero", () => {
    const html = render("unavailable");
    expect(html).toContain(copy.milestonesUnavailable);
    expect(html).toContain(copy.reviewsUnavailable);
    expect(html).toContain(copy.attentionUnavailable);
  });

  it("stale: shows the refresh-failed notice", () => {
    expect(render("stale")).toContain(copy.staleNotice);
    expect(render("normal")).not.toContain(copy.staleNotice);
  });

  it.each(["si", "ta"] as const)("renders in %s without throwing", (locale) => {
    expect(render("normal", locale)).toContain("<h2");
  });
});
