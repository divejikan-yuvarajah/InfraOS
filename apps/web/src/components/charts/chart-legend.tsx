"use client";

import { cn } from "cn";

import { seriesColor, type ChartSeries } from "./chart-theme";

/** Clickable legend. Each item shows a swatch, the label text and optionally a value, so colour is never the only cue. */
export function ChartLegend({
  series,
  hidden,
  onToggle,
  values,
  className,
}: {
  series: readonly ChartSeries[];
  hidden: ReadonlySet<string>;
  onToggle: (key: string) => void;
  /** Optional value text per series key, for example "42 (31%)". */
  values?: Readonly<Record<string, string>>;
  className?: string;
}) {
  return (
    <ul className={cn("mt-3 flex flex-wrap items-center gap-x-4 gap-y-1", className)} aria-label="Chart legend">
      {series.map((s, i) => {
        const off = hidden.has(s.key);
        return (
          <li key={s.key}>
            <button
              type="button"
              aria-pressed={!off}
              onClick={() => onToggle(s.key)}
              title={s.label}
              className={cn(
                "inline-flex max-w-[14rem] items-center gap-1.5 rounded px-1 py-0.5 text-sm text-text-secondary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring",
                off && "opacity-50",
              )}
            >
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-sm"
                style={{ background: seriesColor(s, i) }}
              />
              <span className={cn("truncate", off && "line-through")}>{s.label}</span>
              {values?.[s.key] ? <span className="tabular-nums text-text">{values[s.key]}</span> : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
