"use client";

import dynamic from "next/dynamic";

/**
 * Lazy-loaded chart exports. Pages import charts from here so recharts stays out of the main bundle.
 * The chart code loads on the client only, after the page has rendered.
 */
function ChartLoading() {
  return <div role="status" aria-busy="true" aria-label="Loading chart" className="h-[220px] animate-pulse rounded-md bg-surface-muted" />;
}

export const BarChart = dynamic(() => import("./bar-chart").then((m) => m.BarChart), { ssr: false, loading: ChartLoading });
export const LineAreaChart = dynamic(() => import("./line-area-chart").then((m) => m.LineAreaChart), { ssr: false, loading: ChartLoading });
export const DonutChart = dynamic(() => import("./donut-chart").then((m) => m.DonutChart), { ssr: false, loading: ChartLoading });

export const Sparkline = dynamic(() => import("./sparkline").then((m) => m.Sparkline), {
  ssr: false,
  loading: () => <span aria-hidden="true" className="inline-block h-7 w-24" />,
});

export type { BarChartProps } from "./bar-chart";
export type { LineAreaChartProps } from "./line-area-chart";
export type { DonutChartProps, DonutDatum } from "./donut-chart";
