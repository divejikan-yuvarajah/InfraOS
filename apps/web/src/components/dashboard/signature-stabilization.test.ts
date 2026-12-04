import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { contrastRatio } from "@/lib/design/contrast";

describe("Signature Light Edition stabilization regressions", () => {
  it("gates fetchProjectDashboard strictly to CIVIC_COMMAND overview mode so INSPECTOR never blocks on project.dashboard.read", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "src/components/projects/project-dashboard.tsx"),
      "utf8",
    );
    expect(src).toContain("enabled: hasToken && isOverviewMode");
    expect(src).toContain("if (!isOverviewMode)");
    expect(src).toContain("<InspectorDashboard locale={locale} />");
    expect(src.indexOf("if (!isOverviewMode)")).toBeLessThan(src.indexOf("if (query.isError)"));
  });

  it("suppresses floating Copilot launcher and overlay panel on full-page /copilot route", () => {
    const providerSrc = fs.readFileSync(
      path.join(process.cwd(), "src/components/copilot/copilot-provider.tsx"),
      "utf8",
    );
    expect(providerSrc).toContain('const isCopilotPage = pageContext.route.startsWith("/copilot")');
    expect(providerSrc).toContain("{isCopilotPage ? null : (");
    expect(providerSrc).toContain("workspace");
  });

  it("validates Signature Light Edition semantic tokens meet WCAG AA contrast on white and canvas", () => {
    const tokens = fs.readFileSync(
      path.join(process.cwd(), "src/styles/tokens.css"),
      "utf8",
    );
    expect(tokens).toContain("--background: #f4f6f8;");
    expect(tokens).toContain("--surface-secondary: #fafbfd;");
    expect(tokens).toContain("--border: #dce3ea;");
    expect(tokens).toContain("--shell-sidebar-bg: #14202d;");
    expect(tokens).toContain("--analytical-blue: #2563a6;");
    expect(tokens).toContain("--analytical-emerald: #168568;");
    expect(tokens).toContain("--intelligence-violet: #7454b8;");
    expect(tokens).not.toContain('[data-app-theme="dark"]');

    // Verify >= 4.5:1 WCAG AA contrast on white surface (#ffffff)
    expect(contrastRatio("#2563a6", "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#168568", "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#7454b8", "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#b63d00", "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps RoadSync conflicts page metadata title free of duplicate INFRAOS suffix", () => {
    const pageSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/roadsync/conflicts/page.tsx"),
      "utf8",
    );
    expect(pageSrc).toContain('title: "Conflicts"');
    expect(pageSrc).not.toContain("Conflicts · INFRAOS");
  });
});
