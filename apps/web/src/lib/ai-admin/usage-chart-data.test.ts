import { describe, expect, it } from "vitest";

import { buildUsageRows, maxDayTotal } from "./usage-chart-data";

// Fixed input. Expected values follow the original usage-charts logic (Number(row[f] ?? 0), day.slice(5)).
const DAILY = [
  { day: "2026-03-01", qa: 4, summary: 2 },
  { day: "2026-03-02", copilot: 10, vision: 1, extraction: 0 },
  { day: "2026-03-03" },
];

describe("AI usage chart data (parity with the original chart)", () => {
  it("maps each day to numeric feature values with absent features as 0 and a MM-DD label", () => {
    const rows = buildUsageRows(DAILY);
    expect(rows.map((r) => r.label)).toEqual(["03-01", "03-02", "03-03"]);
    expect(rows[0]).toMatchObject({ day: "2026-03-01", qa: 4, summary: 2, vision: 0, copilot: 0 });
    expect(rows[1]).toMatchObject({ copilot: 10, vision: 1, extraction: 0, qa: 0 });
    expect(rows[2]).toMatchObject({ qa: 0, copilot: 0 });
  });

  it("keeps the original largest daily total, minimum 1", () => {
    expect(maxDayTotal(DAILY)).toBe(11);
    expect(maxDayTotal([])).toBe(1);
    expect(maxDayTotal([{ day: "2026-03-03" }])).toBe(1);
  });
});
