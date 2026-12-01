import { describe, expect, it } from "vitest";

import { buildTrendRows, hasEnoughTrendHistory, trendMaxTotal, type TrendPoint } from "./trend-data";

// Fixed inputs. Expected values were computed with the original portfolio-trend-chart logic.
const POINTS: TrendPoint[] = [
  { weekStart: "2026-03-02T00:00:00.000Z", counts: { CRITICAL: 1, HIGH: 2, MODERATE: 3, LOW: 4 } },
  { weekStart: "2026-03-09T00:00:00.000Z", counts: { HIGH: 5, LOW: 1 } },
  { weekStart: "2026-03-16T00:00:00.000Z", counts: { CRITICAL: 2, MODERATE: 2, NOT_ASSESSABLE: 7 } },
];

describe("portfolio trend data (parity with the original chart)", () => {
  it("maps weekly counts and labels exactly as the original did", () => {
    expect(buildTrendRows(POINTS)).toEqual([
      { weekStart: "2026-03-02T00:00:00.000Z", label: "03-02", CRITICAL: 1, HIGH: 2, MODERATE: 3, LOW: 4 },
      { weekStart: "2026-03-09T00:00:00.000Z", label: "03-09", CRITICAL: 0, HIGH: 5, MODERATE: 0, LOW: 1 },
      { weekStart: "2026-03-16T00:00:00.000Z", label: "03-16", CRITICAL: 2, HIGH: 0, MODERATE: 2, LOW: 0 },
    ]);
  });

  it("keeps the original max total (sum of all count keys, minimum 1)", () => {
    expect(trendMaxTotal(POINTS)).toBe(11);
    expect(trendMaxTotal([])).toBe(1);
    expect(trendMaxTotal([{ weekStart: "2026-03-02", counts: {} }])).toBe(1);
  });

  it("requires 3 snapshots and honours insufficientHistory", () => {
    expect(hasEnoughTrendHistory(POINTS)).toBe(true);
    expect(hasEnoughTrendHistory(POINTS.slice(0, 2))).toBe(false);
    expect(hasEnoughTrendHistory(POINTS, true)).toBe(false);
  });
});
