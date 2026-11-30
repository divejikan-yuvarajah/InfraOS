"use client";

import { StatusBadge } from "@/components/common/status-badge";
import { formatDaysAgo } from "@/lib/risk/view";

export function FreshnessChip({
  asOf,
  stale,
  sourceName,
  className = "",
}: {
  asOf: string | null | undefined;
  stale?: boolean;
  sourceName?: string;
  className?: string;
}) {
  const timeLabel = formatDaysAgo(asOf);

  return (
    <span title={stale ? "Source data is stale (> SLA threshold)" : undefined} className={className}>
      <StatusBadge variant={stale ? "warning" : "neutral"} size="sm">
        {sourceName ? `${sourceName} ` : ""}
        {timeLabel}
      </StatusBadge>
    </span>
  );
}
