"use client";

import { StatusBadge, type StatusBadgeProps } from "@/components/common/status-badge";
import type { RiskSufficiency } from "@/lib/risk/types";
import { SUFFICIENCY_CONFIG } from "@/lib/risk/view";

const SUFFICIENCY_VARIANT: Record<string, StatusBadgeProps["variant"]> = {
  SUFFICIENT: "success",
  LIMITED: "warning",
  INSUFFICIENT: "danger",
};

export function SufficiencyChip({
  sufficiency,
  className = "",
}: {
  sufficiency: RiskSufficiency;
  className?: string;
}) {
  const config = SUFFICIENCY_CONFIG[sufficiency] ?? SUFFICIENCY_CONFIG.SUFFICIENT;

  return (
    <span title={`Data sufficiency: ${config.label}`} className={className}>
      <StatusBadge variant={SUFFICIENCY_VARIANT[sufficiency] ?? "neutral"} size="sm" label={config.label} />
    </span>
  );
}
