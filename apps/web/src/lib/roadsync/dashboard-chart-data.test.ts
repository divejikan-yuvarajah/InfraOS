import { describe, expect, it } from "vitest";

import {
  agingMax,
  buildAgingRows,
  compareBarPct,
  donutPercent,
  donutTotal,
  hasSparkline,
  realSparkPoints,
  sparkDomain,
} from "./dashboard-chart-data";

describe("sparkline data (parity with the original Sparkline)", () => {
  it("needs at least 2 real points", () => {
    expect(hasSparkline([null, 3])).toBe(false);
    expect(hasSparkline([1, null, 3])).toBe(true);
  });

  it("keeps the original index of each real point (gaps stay gaps)", () => {
    expect(realSparkPoints([4, null, 6, null, 9])).toEqual([{ i: 0, v: 4 }, { i: 2, v: 6 }, { i: 4, v: 9 }]);
  });

  it("uses min and max as the range and centres a flat line", () => {
    expect(sparkDomain([4, null, 9, 6])).toEqual([4, 9]);
    expect(sparkDomain([5, 5, 5])).toEqual([4, 6]);
  });
});

describe("donut data (parity with the original Donut)", () => {
  const items = [
    { key: "a", label: "A", n: 5 },
    { key: "b", label: "B", n: 3 },
    { key: "c", label: "C", n: 1 },
  ];

  it("keeps the original total and rounded percent shares", () => {
    expect(donutTotal(items)).toBe(9);
    expect(items.map((it) => donutPercent(it.n, 9))).toEqual([56, 33, 11]);
  });

  it("has a zero total for no data, which the caller shows as an empty message", () => {
    expect(donutTotal([])).toBe(0);
  });
});

describe("compare bars data (parity with the original CompareBars)", () => {
  it("clamps to 100 percent and treats max 0 as 1", () => {
    expect(compareBarPct(50, 200)).toBe(25);
    expect(compareBarPct(300, 200)).toBe(100);
    expect(compareBarPct(2, 0)).toBe(100);
  });

  it("returns null, not 0, for a missing value", () => {
    expect(compareBarPct(null, 100)).toBeNull();
  });
});

describe("aging bars data (parity with the original AgingBars)", () => {
  const buckets: { fromDays: number; toDays: number | null; count: number; byBand: Record<string, number> }[] = [
    { fromDays: 0, toDays: 7, count: 5, byBand: { critical: 2, low: 3 } },
    { fromDays: 8, toDays: null, count: 0, byBand: {} },
  ];

  it("keeps one row per bucket with only the bands that have conflicts", () => {
    expect(buildAgingRows(buckets, (b) => `${b.fromDays}+`)).toEqual([
      { fromDays: 0, label: "0+", count: 5, critical: 2, low: 3 },
      { fromDays: 8, label: "8+", count: 0 },
    ]);
  });

  it("keeps the original scale: largest bucket count, minimum 1", () => {
    expect(agingMax(buckets)).toBe(5);
    expect(agingMax([])).toBe(1);
  });
});
