import { describe, expect, it } from "vitest";

import type { RecordRow } from "@/lib/roadsync/conflict-records";

import { PM_FIXTURE_PAYLOAD, PM_FIXTURE_SUMMARY } from "./pm-fixtures";
import { mapPmDashboard } from "./use-pm-dashboard";

function conflict(over: Partial<RecordRow> & { id: string }): RecordRow {
  return {
    conflictNo: "C-1",
    status: "open",
    severity: { score: 70, band: "high", primaryClass: null, classes: [], kind: "conflict", overridden: false },
    parties: {
      a: { title: "Demo party A" },
      b: { title: "Demo party B" },
    },
    myAgency: { agencyId: "a1", roles: [], required: true, ackStatus: "pending", ackDueAt: "2026-01-18T00:00:00.000Z", overdue: false },
    ...over,
  } as unknown as RecordRow;
}

describe("mapPmDashboard", () => {
  it("maps four KPIs from existing fields with record links", () => {
    const m = mapPmDashboard({ data: PM_FIXTURE_PAYLOAD, conflictSummary: PM_FIXTURE_SUMMARY });
    expect(m.kpis.map((k) => [k.id, k.value])).toEqual([
      ["milestonesDue", 2],
      ["overdue", 1],
      ["reviews", 1],
      ["risk", 1],
    ]);
    expect(m.kpis.find((k) => k.id === "reviews")?.href).toBe("/projects/reviews");
    expect(m.kpis.find((k) => k.id === "risk")?.href).toBe("/roadsync/conflicts");
    expect(m.kpis.find((k) => k.id === "overdue")?.href).toBe("/projects/demo-p2/milestones");
    expect(m.partial).toBe(false);
  });

  it("keeps unavailable sources null instead of 0", () => {
    const m = mapPmDashboard({
      data: { ...PM_FIXTURE_PAYLOAD, milestones: null, reviews: null },
    });
    for (const k of m.kpis) expect(k.value).toBeNull();
    expect(m.partial).toBe(true);
  });

  it("orders the queue overdue, due, review, conflict and links every row", () => {
    const m = mapPmDashboard({
      data: PM_FIXTURE_PAYLOAD,
      conflictSummary: PM_FIXTURE_SUMMARY,
      conflictRecords: [conflict({ id: "c1" })],
    });
    expect(m.queue.map((q) => q.kind)).toEqual(["overdue", "due", "review", "conflict"]);
    for (const q of m.queue) expect(q.href.startsWith("/")).toBe(true);
    expect(m.queue[3].href).toBe("/roadsync/conflicts/c1");
  });

  it("skips closed or already acknowledged conflicts", () => {
    const m = mapPmDashboard({
      data: { ...PM_FIXTURE_PAYLOAD, milestones: null, reviews: null },
      conflictRecords: [
        conflict({ id: "c1", status: "resolved" }),
        conflict({
          id: "c2",
          myAgency: { agencyId: "a1", roles: [], required: true, ackStatus: "acknowledged", ackDueAt: null, overdue: false },
        }),
        conflict({ id: "c3", myAgency: null }),
      ],
    });
    expect(m.queue).toHaveLength(0);
  });

  it("flags empty scope and omits zero-count status bars", () => {
    const empty = mapPmDashboard({
      data: {
        ...PM_FIXTURE_PAYLOAD,
        counts: { ...PM_FIXTURE_PAYLOAD.counts, total: 0 },
        recentProjects: [],
      },
    });
    expect(empty.isEmpty).toBe(true);
    const normal = mapPmDashboard({ data: PM_FIXTURE_PAYLOAD });
    expect(normal.statusBars.every((b) => b.count > 0)).toBe(true);
    expect(normal.statusBars.find((b) => b.status === "ACTIVE")?.href).toBe("/projects?status=ACTIVE");
  });

  it("caps the queue and reports the real total", () => {
    const items = Array.from({ length: 12 }, (_, i) => ({
      id: `m${i}`,
      projectId: `p${i}`,
      projectCode: `D-${i}`,
      projectTitle: "Demo",
      title: `Item ${i}`,
      status: "PLANNED",
      plannedEnd: `2026-01-${String(10 + (i % 9)).padStart(2, "0")}`,
      classification: "overdue" as const,
      meaning: "planned_not_completed" as const,
    }));
    const m = mapPmDashboard({
      data: {
        ...PM_FIXTURE_PAYLOAD,
        milestones: { overdue: 12, dueWithin14Days: 0, items, meaning: "planned_not_completed" },
      },
    });
    expect(m.queue).toHaveLength(8);
    expect(m.queueTotal).toBeGreaterThanOrEqual(12);
  });
});
