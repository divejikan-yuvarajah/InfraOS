import type { ReactNode } from "react";

type TooltipRow = {
  name?: string | number;
  dataKey?: string | number;
  value?: unknown;
  color?: string;
};

/** Tooltip card: title, then each series with a colour swatch, label and formatted value. */
export function ChartTooltip({
  active,
  payload,
  label,
  formatValue,
  formatLabel,
  footer,
}: {
  active?: boolean;
  payload?: readonly TooltipRow[];
  label?: string | number;
  formatValue?: (value: number, key: string) => string;
  formatLabel?: (label: string | number | undefined) => string;
  footer?: ReactNode;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const rows = payload.filter((p) => typeof p.value === "number" && Number.isFinite(p.value as number));
  if (rows.length === 0) return null;
  const title = formatLabel ? formatLabel(label) : label === undefined ? "" : String(label);
  return (
    <div
      className="max-w-xs rounded-md border px-3 py-2 text-sm"
      style={{
        background: "var(--chart-tooltip-bg)",
        borderColor: "var(--chart-tooltip-border)",
        color: "var(--chart-tooltip-text)",
      }}
    >
      {title ? <p className="mb-1 font-medium">{title}</p> : null}
      <ul className="space-y-0.5">
        {rows.map((row, i) => {
          const key = String(row.dataKey ?? row.name ?? i);
          const value = row.value as number;
          return (
            <li key={key} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ background: row.color }} />
              <span className="min-w-0 flex-1 truncate">{row.name ?? key}</span>
              <span className="tabular-nums">{formatValue ? formatValue(value, key) : value}</span>
            </li>
          );
        })}
      </ul>
      {footer ? <div className="mt-1 text-text-secondary">{footer}</div> : null}
    </div>
  );
}
