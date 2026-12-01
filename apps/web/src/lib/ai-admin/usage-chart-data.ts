import { AI_FEATURE_KEYS } from "@infraos/shared-types";

import type { AiFeatureKey, AiUsageAgencyDto } from "./types";

/**
 * Pure data mapping for the AI usage daily chart.
 * Extracted from components/ai-admin/usage-charts.tsx with no logic change:
 * each feature value is Number(row[feature] ?? 0), the day label is day.slice(5),
 * and the original stack scale was the largest daily total (minimum 1).
 */

type DailyRow = AiUsageAgencyDto["dailyChart"][number];

export type UsageChartRow = { day: string; label: string } & Record<AiFeatureKey, number>;

export function buildUsageRows(rows: readonly DailyRow[]): UsageChartRow[] {
  return rows.map((row) => {
    const out = { day: row.day, label: row.day.slice(5) } as UsageChartRow;
    for (const f of AI_FEATURE_KEYS) out[f] = Number(row[f] ?? 0);
    return out;
  });
}

export function maxDayTotal(rows: readonly DailyRow[]): number {
  let max = 1;
  for (const row of rows) {
    let sum = 0;
    for (const f of AI_FEATURE_KEYS) sum += Number(row[f] ?? 0);
    if (sum > max) max = sum;
  }
  return max;
}
