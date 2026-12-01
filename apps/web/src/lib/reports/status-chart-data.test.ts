import { describe, expect, it } from "vitest";

import { buildStatusBarRows, statusBarMax } from "./status-chart-data";

const DATA = [
  { status: "ACTIVE", count: 12 },
  { status: "DRAFT", count: 3 },
  { status: "COMPLETED", count: 0 },
];

describe("reports status bar data (parity with the original chart)", () => {
  it("keeps row order, labels and counts unchanged, including a real zero count", () => {
    expect(buildStatusBarRows(DATA)).toEqual(DATA);
  });

  it("keeps the original scale: largest count, minimum 1", () => {
    expect(statusBarMax(DATA)).toBe(12);
    expect(statusBarMax([])).toBe(1);
    expect(statusBarMax([{ status: "X", count: 0 }])).toBe(1);
  });
});
