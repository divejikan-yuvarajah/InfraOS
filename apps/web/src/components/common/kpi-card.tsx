import type { ReactNode } from "react";
import {
  MinusCircleIcon,
  MinusIcon,
  TrendingDownIcon,
  TrendingUpIcon,
} from "lucide-react";
import { cn } from "cn";

export type KpiDeltaTone = "positive" | "negative" | "neutral";

export type KpiCardProps = {
  label: string;
  value?: ReactNode;
  delta?: {
    value: string;
    tone?: KpiDeltaTone;
  };
  helperText?: string;
  loading?: boolean;
  unavailable?: boolean;
  unavailableReason?: string;
  className?: string;
};

const DELTA_STYLE: Record<KpiDeltaTone, string> = {
  positive: "text-status-success-fg",
  negative: "text-status-danger-fg",
  neutral: "text-text-muted",
};

function DeltaIndicator({
  value,
  tone = "neutral",
}: {
  value: string;
  tone?: KpiDeltaTone;
}) {
  const Icon =
    tone === "positive"
      ? TrendingUpIcon
      : tone === "negative"
        ? TrendingDownIcon
        : MinusIcon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs font-medium tabular-nums",
        DELTA_STYLE[tone],
      )}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span>{value}</span>
    </span>
  );
}

/**
 * Calm, border-framed KPI card for authenticated dashboards.
 * Supports loading and honest unavailable states (never fabricates zero or live trends).
 */
export function KpiCard({
  label,
  value,
  delta,
  helperText,
  loading = false,
  unavailable = false,
  unavailableReason,
  className,
}: KpiCardProps) {
  if (loading) {
    return (
      <div
        role="status"
        aria-label={`Loading ${label}`}
        data-slot="kpi-card"
        data-state="loading"
        className={cn(
          "flex flex-col gap-3 rounded-lg border border-border bg-surface p-5",
          className,
        )}
      >
        <div className="h-4 w-28 rounded-sm bg-surface-muted motion-safe:animate-pulse" />
        <div className="h-8 w-24 rounded-sm bg-surface-muted motion-safe:animate-pulse" />
        <div className="h-3.5 w-36 rounded-sm bg-surface-muted motion-safe:animate-pulse" />
      </div>
    );
  }

  const isUnavailable = unavailable || value === undefined || value === null;

  if (isUnavailable) {
    return (
      <div
        data-slot="kpi-card"
        data-state="unavailable"
        className={cn(
          "flex h-full flex-col justify-between gap-2 rounded-lg border border-border bg-surface p-4 sm:p-5",
          className,
        )}
      >
        <span className="type-label text-text-secondary">{label}</span>
        <div className="flex items-center gap-2 text-text-muted">
          <MinusCircleIcon aria-hidden="true" className="size-4 shrink-0" />
          <span className="text-base font-medium">Unavailable</span>
        </div>
        <p className="type-caption">
          {unavailableReason ?? helperText ?? "Data is currently unavailable."}
        </p>
      </div>
    );
  }

  return (
    <div
      data-slot="kpi-card"
      data-state="ready"
      className={cn(
        "flex h-full flex-col justify-between gap-2 rounded-lg border border-border bg-surface p-4 sm:p-5",
        className,
      )}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="type-label text-text-secondary">{label}</span>
        {delta ? <DeltaIndicator value={delta.value} tone={delta.tone} /> : null}
      </div>
      <div className="type-metric text-text text-[clamp(1.375rem,1.8vw,1.75rem)]">{value}</div>
      {helperText ? <p className="type-caption">{helperText}</p> : null}
    </div>
  );
}
