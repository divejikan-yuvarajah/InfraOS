import type {
  RiskBasis,
  RiskFactorCategory,
  RiskLevel,
  RiskResolutionStatus,
  RiskSeverity,
  RiskSufficiency,
} from "./types";

export interface LevelConfig {
  label: string;
  glyph: string;
  /** Status token class for solid fills (bars, chips). */
  fillClass: string;
  /** Status token classes for SVG marks. */
  svgFillClass: string;
  svgStrokeClass: string;
}

export const LEVEL_CONFIG: Record<RiskLevel, LevelConfig> = {
  LOW: {
    label: "Low",
    glyph: "○",
    fillClass: "bg-status-success-fg",
    svgFillClass: "fill-status-success-fg",
    svgStrokeClass: "stroke-status-success-fg",
  },
  MODERATE: {
    label: "Moderate",
    glyph: "◐",
    fillClass: "bg-status-warning-fg",
    svgFillClass: "fill-status-warning-fg",
    svgStrokeClass: "stroke-status-warning-fg",
  },
  HIGH: {
    label: "High",
    glyph: "▲",
    fillClass: "bg-status-danger-border",
    svgFillClass: "fill-status-danger-border",
    svgStrokeClass: "stroke-status-danger-border",
  },
  CRITICAL: {
    label: "Critical",
    glyph: "◆",
    fillClass: "bg-status-danger-fg",
    svgFillClass: "fill-status-danger-fg",
    svgStrokeClass: "stroke-status-danger-fg",
  },
  NOT_ASSESSABLE: {
    label: "Not Assessable",
    glyph: "?",
    fillClass: "bg-status-neutral-fg",
    svgFillClass: "fill-status-neutral-fg",
    svgStrokeClass: "stroke-status-neutral-fg",
  },
};

export const SEVERITY_CONFIG: Record<RiskSeverity, { label: string; glyph: string }> = {
  INFO: { label: "Info", glyph: "ℹ" },
  LOW: { label: "Low", glyph: "○" },
  MODERATE: { label: "Moderate", glyph: "◐" },
  HIGH: { label: "High", glyph: "▲" },
  CRITICAL: { label: "Critical", glyph: "◆" },
};

export const SUFFICIENCY_CONFIG: Record<RiskSufficiency, { label: string; pips: number }> = {
  SUFFICIENT: { label: "Sufficient", pips: 3 },
  LIMITED: { label: "Limited Data", pips: 2 },
  INSUFFICIENT: { label: "Insufficient Data", pips: 1 },
};

export const BASIS_CONFIG: Record<RiskBasis, { label: string; isHollow: boolean }> = {
  VERIFIED: { label: "Verified", isHollow: false },
  RECORDED: { label: "Recorded", isHollow: false },
  REPORTED: { label: "Reported (Unverified)", isHollow: true },
  MIXED: { label: "Mixed Basis", isHollow: false },
};

export const RESOLUTION_CONFIG: Record<RiskResolutionStatus | "REOPENED", { label: string }> = {
  OPEN: { label: "Unacknowledged" },
  ACKNOWLEDGED: { label: "Acknowledged" },
  IN_PROGRESS: { label: "In Progress" },
  RESOLVED: { label: "Resolved" },
  DISMISSED: { label: "Dismissed" },
  REOPENED: { label: "Reopened" },
};

export const CATEGORY_LABELS: Record<RiskFactorCategory, string> = {
  DELAY: "Delay Risk",
  PROGRESS: "Progress & Site",
  BUDGET: "Budget & Payments",
  SCHEDULE: "Schedule & Coordination",
  COORDINATION: "RoadSync & Clash",
  OTHER: "Other Factors",
};

export function formatDaysAgo(dateStr: string | null | undefined): string {
  if (!dateStr) return "Never";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "Unknown";
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return `${diffDays}d ago`;
}
