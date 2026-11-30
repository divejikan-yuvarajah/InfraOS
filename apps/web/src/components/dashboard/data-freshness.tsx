import { ClockIcon } from "lucide-react";

import { StatusBadge, type StatusBadgeProps } from "@/components/common/status-badge";
import type { AuthLocale } from "@/lib/auth/types";

const LOCALE_TAG: Record<AuthLocale, string> = {
  en: "en-LK",
  si: "si-LK",
  ta: "ta-LK",
};

/** Date and time in Sri Lanka time. Returns "" when the input is not a valid date. */
export function formatColomboDateTime(value: string | number, locale: AuthLocale): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(LOCALE_TAG[locale], {
    timeZone: "Asia/Colombo",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatColomboDate(value: string | number, locale: AuthLocale): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(LOCALE_TAG[locale], {
    timeZone: "Asia/Colombo",
    dateStyle: "medium",
  }).format(date);
}

export type DataFreshnessProps = {
  /** "Updated" label in the active language. */
  label: string;
  locale: AuthLocale;
  /** Real timestamp: query dataUpdatedAt (ms) or the API asOf (ISO). Nothing is shown when missing. */
  updatedAt: string | number | null | undefined;
  /** Data-status badge: verified, reported or provisional. */
  badge?: { variant: StatusBadgeProps["variant"]; label: string };
  /** Shown when a refresh failed and the figures are from an earlier load. */
  staleNotice?: string;
};

export function DataFreshness({ label, locale, updatedAt, badge, staleNotice }: DataFreshnessProps) {
  const text = updatedAt ? formatColomboDateTime(updatedAt, locale) : "";
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-text-secondary">
      {text ? (
        <span className="inline-flex items-center gap-1.5">
          <ClockIcon aria-hidden="true" className="size-4 shrink-0" />
          <span>
            {label} {text}
          </span>
        </span>
      ) : null}
      {badge ? <StatusBadge variant={badge.variant} label={badge.label} size="sm" /> : null}
      {staleNotice ? (
        <span role="status" className="text-status-warning-fg">
          {staleNotice}
        </span>
      ) : null}
    </div>
  );
}
