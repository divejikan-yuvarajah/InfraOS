"use client";

import { Line, LineChart, YAxis, type DotItemDotProps } from "recharts";

import { sparkDomain, sparkPoints } from "@/lib/roadsync/dashboard-chart-data";

/**
 * Small trend line for KPI tiles. Draws a line through the real points only (as the original did),
 * and marks the last real point. Callers decide whether there is enough data; nothing is drawn for empty input.
 */
export function Sparkline({ values, label, w = 96, h = 28 }: { values: readonly (number | null)[]; label: string; w?: number; h?: number }) {
  const data = sparkPoints(values);
  const lastReal = [...data].reverse().find((p) => p.v !== null)?.i;
  return (
    <span role="img" aria-label={label} className="inline-block" style={{ width: w, height: h }}>
      <LineChart width={w} height={h} data={data} margin={{ top: 3, right: 3, bottom: 3, left: 3 }}>
        <YAxis hide domain={sparkDomain(values)} />
        <Line
          dataKey="v"
          type="linear"
          stroke="var(--chart-1)"
          strokeWidth={2}
          connectNulls
          isAnimationActive={false}
          dot={(p: DotItemDotProps) =>
            p.index === lastReal && p.cx !== undefined && p.cy !== undefined ? (
              <rect key="last" x={p.cx - 3} y={p.cy - 3} width={6} height={6} fill="var(--chart-1)" transform={`rotate(45 ${p.cx} ${p.cy})`} />
            ) : (
              <g key={`d${p.index}`} />
            )
          }
        />
      </LineChart>
    </span>
  );
}
