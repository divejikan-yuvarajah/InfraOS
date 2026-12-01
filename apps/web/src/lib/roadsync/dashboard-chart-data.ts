import { BAND_ORDER } from "./dashboard";
import type { Band } from "./assessment";

/**
 * Pure data mapping for the RoadSync dashboard charts (sparkline, donut, compare bars, aging bars).
 * Extracted from components/roadsync/dashboard-charts.tsx with no logic change.
 */

// ---------- sparkline ----------

export interface SparkPoint {
  i: number;
  v: number | null;
}

/** One point per input value. Null stays null: the original drew a line through the real points only. */
export function sparkPoints(values: readonly (number | null)[]): SparkPoint[] {
  return values.map((v, i) => ({ i, v }));
}

export function realSparkPoints(values: readonly (number | null)[]): { i: number; v: number }[] {
  return sparkPoints(values).filter((p): p is { i: number; v: number } => p.v !== null);
}

/** Original rule: fewer than 2 real points draws no sparkline. */
export function hasSparkline(values: readonly (number | null)[]): boolean {
  return realSparkPoints(values).length >= 2;
}

/** Value range. When all real values are equal the original centred the line, so the range is widened by 1 each side. */
export function sparkDomain(values: readonly (number | null)[]): [number, number] {
  const real = realSparkPoints(values);
  const lo = Math.min(...real.map((p) => p.v));
  const hi = Math.max(...real.map((p) => p.v));
  return lo === hi ? [lo - 1, hi + 1] : [lo, hi];
}

// ---------- donut ----------

export interface DonutItem {
  key: string;
  label: string;
  n: number;
}

export function donutTotal(items: readonly DonutItem[]): number {
  return items.reduce((a, b) => a + b.n, 0);
}

/** Share text exactly as before: Math.round(n / total * 100). */
export function donutPercent(n: number, total: number): number {
  return Math.round((n / total) * 100);
}

// ---------- compare bars ----------

/** Bar length in percent, clamped to 100, as before. A missing value draws no bar (null), never a zero bar. */
export function compareBarPct(value: number | null, max: number): number | null {
  return value === null ? null : Math.min(100, (value / (max || 1)) * 100);
}

// ---------- aging bars ----------

export interface AgingBucket {
  fromDays: number;
  toDays: number | null;
  count: number;
  byBand: Record<string, number>;
}

export type AgingRow = { fromDays: number; label: string; count: number } & Partial<Record<Band, number>>;

/** One row per bucket with the per-band counts. Bands with no conflicts are left out, as before. */
export function buildAgingRows(buckets: readonly AgingBucket[], label: (b: AgingBucket) => string): AgingRow[] {
  return buckets.map((b) => {
    const row: AgingRow = { fromDays: b.fromDays, label: label(b), count: b.count };
    for (const band of BAND_ORDER) if (b.byBand[band]) row[band] = b.byBand[band];
    return row;
  });
}

export function agingMax(buckets: readonly AgingBucket[]): number {
  return Math.max(1, ...buckets.map((b) => b.count));
}
