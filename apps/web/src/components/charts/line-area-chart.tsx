"use client";

import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartDataTable } from "./chart-data-table";
import { useIsNarrow, usePrefersReducedMotion, useSeriesToggle } from "./chart-hooks";
import { ChartLegend } from "./chart-legend";
import {
  AXIS_FONT_SIZE,
  CHART_MOTION_MS,
  CHART_VARS,
  MIN_CHART_HEIGHT,
  hasPlottableData,
  lineType,
  seriesColor,
  showDots,
  type ChartDatum,
  type ChartSeries,
} from "./chart-theme";
import { ChartTooltip } from "./chart-tooltip";

export type LineAreaChartProps = {
  data: readonly ChartDatum[];
  xKey: string;
  xLabel: string;
  series: readonly ChartSeries[];
  /** "area" adds a flat 12% fill under each line. */
  variant?: "line" | "area";
  ariaLabel: string;
  height?: number;
  formatValue?: (value: number, key: string) => string;
  formatX?: (value: string) => string;
  showLegend?: boolean;
  /** Fixed value axis range, for example [0, 100] for percentages. */
  yDomain?: [number, number];
  /** Fixed pixel size. Used by tests and previews. */
  fixedSize?: { width: number; height: number };
};

/**
 * Line or area chart. A null or missing value leaves a gap (connectNulls is off) and is never drawn as zero.
 * Monotone curves need 4 or more points, otherwise lines are straight. Dots show for 12 or fewer points.
 */
export function LineAreaChart(props: LineAreaChartProps) {
  const { data, xKey, xLabel, series, variant = "line", ariaLabel, height = 240, formatValue, formatX, fixedSize } = props;
  const { hidden, toggle } = useSeriesToggle();
  const narrow = useIsNarrow();
  const reduced = usePrefersReducedMotion();
  const visible = series.filter((s) => !hidden.has(s.key));
  const legend = props.showLegend ?? series.length > 1;
  const fmt = (v: number, key: string) => (formatValue ? formatValue(v, key) : String(v));
  const curve = lineType(data.length);
  const dots = showDots(data.length);
  const anim = { isAnimationActive: !reduced, animationDuration: CHART_MOTION_MS };

  if (!hasPlottableData(data, visible)) return legend ? <ChartLegend series={series} hidden={hidden} onToggle={toggle} /> : null;

  const common = (
    <>
      <CartesianGrid stroke={CHART_VARS.grid} vertical={false} />
      <XAxis dataKey={xKey} tickLine={false} axisLine={{ stroke: CHART_VARS.axisLine }} minTickGap={narrow ? 32 : 12} tick={{ fontSize: AXIS_FONT_SIZE, fill: CHART_VARS.axisText }} tickFormatter={formatX} />
      <YAxis domain={props.yDomain} tickLine={false} axisLine={false} width={44} tickCount={narrow ? 4 : 6} tick={{ fontSize: AXIS_FONT_SIZE, fill: CHART_VARS.axisText }} tickFormatter={(v: number) => fmt(v, "")} />
      <Tooltip content={<ChartTooltip formatValue={fmt} formatLabel={(l) => (formatX ? formatX(String(l ?? "")) : String(l ?? ""))} />} />
    </>
  );
  const margin = { top: 12, right: 12, bottom: 4, left: 0 };
  const size = fixedSize ? { width: fixedSize.width, height: fixedSize.height } : {};

  const body =
    variant === "area" ? (
      <AreaChart data={data as ChartDatum[]} margin={margin} {...size}>
        {common}
        {visible.map((s) => {
          const color = seriesColor(s, series.indexOf(s));
          return <Area key={s.key} dataKey={s.key} name={s.label} type={curve} stroke={color} strokeWidth={2} fill={color} fillOpacity={CHART_VARS.areaOpacity} dot={dots ? { r: 3, fill: color } : false} activeDot={{ r: 4 }} connectNulls={false} {...anim} />;
        })}
      </AreaChart>
    ) : (
      <LineChart data={data as ChartDatum[]} margin={margin} {...size}>
        {common}
        {visible.map((s) => {
          const color = seriesColor(s, series.indexOf(s));
          return <Line key={s.key} dataKey={s.key} name={s.label} type={curve} stroke={color} strokeWidth={2} dot={dots ? { r: 3, fill: color } : false} activeDot={{ r: 4 }} connectNulls={false} {...anim} />;
        })}
      </LineChart>
    );

  return (
    <div role="img" aria-label={ariaLabel}>
      {fixedSize ? body : <ResponsiveContainer width="100%" height={Math.max(height, MIN_CHART_HEIGHT)}>{body}</ResponsiveContainer>}
      {legend ? <ChartLegend series={series} hidden={hidden} onToggle={toggle} /> : null}
      <ChartDataTable caption={ariaLabel} xKey={xKey} xLabel={xLabel} data={data} series={series} formatValue={formatValue} />
    </div>
  );
}
