"use client";

import { Bar, BarChart as RBarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartDataTable } from "./chart-data-table";
import { useIsNarrow, usePrefersReducedMotion, useSeriesToggle } from "./chart-hooks";
import { ChartLegend } from "./chart-legend";
import {
  AXIS_FONT_SIZE,
  CHART_MOTION_MS,
  CHART_VARS,
  MIN_CHART_HEIGHT,
  hasPlottableData,
  seriesColor,
  truncateLabel,
  type ChartDatum,
  type ChartSeries,
} from "./chart-theme";
import { ChartTooltip } from "./chart-tooltip";

export type BarChartProps = {
  data: readonly ChartDatum[];
  xKey: string;
  xLabel: string;
  series: readonly ChartSeries[];
  /** "columns" = vertical bars, "rows" = horizontal bars (use for long labels). */
  orientation?: "columns" | "rows";
  stacked?: boolean;
  /** Accessible summary of the chart. Required. */
  ariaLabel: string;
  height?: number;
  formatValue?: (value: number, key: string) => string;
  formatX?: (value: string) => string;
  /** Row field holding a ready-made label string for direct value labels (for example "4 (13%)"). */
  labelKey?: string;
  /** Fixed range for the value axis, for example [0, 100]. */
  valueDomain?: [number, number];
  showLegend?: boolean;
  /** Called when a bar is clicked. Keeps existing drill-down behaviour. */
  onBarClick?: (datum: ChartDatum, seriesKey: string) => void;
  /** Fixed pixel size. Used by tests and previews. Normal pages use the responsive container. */
  fixedSize?: { width: number; height: number };
};

type TickProps = { x?: number; y?: number; payload?: { value: string | number }; textAnchor?: "start" | "middle" | "end" };

function Tick({ x = 0, y = 0, payload, textAnchor = "middle", max, fmt }: TickProps & { max: number; fmt?: (v: string) => string }) {
  const full = fmt ? fmt(String(payload?.value ?? "")) : String(payload?.value ?? "");
  return (
    <g transform={`translate(${x},${y})`}>
      <title>{full}</title>
      <text dy={12} textAnchor={textAnchor} fontSize={AXIS_FONT_SIZE} fill={CHART_VARS.axisText} className="tabular-nums">
        {truncateLabel(full, max)}
      </text>
    </g>
  );
}

export function BarChart(props: BarChartProps) {
  const { data, xKey, xLabel, series, orientation = "columns", stacked = false, ariaLabel, height = 260, formatValue, formatX, onBarClick, fixedSize } = props;
  const { hidden, toggle } = useSeriesToggle();
  const narrow = useIsNarrow();
  const reduced = usePrefersReducedMotion();
  const visible = series.filter((s) => !hidden.has(s.key));
  const rows = orientation === "rows";
  const legend = props.showLegend ?? series.length > 1;
  const labels = !stacked && data.length <= 6 && visible.length === 1;
  const fmt = (v: number, key: string) => (formatValue ? formatValue(v, key) : String(v));
  const anim = { isAnimationActive: !reduced, animationDuration: CHART_MOTION_MS };

  if (!hasPlottableData(data, visible)) return legend ? <ChartLegend series={series} hidden={hidden} onToggle={toggle} /> : null;

  const body = (
    <RBarChart
      data={data as ChartDatum[]}
      layout={rows ? "vertical" : "horizontal"}
      margin={{ top: 16, right: rows ? 40 : 8, bottom: 4, left: rows ? 4 : 0 }}
      barCategoryGap={rows ? "28%" : "22%"}
      {...(fixedSize ? { width: fixedSize.width, height: fixedSize.height } : {})}
    >
      <CartesianGrid stroke={CHART_VARS.grid} horizontal={!rows} vertical={rows} />
      {rows ? (
        <>
          <XAxis type="number" domain={props.valueDomain} tick={{ fontSize: AXIS_FONT_SIZE, fill: CHART_VARS.axisText }} tickLine={false} axisLine={false} allowDecimals={false} />
          <YAxis type="category" dataKey={xKey} width={narrow ? 104 : 168} tickLine={false} axisLine={{ stroke: CHART_VARS.axisLine }} tick={<Tick max={narrow ? 14 : 24} fmt={formatX} />} interval={0} />
        </>
      ) : (
        <>
          <XAxis dataKey={xKey} tickLine={false} axisLine={{ stroke: CHART_VARS.axisLine }} minTickGap={narrow ? 28 : 10} tick={<Tick max={narrow ? 6 : 12} fmt={formatX} />} />
          <YAxis domain={props.valueDomain} tick={{ fontSize: AXIS_FONT_SIZE, fill: CHART_VARS.axisText }} tickLine={false} axisLine={false} width={44} allowDecimals={false} tickCount={narrow ? 4 : 6} tickFormatter={(v: number) => fmt(v, "")} />
        </>
      )}
      <Tooltip
        cursor={{ fill: "var(--surface-muted)" }}
        content={<ChartTooltip formatValue={fmt} formatLabel={(l) => (formatX ? formatX(String(l ?? "")) : String(l ?? ""))} />}
      />
      {visible.map((s, i) => {
        const top = i === visible.length - 1;
        const radius: [number, number, number, number] = rows ? [0, 3, 3, 0] : [3, 3, 0, 0];
        return (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.label}
            fill={seriesColor(s, series.indexOf(s))}
            stackId={stacked ? "stack" : undefined}
            radius={!stacked || top ? radius : 0}
            cursor={onBarClick ? "pointer" : undefined}
            onClick={onBarClick ? (d) => onBarClick((d as unknown as { payload: ChartDatum }).payload, s.key) : undefined}
            {...anim}
          >
            {labels ? <LabelList dataKey={props.labelKey ?? s.key} position={rows ? "right" : "top"} fontSize={AXIS_FONT_SIZE} fill={CHART_VARS.axisText} formatter={props.labelKey ? undefined : (v: unknown) => (typeof v === "number" ? fmt(v, s.key) : "")} /> : null}
          </Bar>
        );
      })}
    </RBarChart>
  );

  return (
    <div role="img" aria-label={ariaLabel}>
      {fixedSize ? body : <ResponsiveContainer width="100%" height={Math.max(height, MIN_CHART_HEIGHT)}>{body}</ResponsiveContainer>}
      {legend ? <ChartLegend series={series} hidden={hidden} onToggle={toggle} /> : null}
      <ChartDataTable caption={ariaLabel} xKey={xKey} xLabel={xLabel} data={data} series={series} formatValue={formatValue} />
    </div>
  );
}
