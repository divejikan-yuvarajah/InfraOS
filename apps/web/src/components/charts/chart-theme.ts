/**
 * Shared chart theme (Phase 4d). Pure values only, no recharts import.
 * Runtime colours come from CSS tokens scoped to [data-app-shell] (see styles/tokens.css).
 * CHART_HEX mirrors those tokens so contrast tests can check them.
 */

export const CHART_SERIES = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
] as const;

export const CHART_HEX = {
  series: ["#1f6fb2", "#c4540a", "#1b8a63", "#7b4fb5", "#a67c00", "#5a6872"],
  grid: "#e2e8f0",
  axisLine: "#cbd5e1",
  axisText: "#5b6672",
  canvas: "#ffffff",
} as const;

export const CHART_DARK_HEX = {
  series: ["#5ba8e6", "#ff8c4c", "#45c492", "#b28cf0", "#e6b83a", "#94a3b8"],
  grid: "#2d3948",
  axisLine: "#3d4d61",
  axisText: "#94a3b8",
  tooltipBg: "#1b2532",
  tooltipText: "#f1f5f9",
  canvas: "#141c27",
} as const;

export const CHART_VARS = {
  grid: "var(--chart-grid)",
  axisLine: "var(--chart-axis-line)",
  axisText: "var(--chart-axis-text)",
  tooltipBg: "var(--chart-tooltip-bg)",
  tooltipBorder: "var(--chart-tooltip-border)",
  tooltipText: "var(--chart-tooltip-text)",
  areaOpacity: 0.12,
} as const;

export const AXIS_FONT_SIZE = 12;
export const CHART_MOTION_MS = 250;
export const NARROW_PX = 640;
export const MIN_CHART_HEIGHT = 220;
/** Dots show on lines only when there are this many points or fewer. */
export const MAX_DOT_POINTS = 12;
/** Monotone interpolation needs at least this many points, otherwise lines stay straight. */
export const MIN_CURVE_POINTS = 4;

export type ChartDatum = Record<string, string | number | null | undefined>;

export type ChartSeries = {
  key: string;
  label: string;
  /** Override the palette colour. Prefer the default categorical palette. */
  color?: string;
};

export function seriesColor(series: ChartSeries, index: number): string {
  return series.color ?? CHART_SERIES[index % CHART_SERIES.length]!;
}

export function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/** True only when at least one visible series has a real number. Null or missing never counts as zero. */
export function hasPlottableData(data: readonly ChartDatum[], series: readonly ChartSeries[]): boolean {
  return data.some((row) => series.some((s) => isFiniteNumber(row[s.key])));
}

export function lineType(pointCount: number): "monotone" | "linear" {
  return pointCount >= MIN_CURVE_POINTS ? "monotone" : "linear";
}

export function showDots(pointCount: number): boolean {
  return pointCount <= MAX_DOT_POINTS;
}

/** Shorten a long label for an axis tick. The full label stays available through a title or tooltip. */
export function truncateLabel(label: string, max: number): string {
  const chars = Array.from(label);
  return chars.length <= max ? label : `${chars.slice(0, Math.max(1, max - 1)).join("")}…`;
}

export function percentShare(value: number, total: number): number | null {
  return total > 0 ? Math.round((value / total) * 1000) / 10 : null;
}
