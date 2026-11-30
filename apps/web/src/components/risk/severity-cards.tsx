"use client";

import { KpiCard } from "@/components/common/kpi-card";
import type { RiskOverviewDto } from "@/lib/risk/types";
import { LEVEL_CONFIG } from "@/lib/risk/view";

export function SeverityCards({
  overview,
  selectedLevel,
  isStaleFilter,
  isUnacknowledgedFilter,
  onSelectLevel,
  onToggleStale,
  onToggleUnacknowledged,
}: {
  overview?: RiskOverviewDto | null;
  selectedLevel?: string;
  isStaleFilter?: boolean;
  isUnacknowledgedFilter?: boolean;
  onSelectLevel: (level?: string) => void;
  onToggleStale: () => void;
  onToggleUnacknowledged: () => void;
}) {
  const counts = overview?.counts;

  const totalAssessed = counts?.assessed;
  const staleCount = counts?.stale;
  const unackCount = counts?.unacknowledgedHighPlus;

  const cards: {
    id: string;
    label: string;
    glyph?: string;
    count: number | undefined;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      id: "TOTAL",
      label: "Total Assessed",
      count: totalAssessed,
      active: !selectedLevel && !isStaleFilter && !isUnacknowledgedFilter,
      onClick: () => onSelectLevel(undefined),
    },
    {
      id: "CRITICAL",
      label: "Critical",
      glyph: LEVEL_CONFIG.CRITICAL.glyph,
      count: counts?.critical,
      active: selectedLevel === "CRITICAL",
      onClick: () => onSelectLevel(selectedLevel === "CRITICAL" ? undefined : "CRITICAL"),
    },
    {
      id: "HIGH",
      label: "High",
      glyph: LEVEL_CONFIG.HIGH.glyph,
      count: counts?.high,
      active: selectedLevel === "HIGH",
      onClick: () => onSelectLevel(selectedLevel === "HIGH" ? undefined : "HIGH"),
    },
    {
      id: "MODERATE",
      label: "Moderate",
      glyph: LEVEL_CONFIG.MODERATE.glyph,
      count: counts?.moderate,
      active: selectedLevel === "MODERATE",
      onClick: () => onSelectLevel(selectedLevel === "MODERATE" ? undefined : "MODERATE"),
    },
    {
      id: "LOW",
      label: "Low",
      glyph: LEVEL_CONFIG.LOW.glyph,
      count: counts?.low,
      active: selectedLevel === "LOW",
      onClick: () => onSelectLevel(selectedLevel === "LOW" ? undefined : "LOW"),
    },
    {
      id: "NOT_ASSESSABLE",
      label: "Not Assessable",
      glyph: "?",
      count: counts?.notAssessable,
      active: selectedLevel === "NOT_ASSESSABLE",
      onClick: () =>
        onSelectLevel(selectedLevel === "NOT_ASSESSABLE" ? undefined : "NOT_ASSESSABLE"),
    },
    {
      id: "STALE",
      label: "Stale (> 7d)",
      glyph: "⏱",
      count: staleCount,
      active: Boolean(isStaleFilter),
      onClick: onToggleStale,
    },
    {
      id: "UNACKNOWLEDGED",
      label: "Unack. High+",
      glyph: "▲",
      count: unackCount,
      active: Boolean(isUnacknowledgedFilter),
      onClick: onToggleUnacknowledged,
    },
  ];

  const primaryCards = cards.filter((c) => !["NOT_ASSESSABLE", "STALE"].includes(c.id));
  const secondaryChips = cards.filter((c) => ["NOT_ASSESSABLE", "STALE"].includes(c.id));

  return (
    <div className="space-y-2.5">
      <div role="group" aria-label="Portfolio Risk Metrics" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {primaryCards.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.active}
            onClick={c.onClick}
            className={`block rounded-lg text-left focus-visible:outline-2 ${c.active ? "ring-2 ring-status-selected-border" : ""}`}
          >
            <KpiCard
              label={c.glyph ? `${c.glyph} ${c.label}` : c.label}
              value={c.count}
              unavailable={c.count === undefined}
              unavailableReason="Risk overview unavailable"
            />
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {secondaryChips.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.active}
            onClick={c.onClick}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              c.active
                ? "border-status-selected-border bg-status-selected-bg text-status-selected-fg"
                : "border-border bg-surface text-text-secondary hover:bg-surface-muted"
            }`}
          >
            <span>{c.label}</span>
            <span className="tabular-nums">{c.count ?? "—"}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
