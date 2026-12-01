import type { ReactNode } from "react";

import { StatusBadge } from "@/components/common/status-badge";
import { cn } from "cn";

import { ChartState, type ChartStatus } from "./chart-state";

/**
 * Frame for every chart: title, description, status badge or "Updated" time, actions,
 * and loading, empty, error and unavailable states. White card, 1px border, no shadow.
 */
export function ChartCard({
  title,
  description,
  updatedAt,
  badge,
  actions,
  status = "ready",
  emptyText,
  unavailableText,
  errorText,
  loadingLabel,
  onRetry,
  className,
  children,
}: {
  title: string;
  description?: string;
  /** Pre-formatted time text, for example "10:42". Shown as "Updated 10:42". Only pass a real timestamp. */
  updatedAt?: string;
  badge?: { label: string; variant?: "neutral" | "info" | "warning" | "success" | "danger" };
  actions?: ReactNode;
  status?: ChartStatus;
  emptyText?: string;
  unavailableText?: string;
  errorText?: string;
  loadingLabel?: string;
  onRetry?: () => void;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section className={cn("rounded-lg border border-border bg-surface p-4", className)} aria-label={title}>
      <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="type-card-title text-text">{title}</h3>
          {description ? <p className="text-sm text-text-secondary">{description}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {badge ? <StatusBadge variant={badge.variant ?? "neutral"} size="sm" label={badge.label} /> : null}
          {updatedAt ? <span className="text-xs tabular-nums text-text-muted">Updated {updatedAt}</span> : null}
          {actions}
        </div>
      </header>
      {status === "ready" ? (
        children
      ) : (
        <ChartState
          status={status}
          emptyText={emptyText}
          unavailableText={unavailableText}
          errorText={errorText}
          loadingLabel={loadingLabel}
          onRetry={onRetry}
        />
      )}
    </section>
  );
}
