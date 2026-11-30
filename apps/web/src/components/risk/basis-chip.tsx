"use client";

import { StatusBadge, type StatusBadgeProps } from "@/components/common/status-badge";
import type { RiskBasis } from "@/lib/risk/types";
import { BASIS_CONFIG } from "@/lib/risk/view";

const BASIS_VARIANT: Record<string, StatusBadgeProps["variant"]> = {
  VERIFIED: "success",
  RECORDED: "info",
  REPORTED: "warning",
  MIXED: "neutral",
};

export function BasisChip({
  basis,
  className = "",
}: {
  basis: RiskBasis;
  className?: string;
}) {
  const config = BASIS_CONFIG[basis] ?? BASIS_CONFIG.MIXED;

  return (
    <span title={`Grounding basis: ${config.label}`} className={className}>
      <StatusBadge variant={BASIS_VARIANT[basis] ?? "neutral"} size="sm" label={config.label} />
    </span>
  );
}
