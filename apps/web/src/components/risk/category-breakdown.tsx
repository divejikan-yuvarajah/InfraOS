"use client";

import { useMemo } from "react";

import { ChartCard } from "@/components/charts/chart-card";
import { BarChart } from "@/components/charts/lazy";
import { buildCategoryRows } from "@/lib/risk/category-data";
import type { RiskOverviewDto } from "@/lib/risk/types";

export function CategoryBreakdown({
  overview,
  selectedCategory,
  onSelectCategory,
  className = "",
}: {
  overview?: RiskOverviewDto | null;
  selectedCategory?: string;
  onSelectCategory: (cat?: string) => void;
  className?: string;
}) {
  const rows = useMemo(() => buildCategoryRows(overview), [overview]);

  return (
    <ChartCard
      className={className}
      title="Category Risk Exposure"
      description="Projects flagged High or above, by risk category"
      status={overview ? "ready" : "unavailable"}
      unavailableText="Category exposure is not available yet."
    >
      <BarChart
        data={rows}
        xKey="label"
        xLabel="Risk category"
        series={[{ key: "count", label: "Flagged projects (High or above)", color: "var(--status-danger-fg)" }]}
        orientation="rows"
        labelKey="text"
        ariaLabel="Projects flagged High or above for each risk category"
        height={Math.max(220, rows.length * 44)}
        showLegend={false}
      />
      <div role="group" aria-label="Filter projects by risk category" className="mt-3 flex flex-wrap gap-2">
        {rows.map((row) => {
          const selected = selectedCategory === row.key;
          return (
            <button
              key={row.key}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelectCategory(selected ? undefined : row.key)}
              title={row.label}
              className={`type-label max-w-[16rem] truncate rounded-md border px-2.5 py-1 text-text-secondary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring ${
                selected ? "border-status-selected-border bg-surface-muted text-text" : "border-border bg-surface"
              }`}
            >
              {row.label} · {row.text}
            </button>
          );
        })}
      </div>
    </ChartCard>
  );
}
