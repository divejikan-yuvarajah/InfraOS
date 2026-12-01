"use client";

import { AlertTriangleIcon } from "lucide-react";

import type { AuthLocale } from "@/lib/auth/types";

export type RoadsyncScanCoverage = {
  partial: boolean;
  scanned: number;
  available: number;
  capReason?: string;
};

export const PARTIAL_SCAN_COPY: Record<
  AuthLocale,
  { title: string; body: string }
> = {
  en: {
    title: "Partial scan",
    body: "Some RoadSync detection scans reached their candidate or source cap. Critical and high-severity conflicts were prioritized, while lower-priority items may be omitted.",
  },
  si: {
    title: "අර්ධ පරිලෝකනය",
    body: "Some RoadSync detection scans reached their candidate or source cap. Critical and high-severity conflicts were prioritized, while lower-priority items may be omitted.",
  },
  ta: {
    title: "பகுதி ஸ்கேன்",
    body: "Some RoadSync detection scans reached their candidate or source cap. Critical and high-severity conflicts were prioritized, while lower-priority items may be omitted.",
  },
};

export function PartialScanBanner({
  scanCoverage,
  locale = "en",
  className = "",
}: {
  scanCoverage?: RoadsyncScanCoverage;
  locale?: AuthLocale;
  className?: string;
}) {
  if (!scanCoverage?.partial) return null;

  const copy = PARTIAL_SCAN_COPY[locale] ?? PARTIAL_SCAN_COPY.en;

  return (
    <div
      role="alert"
      data-partial-scan="true"
      className={`flex items-start gap-3 rounded-lg border border-status-warning-border bg-status-warning-bg p-3.5 text-status-warning-fg ${className}`}
    >
      <AlertTriangleIcon
        className="size-4 shrink-0 text-status-warning-fg mt-0.5"
        aria-hidden="true"
      />
      <div className="space-y-0.5 text-xs">
        <p className="font-semibold">{copy.title}</p>
        <p className="text-status-warning-fg">{copy.body}</p>
      </div>
    </div>
  );
}
