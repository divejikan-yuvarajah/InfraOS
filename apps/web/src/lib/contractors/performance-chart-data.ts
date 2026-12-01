/**
 * Pure data mapping for the contractor delay bars and adherence line in profile-performance.tsx.
 * Extracted with no logic change: the adherence value after each completed project is the share
 * of projects so far with delayDays === 0, as a percentage (unrounded), in finish order.
 */

export interface DelayPoint {
  projectCode: string;
  at: string;
  delayDays: number;
}

export type DelayRow = {
  projectCode: string;
  index: number;
  delayDays: number;
};

export type AdherenceRow = {
  projectCode: string;
  index: number;
  /** Running on-time share in percent (0 to 100). */
  onTimePct: number;
};

export function buildDelayRows(points: readonly DelayPoint[]): DelayRow[] {
  return points.map((p, i) => ({ projectCode: p.projectCode, index: i + 1, delayDays: p.delayDays }));
}

export function buildAdherenceRows(points: readonly DelayPoint[]): AdherenceRow[] {
  return points.map((p, i) => ({
    projectCode: p.projectCode,
    index: i + 1,
    onTimePct: (points.slice(0, i + 1).filter((q) => q.delayDays === 0).length / (i + 1)) * 100,
  }));
}

/** Both charts were drawn only with at least this many real points. */
export const MIN_PERFORMANCE_POINTS = 3;
