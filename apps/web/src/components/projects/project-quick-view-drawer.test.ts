import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { getProjectCopy } from "@/lib/projects/messages";
import type { ProjectSummary } from "@/lib/projects/types";

import { ProjectQuickViewDrawer } from "./project-quick-view-drawer";

const SAMPLE_PROJECT: ProjectSummary = {
  id: "proj-204",
  projectCode: "INF-204",
  title: "Kandy Outer Ring Culvert Rehabilitation",
  projectType: "ROAD",
  status: "DELAYED",
  agencyId: "agency-rda",
  agencyCode: "RDA-CP",
  managerId: "user-pm-1",
  startDate: "2026-06-01T00:00:00.000Z",
  plannedEndDate: "2026-11-28T00:00:00.000Z",
  createdAt: "2026-05-01T00:00:00.000Z",
  updatedAt: "2026-11-30T10:00:00.000Z",
  revision: 4,
};

describe("ProjectQuickViewDrawer (Evidence Lens)", () => {
  const copy = getProjectCopy("en");

  it("renders nothing when closed (project is null)", () => {
    const html = renderToStaticMarkup(
      React.createElement(ProjectQuickViewDrawer, {
        project: null,
        listQuery: "",
        roleKey: "PROJECT_MANAGER",
        copy,
        statusName: (s) => s,
        onClose: () => {},
      }),
    );
    expect(html).toBe("");
  });

  it("renders authorized project metadata, revision, and studio deep links", () => {
    const html = renderToStaticMarkup(
      React.createElement(ProjectQuickViewDrawer, {
        project: SAMPLE_PROJECT,
        listQuery: "status=DELAYED",
        roleKey: "PROJECT_MANAGER",
        copy,
        statusName: (s) => s,
        onClose: () => {},
      }),
    );
    expect(html).toContain('data-slot="project-evidence-lens"');
    expect(html).toContain("INF-204");
    expect(html).toContain("Kandy Outer Ring Culvert Rehabilitation");
    expect(html).toContain("RDA-CP");
    expect(html).toContain("v4");
    expect(html).toContain("/projects/proj-204/overview?list=status%3DDELAYED");
    expect(html).toContain("/projects/proj-204/milestones?list=status%3DDELAYED");
    expect(html).toContain("/projects/proj-204/timeline?list=status%3DDELAYED");
  });
});
