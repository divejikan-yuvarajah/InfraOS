import type { ReactNode } from "react";

import { KpiCard } from "@/components/common/kpi-card";
import { StatusBadge, type StatusBadgeProps } from "@/components/common/status-badge";
import { cn } from "cn";

/**
 * Thin project-record adapters on the shared design primitives.
 * Replace the legacy command-header, MetricCard, ChainageBar and badges
 * without changing the data each project record page passes in.
 */

export function RecordHeader({
  eyebrow,
  title,
  subtitle,
  scopeLabel,
  primaryAction,
  secondaryActions,
  className,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: ReactNode;
  scopeLabel?: string;
  primaryAction?: ReactNode;
  secondaryActions?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  const context = [eyebrow, scopeLabel].filter(Boolean).join(" · ");
  return (
    <section
      data-slot="project-studio-header"
      className={cn(
        "mb-4 space-y-3 rounded-lg border border-border bg-surface px-5 py-4",
        className,
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          {context ? (
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.05em] text-text-muted">
              {context}
            </p>
          ) : null}
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-text sm:text-2xl">
            {title}
          </h1>
          {subtitle ? <div className="text-sm text-text-secondary">{subtitle}</div> : null}
        </div>
        {primaryAction || secondaryActions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {secondaryActions}
            {primaryAction}
          </div>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function RecordMetric({
  label,
  value,
  context,
  loading,
  className,
}: {
  label: string;
  value?: ReactNode;
  context?: string;
  loading?: boolean;
  className?: string;
}) {
  return (
    <KpiCard
      label={label}
      value={value}
      helperText={context}
      loading={loading}
      unavailable={!loading && (value === undefined || value === null)}
      className={className}
    />
  );
}

function clampPct(val: number | null | undefined): number | null {
  if (typeof val !== "number" || Number.isNaN(val)) return null;
  return Math.max(0, Math.min(100, Math.round(val)));
}

function PercentBar({ label, value, fillClass }: { label: string; value: number | null; fillClass: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-sm text-text-secondary">
        <span>{label}</span>
        <span className="tabular-nums text-text">{value === null ? "Not available" : `${value}%`}</span>
      </div>
      <div className="h-2 rounded-full bg-surface-muted">
        <div className={cn("h-2 rounded-full", fillClass)} style={{ width: `${value ?? 0}%` }} />
      </div>
    </div>
  );
}

/** Two labelled bars. A reported value is never presented as verified completion. */
export function RecordProgress({
  verifiedPercent,
  reportedPercent,
  label = "Progress",
  verifiedLabel = "Verified",
  reportedLabel = "Reported",
  className,
}: {
  verifiedPercent?: number | null;
  reportedPercent?: number | null;
  label?: string;
  verifiedLabel?: string;
  reportedLabel?: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("space-y-2", className)}>
      <p className="type-caption text-text-secondary">{label}</p>
      <PercentBar label={verifiedLabel} value={clampPct(verifiedPercent)} fillClass="bg-status-success-fg" />
      <PercentBar label={reportedLabel} value={clampPct(reportedPercent)} fillClass="bg-primary" />
    </div>
  );
}

function statusVariant(status: string): StatusBadgeProps["variant"] {
  switch (status.toUpperCase().trim()) {
    case "VERIFIED":
    case "CERTIFIED":
    case "COMPLETED":
    case "CLOSED":
    case "APPROVED":
    case "RESOLVED":
    case "SUCCESS":
      return "success";
    case "ACTIVE":
    case "IN_PROGRESS":
    case "OPEN":
      return "info";
    case "DELAYED":
    case "OVERDUE":
    case "WARNING":
    case "ON_HOLD":
    case "UNDER_REVIEW":
    case "SUBMITTED":
    case "PENDING":
      return "warning";
    case "BLOCKED":
    case "REJECTED":
    case "CRITICAL":
    case "DENIED":
    case "FAILED":
    case "DISABLED":
      return "danger";
    default:
      return "neutral";
  }
}

export function RecordStatusBadge({
  status,
  label,
  size = "md",
  className,
}: {
  status: string;
  label?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const display =
    label ??
    status
      .replaceAll("_", " ")
      .toLowerCase()
      .replace(/^\w/, (c) => c.toUpperCase());
  return <StatusBadge variant={statusVariant(status)} label={display} size={size} className={className} />;
}

/** Source label for a record. Shows where the figure comes from, never a real-time claim. */
export function RecordSourceBadge({ label = "Recorded" }: { label?: string }) {
  return <StatusBadge variant="neutral" label={label} size="sm" />;
}
