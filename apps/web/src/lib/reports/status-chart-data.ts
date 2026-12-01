/**
 * Pure data mapping for the "Projects by status" bar chart in reports-client.tsx.
 * The original chart drew one bar per { status, count } row, scaled to the largest count (minimum 1),
 * with the raw status text as the label. This keeps that mapping and order unchanged.
 */

export type StatusCountRow = {
  status: string;
  count: number;
};

export function buildStatusBarRows(data: readonly StatusCountRow[]): StatusCountRow[] {
  return data.map((d) => ({ status: d.status, count: d.count }));
}

/** Largest bar value, minimum 1. Same scale the original chart used. */
export function statusBarMax(data: readonly StatusCountRow[]): number {
  return Math.max(1, ...data.map((d) => d.count));
}
