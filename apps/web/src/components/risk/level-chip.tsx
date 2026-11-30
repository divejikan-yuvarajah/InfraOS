"use client";

import { StatusBadge, type StatusBadgeProps } from "@/components/common/status-badge";
import type { RiskLevel } from "@/lib/risk/types";
import { LEVEL_CONFIG } from "@/lib/risk/view";

const LEVEL_VARIANT: Record<string, StatusBadgeProps["variant"]> = {
  LOW: "success",
  MODERATE: "warning",
  HIGH: "danger",
  CRITICAL: "danger",
  NOT_ASSESSABLE: "neutral",
};

export function LevelChip({
  level,
  showGlyph = true,
  size = "md",
  className = "",
}: {
  level: RiskLevel;
  showGlyph?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const config = LEVEL_CONFIG[level] ?? LEVEL_CONFIG.NOT_ASSESSABLE;

  const variant = LEVEL_VARIANT[level] ?? "neutral";

  return (
    <span aria-label={`Risk level: ${config.label}`} className={className}>
      <StatusBadge variant={variant} size={size === "sm" ? "sm" : "md"}>
        {showGlyph ? <span aria-hidden="true">{config.glyph} </span> : null}
        {config.label}
      </StatusBadge>
    </span>
  );
}
