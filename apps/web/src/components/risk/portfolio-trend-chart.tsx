"use client";

import { useMemo } from "react";

import { ChartCard } from "@/components/charts/chart-card";
import { BarChart } from "@/components/charts/lazy";
import { LEVEL_CONFIG } from "@/lib/risk/view";
import {
  TREND_LEVEL_COLOR,
  buildTrendRows,
  hasEnoughTrendHistory,
  type TrendPoint,
} from "@/lib/risk/trend-data";

export function PortfolioTrendChart({
  points,
  insufficientHistory,
  className = "",
}: {
  points?: TrendPoint[];
  insufficientHistory?: boolean;
  className?: string;
}) {
  const data = useMemo(() => points ?? [], [points]);
  const enough = hasEnoughTrendHistory(data, insufficientHistory);
  const rows = useMemo(() => buildTrendRows(data), [data]);

  // Stack order bottom to top: Low, Moderate, High, Critical (same as the original chart).
  const series = (["LOW", "MODERATE", "HIGH", "CRITICAL"] as const).map((level) => ({
    key: level,
    label: LEVEL_CONFIG[level].label,
    color: TREND_LEVEL_COLOR[level],
  }));

  return (
    <ChartCard
      className={className}
      title={enough ? "Portfolio Risk Trend" : "Collecting Historical Risk Trend"}
      description={enough ? "Weekly distribution of projects by risk level" : undefined}
      status={enough ? "ready" : "empty"}
      emptyText={`${data.length} weekly snapshot${data.length === 1 ? "" : "s"} recorded. A minimum of 3 consecutive weekly snapshots are required to plot longitudinal risk drift.`}
    >
      <BarChart
        data={rows}
        xKey="label"
        xLabel="Week starting"
        series={series}
        stacked
        ariaLabel="Weekly portfolio risk trend: projects per risk level for each week"
        formatValue={(v) => String(v)}
        height={240}
      />
    </ChartCard>
  );
}
