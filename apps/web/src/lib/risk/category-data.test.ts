import { describe, expect, it } from "vitest";

import { buildCategoryRows, categoryTotalAssessed } from "./category-data";
import type { RiskOverviewDto } from "./types";

// Fixed input. Expected values follow the original category-breakdown formulas.
const OVERVIEW = {
  counts: { assessed: 8 },
  categories: { DELAY: { highPlusCount: 3 }, BUDGET: { highPlusCount: 8 }, SCHEDULE: { highPlusCount: 9 } },
} as unknown as RiskOverviewDto;

describe("category exposure data (parity with the original chart)", () => {
  it("computes count, rounded percent (capped at 100) and text per category in the original order", () => {
    expect(buildCategoryRows(OVERVIEW).map((r) => [r.key, r.count, r.pct, r.text])).toEqual([
      ["DELAY", 3, 38, "3 (38%)"],
      ["PROGRESS", 0, 0, "0 (0%)"],
      ["BUDGET", 8, 100, "8 (100%)"],
      ["SCHEDULE", 9, 100, "9 (100%)"],
      ["COORDINATION", 0, 0, "0 (0%)"],
    ]);
  });

  it("uses 1 as the divisor when assessed is 0 or missing, as before", () => {
    expect(categoryTotalAssessed(null)).toBe(1);
    expect(categoryTotalAssessed({ counts: { assessed: 0 } } as unknown as RiskOverviewDto)).toBe(1);
  });
});
