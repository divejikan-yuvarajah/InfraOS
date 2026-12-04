import { describe, expect, it } from "vitest";

import { buildActionQueue, distribution, milestoneCompletionRate, progressGap, type ContractorWorkspaceLinked } from "./workspace";
import { keyPaths } from "./messages";
import { WORKSPACE_COPY } from "./workspace-messages";

const base = (over: Partial<ContractorWorkspaceLinked> = {}): ContractorWorkspaceLinked => ({
  linked: true,
  asOf: "2026-12-04T00:00:00.000Z",
  timezone: "Asia/Colombo",
  organisation: { id: "o", name: "Org", registrationNumber: "R-1", category: null, status: "ACTIVE", memberCount: 2 },
  account: { displayName: "A B" },
  counts: { assignedProjects: 0, activeAssignments: 0, completedAssignments: 0, projectsByStatus: {} },
  projects: [],
  milestones: { overdue: 0, dueWithin14Days: 0, open: 0, completed: 0, byStatus: {}, items: [] },
  submissions: { available: false, reason: "no_submission_register" },
  finance: { available: false, reason: "permission_not_granted" },
  ...over,
});

describe("contractor workspace helpers", () => {
  it("progressGap is null unless both values exist", () => {
    expect(progressGap(80, null)).toBeNull();
    expect(progressGap(null, 40)).toBeNull();
    expect(progressGap(80, 60)).toBe(20);
  });

  it("completion rate is null with no milestones, never an invented 0%", () => {
    expect(milestoneCompletionRate(base())).toBeNull();
    const w = base({ milestones: { overdue: 0, dueWithin14Days: 0, open: 1, completed: 1, byStatus: { COMPLETED: 1, IN_PROGRESS: 1 }, items: [] } });
    expect(milestoneCompletionRate(w)).toBe(50);
  });

  it("distribution drops zero buckets and returns nothing for empty input", () => {
    expect(distribution({})).toEqual([]);
    expect(distribution({ A: 0, B: 2, C: 1 }).map((r) => r.key)).toEqual(["B", "C"]);
  });

  it("action queue lists overdue first and flags reported-but-unverified active projects only", () => {
    const w = base({
      projects: [
        { id: "p1", projectCode: "P1", title: "One", status: "ACTIVE", startDate: null, plannedEndDate: null, reportedProgress: 50, verifiedProgress: null, verifiedAsOf: null, assignmentRole: "PRIMARY", assignmentStatus: "ACTIVE", assignmentStart: "2026-01-01", assignmentEnd: null, contractReference: null },
        { id: "p2", projectCode: "P2", title: "Two", status: "COMPLETED", startDate: null, plannedEndDate: null, reportedProgress: 100, verifiedProgress: null, verifiedAsOf: null, assignmentRole: "PRIMARY", assignmentStatus: "COMPLETED", assignmentStart: "2025-01-01", assignmentEnd: "2025-12-01", contractReference: null },
      ],
      milestones: {
        overdue: 1, dueWithin14Days: 1, open: 3, completed: 0, byStatus: {},
        items: [
          { id: "m1", projectId: "p1", projectCode: "P1", projectTitle: "One", title: "Soon", status: "PENDING", plannedEnd: "2026-12-10", progress: 0, classification: "due" },
          { id: "m2", projectId: "p1", projectCode: "P1", projectTitle: "One", title: "Late", status: "PENDING", plannedEnd: "2026-11-01", progress: 0, classification: "overdue" },
          { id: "m3", projectId: "p1", projectCode: "P1", projectTitle: "One", title: "Far", status: "PENDING", plannedEnd: "2027-06-01", progress: 0, classification: "upcoming" },
        ],
      },
    });
    const q = buildActionQueue(w);
    expect(q.map((i) => i.kind)).toEqual(["overdue", "due", "unverified"]);
    expect(q.some((i) => i.id === "p-p2")).toBe(false);
  });

  it("workspace EN/SI/TA dictionaries share identical key paths", () => {
    const enKeys = keyPaths(WORKSPACE_COPY.en).sort();
    expect(keyPaths(WORKSPACE_COPY.si).sort()).toEqual(enKeys);
    expect(keyPaths(WORKSPACE_COPY.ta).sort()).toEqual(enKeys);
  });
});
