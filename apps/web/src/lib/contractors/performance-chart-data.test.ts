import { describe, expect, it } from "vitest";

import { buildAdherenceRows, buildDelayRows } from "./performance-chart-data";

// Fixed input. Expected values follow the original AdherenceLine formula.
const POINTS = [
  { projectCode: "P-1", at: "2026-01-10", delayDays: 0 },
  { projectCode: "P-2", at: "2026-02-10", delayDays: 12 },
  { projectCode: "P-3", at: "2026-03-10", delayDays: 0 },
  { projectCode: "P-4", at: "2026-04-10", delayDays: 5 },
];

describe("contractor performance chart data (parity with the original charts)", () => {
  it("keeps each project's delay in finish order", () => {
    expect(buildDelayRows(POINTS).map((r) => [r.projectCode, r.delayDays])).toEqual([
      ["P-1", 0],
      ["P-2", 12],
      ["P-3", 0],
      ["P-4", 5],
    ]);
  });

  it("computes the running on-time share exactly as before", () => {
    expect(buildAdherenceRows(POINTS).map((r) => r.onTimePct)).toEqual([100, 50, (2 / 3) * 100, 50]);
  });

  it("returns nothing for no points", () => {
    expect(buildDelayRows([])).toEqual([]);
    expect(buildAdherenceRows([])).toEqual([]);
  });
});
