import type { ReactNode } from "react";
import type {
  ConflictSeverity,
  ConflictStatus,
  ProjectStatus,
  WorkStatus,
} from "@infraos/shared-types";

import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircle2Icon,
  InfoIcon,
  MinusCircleIcon,
  type LucideIcon,
} from "lucide-react";

import { Badge, type badgeVariants } from "@/components/ui/badge";
import {
  conflictSeverityVisual,
  conflictStatusVisual,
  normalizeStatusVariant,
  projectStatusVisual,
  workStatusVisual,
  type CanonicalStatusVariant,
  type StatusBadgeVariant,
} from "@/lib/design/semantic-colors";
import { cn } from "cn";
import type { VariantProps } from "class-variance-authority";

type BadgeVariant = VariantProps<typeof badgeVariants>["variant"];

function formatStatusLabel(status: string): string {
  const spaced = status.replaceAll("_", " ").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export type StatusBadgeProps = {
  variant: StatusBadgeVariant;
  label?: string;
  children?: ReactNode;
  size?: "sm" | "md";
  className?: string;
};

/** Unified status vocabulary: every status pairs a Lucide icon with readable text, never colour alone. */
const STATUS_ICON: Record<CanonicalStatusVariant, LucideIcon> = {
  success: CheckCircle2Icon,
  warning: AlertTriangleIcon,
  danger: AlertCircleIcon,
  info: InfoIcon,
  neutral: MinusCircleIcon,
};

/**
 * Single foundation status badge.
 * Supports canonical variants (success, warning, danger, info, neutral)
 * plus legacy aliases (pending -> warning, critical -> danger).
 */
export function StatusBadge({
  variant,
  label,
  children,
  size = "md",
  className,
}: StatusBadgeProps) {
  const canonical = normalizeStatusVariant(variant);
  const Icon = STATUS_ICON[canonical];
  const content = label ?? children;

  return (
    <Badge
      variant={canonical as BadgeVariant}
      data-status-variant={canonical}
      className={cn(
        size === "md" ? "h-6 px-2.5 text-xs" : "h-5 px-2 text-xs",
        "gap-1.5 rounded-full font-medium",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span>{content}</span>
    </Badge>
  );
}

export function ProjectStatusBadge({
  status,
  className,
}: {
  status: ProjectStatus;
  className?: string;
}) {
  const variant = projectStatusVisual(status);
  return (
    <StatusBadge
      variant={variant}
      label={formatStatusLabel(status)}
      className={className}
    />
  );
}

export function WorkStatusBadge({
  status,
  className,
}: {
  status: WorkStatus;
  className?: string;
}) {
  const variant = workStatusVisual(status);
  return (
    <StatusBadge
      variant={variant}
      label={formatStatusLabel(status)}
      className={className}
    />
  );
}

export function ConflictStatusBadge({
  status,
  className,
}: {
  status: ConflictStatus;
  className?: string;
}) {
  const variant = conflictStatusVisual(status);
  return (
    <StatusBadge
      variant={variant}
      label={formatStatusLabel(status)}
      className={className}
    />
  );
}

export function ConflictSeverityBadge({
  severity,
  className,
}: {
  severity: ConflictSeverity;
  className?: string;
}) {
  const variant = conflictSeverityVisual(severity);
  return (
    <StatusBadge
      variant={variant}
      label={formatStatusLabel(severity)}
      className={className}
    />
  );
}
