/**
 * Pure data mapping for the portfolio risk trend chart.
 * Extracted from components/risk/portfolio-trend-chart.tsx with no logic change:
 * counts default to 0 when a level is absent from a weekly snapshot, the week label is
 * weekStart.slice(5, 10), and the stack height scale is the largest weekly total (minimum 1).
 */

export interface TrendPoint {
  weekStart: string;
  counts: Record<string, number>;
}

export type TrendRow = {
  weekStart: string;
  label: string;
  CRITICAL: number;
  HIGH: number;
  MODERATE: number;
  LOW: number;
};

/** A weekly trend needs at least this many snapshots. Same threshold the chart always used. */
export const MIN_TREND_SNAPSHOTS = 3;

export function hasEnoughTrendHistory(points: readonly TrendPoint[], insufficientHistory?: boolean): boolean {
  return !insufficientHistory && points.length >= MIN_TREND_SNAPSHOTS;
}

export function buildTrendRows(points: readonly TrendPoint[]): TrendRow[] {
  return points.map((pt) => ({
    weekStart: pt.weekStart,
    label: pt.weekStart.slice(5, 10),
    CRITICAL: pt.counts.CRITICAL ?? 0,
    HIGH: pt.counts.HIGH ?? 0,
    MODERATE: pt.counts.MODERATE ?? 0,
    LOW: pt.counts.LOW ?? 0,
  }));
}

/** Largest weekly total across all count keys, minimum 1. Identical to the original maxTotal. */
export function trendMaxTotal(points: readonly TrendPoint[]): number {
  return Math.max(
    1,
    ...points.map((p) => Object.values(p.counts).reduce((sum, count) => sum + (count || 0), 0)),
  );
}

/** Colours per risk level. Risk level is a status meaning, so status tokens apply. Labels always accompany them. */
export const TREND_LEVEL_COLOR = {
  LOW: "var(--status-success-fg)",
  MODERATE: "var(--status-warning-fg)",
  HIGH: "var(--status-danger-border)",
  CRITICAL: "var(--status-danger-fg)",
} as const;
