"use client";

import { StatusBadge, type StatusBadgeProps } from "@/components/common/status-badge";
import type { RiskResolutionStatus } from "@/lib/risk/types";
import { RESOLUTION_CONFIG } from "@/lib/risk/view";

const RESOLUTION_VARIANT: Record<string, StatusBadgeProps["variant"]> = {
  OPEN: "danger",
  ACKNOWLEDGED: "warning",
  IN_PROGRESS: "info",
  RESOLVED: "success",
  DISMISSED: "neutral",
  REOPENED: "warning",
};

export function ResolutionChip({
  status,
  isReopened,
  className = "",
}: {
  status: RiskResolutionStatus;
  isReopened?: boolean;
  className?: string;
}) {
  const key = isReopened ? "REOPENED" : status;
  const config = RESOLUTION_CONFIG[key] ?? RESOLUTION_CONFIG.OPEN;

  return (
    <span className={className}>
      <StatusBadge variant={RESOLUTION_VARIANT[key] ?? "neutral"} size="sm" label={config.label} />
    </span>
  );
}
