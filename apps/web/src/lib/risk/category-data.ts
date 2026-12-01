import type { RiskFactorCategory, RiskOverviewDto } from "./types";
import { CATEGORY_LABELS } from "./view";

/**
 * Pure data mapping for the category risk exposure chart.
 * Extracted from components/risk/category-breakdown.tsx with no logic change:
 * count = highPlusCount ?? 0, total = counts.assessed || 1, pct = min(100, round(count / total * 100)).
 */

export const ORDERED_CATEGORIES: RiskFactorCategory[] = ["DELAY", "PROGRESS", "BUDGET", "SCHEDULE", "COORDINATION"];

export type CategoryRow = {
  key: RiskFactorCategory;
  label: string;
  count: number;
  pct: number;
  /** Ready-made label, for example "4 (13%)". Same text the original rows showed. */
  text: string;
};

export function categoryTotalAssessed(overview?: RiskOverviewDto | null): number {
  return overview?.counts?.assessed || 1;
}

export function buildCategoryRows(overview?: RiskOverviewDto | null): CategoryRow[] {
  const categories: Partial<Record<RiskFactorCategory, { highPlusCount?: number }>> = overview?.categories ?? {};
  const totalAssessed = categoryTotalAssessed(overview);
  return ORDERED_CATEGORIES.map((cat) => {
    const count = categories[cat]?.highPlusCount ?? 0;
    const pct = Math.min(100, Math.round((count / totalAssessed) * 100));
    return { key: cat, label: CATEGORY_LABELS[cat] ?? cat, count, pct, text: `${count} (${pct}%)` };
  });
}
