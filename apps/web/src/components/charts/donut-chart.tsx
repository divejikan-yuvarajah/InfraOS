"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { ChartLegend } from "./chart-legend";
import { useSeriesToggle, usePrefersReducedMotion } from "./chart-hooks";
import { CHART_MOTION_MS, MIN_CHART_HEIGHT, isFiniteNumber, percentShare, seriesColor } from "./chart-theme";
import { ChartTooltip } from "./chart-tooltip";

export type DonutDatum = { key: string; label: string; value: number | null };

export type DonutChartProps = {
  data: readonly DonutDatum[];
  ariaLabel: string;
  /** Text under the total in the centre, for example "projects". */
  centerLabel?: string;
  height?: number;
  formatValue?: (value: number) => string;
  /** "integer" rounds shares to whole percent. Default shows one decimal. */
  shareRounding?: "integer" | "tenth";
  /** Fixed pixel size. Used by tests and previews. */
  fixedSize?: { width: number; height: number };
};

/**
 * Donut with the total in the centre and a legend that shows each category's value and share.
 * Only the categories passed in are drawn. A null value is listed as "Not available", never as 0.
 */
export function DonutChart({ data, ariaLabel, centerLabel, height = 220, formatValue, shareRounding = "tenth", fixedSize }: DonutChartProps) {
  const { hidden, toggle } = useSeriesToggle();
  const reduced = usePrefersReducedMotion();
  const fmt = (v: number) => (formatValue ? formatValue(v) : String(v));
  const shown = data.filter((d) => !hidden.has(d.key) && isFiniteNumber(d.value) && d.value > 0);
  const total = shown.reduce((n, d) => n + (d.value as number), 0);
  const series = data.map((d) => ({ key: d.key, label: d.label }));
  const values: Record<string, string> = {};
  for (const d of data) {
    if (!isFiniteNumber(d.value)) values[d.key] = "Not available";
    else {
      const share = shareRounding === "integer" && total > 0 ? Math.round((d.value / total) * 100) : percentShare(d.value, total);
      values[d.key] = share === null || hidden.has(d.key) ? fmt(d.value) : `${fmt(d.value)} (${share}%)`;
    }
  }
  if (shown.length === 0) return <ChartLegend series={series} hidden={hidden} onToggle={toggle} values={values} />;

  const pie = (
    <PieChart {...(fixedSize ? { width: fixedSize.width, height: fixedSize.height } : {})}>
      <Tooltip content={<ChartTooltip formatValue={(v) => fmt(v)} />} />
      <Pie data={shown as { key: string; label: string; value: number }[]} dataKey="value" nameKey="label" innerRadius="62%" outerRadius="92%" paddingAngle={shown.length > 1 ? 1 : 0} stroke="var(--surface)" strokeWidth={2} isAnimationActive={!reduced} animationDuration={CHART_MOTION_MS}>
        {shown.map((d) => (
          <Cell key={d.key} fill={seriesColor({ key: d.key, label: d.label }, data.findIndex((x) => x.key === d.key))} />
        ))}
      </Pie>
    </PieChart>
  );

  return (
    <div role="img" aria-label={ariaLabel}>
      <div className="relative">
        {fixedSize ? pie : <ResponsiveContainer width="100%" height={Math.max(height, MIN_CHART_HEIGHT)}>{pie}</ResponsiveContainer>}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tabular-nums text-text">{fmt(total)}</span>
          {centerLabel ? <span className="text-xs text-text-secondary">{centerLabel}</span> : null}
        </div>
      </div>
      <ChartLegend series={series} hidden={hidden} onToggle={toggle} values={values} />
      <table className="sr-only">
        <caption>{ariaLabel}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th scope="row">{d.label}</th>
              <td>{isFiniteNumber(d.value) ? fmt(d.value) : "Not available"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
