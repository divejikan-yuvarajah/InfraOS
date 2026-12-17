"use client";

import { AlertTriangleIcon, CheckCircle2Icon, InfoIcon, ShieldAlertIcon } from "lucide-react";
import type { NexusAlternative, NexusRecommendation } from "@infraos/shared-types";

import { StatusBadge } from "@/components/common/status-badge";
import { fillNexusTemplate, type NexusMessages } from "@/lib/nexus/messages";

function riskBandVariant(band: string | null): "info" | "success" | "warning" | "danger" | "neutral" {
  const b = (band ?? "").toLowerCase();
  if (b === "critical" || b === "high") return "danger";
  if (b === "medium") return "warning";
  if (b === "low" || b === "info") return "info";
  return "neutral";
}

function formatLkr(amount: number): string {
  return `LKR ${new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 }).format(amount)}`;
}

export function ScenarioComparison({
  alternatives,
  recommendation,
  selectedSourceN,
  onSelectSource,
  copy,
}: {
  alternatives: readonly NexusAlternative[];
  recommendation: NexusRecommendation | null;
  selectedSourceN: number | null;
  onSelectSource: (n: number) => void;
  copy: NexusMessages;
}) {
  if (alternatives.length === 0) return null;

  const cards = alternatives.slice(0, 3);
  const overlapValues = cards
    .map((a) => a.metrics.overlapDays)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const maxOverlap = Math.max(1, ...overlapValues);

  const recommendedKey = recommendation?.alternativeKey ?? null;
  const openConstraints = recommendation?.openConstraints ?? [];

  return (
    <section
      aria-label={copy.scenarios.heading}
      className="rounded-xl border border-border bg-surface p-4 space-y-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <h2 className="text-sm font-semibold text-text">{copy.scenarios.heading}</h2>
        <span className="font-mono text-xs tabular-nums text-text-muted">
          {cards.length} / 3
        </span>
      </header>

      {/* No clear winner notice with openConstraints */}
      {recommendedKey === null && recommendation ? (
        <div
          role="status"
          className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3 text-xs text-[var(--status-warning-fg)]"
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <InfoIcon aria-hidden="true" className="size-4 shrink-0" />
            <span>{copy.scenarios.noWinnerNotice}</span>
          </div>
          {openConstraints.length > 0 ? (
            <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
              {openConstraints.map((c, idx) => (
                <li key={idx}>{c}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {cards.map((alt) => {
          const isRecommended = recommendedKey !== null && recommendedKey === alt.key;
          const hasOverlapBar = alt.metrics.overlapDays !== null && Number.isFinite(alt.metrics.overlapDays);
          const hasScoreBar = alt.metrics.score !== null && Number.isFinite(alt.metrics.score);
          const overlapPct = hasOverlapBar
            ? Math.max(4, Math.min(100, Math.round((alt.metrics.overlapDays! / maxOverlap) * 100)))
            : null;
          const scorePct = hasScoreBar
            ? Math.max(4, Math.min(100, Math.round(alt.metrics.score!)))
            : null;

          return (
            <article
              key={alt.key}
              data-alternative-key={alt.key}
              data-recommended={isRecommended ? "true" : "false"}
              className={`flex flex-col justify-between rounded-lg border p-3.5 space-y-3 ${
                isRecommended
                  ? "border-[var(--status-selected-border)] bg-[var(--status-selected-bg)]"
                  : "border-border bg-surface-muted/30"
              }`}
            >
              <div className="space-y-3">
                {/* Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex size-6 items-center justify-center rounded-md border border-border bg-surface font-mono text-xs font-bold text-text">
                        {alt.key}
                      </span>
                      <span className="text-[11px] font-medium text-text-muted">
                        {copy.scenarios.sourceLabel[alt.scenarioSource]}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-text leading-snug">
                      {alt.label}
                    </h3>
                  </div>
                  {isRecommended ? (
                    <StatusBadge
                      variant="success"
                      size="sm"
                      label={copy.scenarios.recommendedBadge}
                    />
                  ) : null}
                </div>

                {/* Non-actionable flag */}
                {!alt.actionable ? (
                  <div
                    role="note"
                    className="flex items-start gap-1.5 rounded-md border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--status-warning-fg)]"
                  >
                    <ShieldAlertIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                    <span>{copy.scenarios.notActionableFlag}</span>
                  </div>
                ) : null}

                {/* Metrics Grid */}
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-md border border-border/70 bg-surface p-2">
                    <dt className="text-[11px] text-text-muted">{copy.scenarios.overlapLabel}</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-text">
                      {hasOverlapBar
                        ? fillNexusTemplate(copy.scenarios.daysUnit, { n: alt.metrics.overlapDays! })
                        : "—"}
                    </dd>
                    {overlapPct !== null ? (
                      <div
                        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
                        aria-label={fillNexusTemplate(copy.scenarios.timelineBarAria, { key: alt.key })}
                        data-bar="overlap"
                      >
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${overlapPct}%` }}
                        />
                      </div>
                    ) : null}
                  </div>

                  <div className="rounded-md border border-border/70 bg-surface p-2">
                    <dt className="text-[11px] text-text-muted">{copy.scenarios.scoreLabel}</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-text">
                      {hasScoreBar ? alt.metrics.score : "—"}
                    </dd>
                    {scorePct !== null ? (
                      <div
                        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
                        data-bar="score"
                      >
                        <div
                          className="h-full rounded-full bg-[var(--status-info-fg)]"
                          style={{ width: `${scorePct}%` }}
                        />
                      </div>
                    ) : null}
                  </div>

                  <div className="rounded-md border border-border/70 bg-surface p-2">
                    <dt className="text-[11px] text-text-muted">{copy.scenarios.riskBandLabel}</dt>
                    <dd className="mt-1">
                      {alt.metrics.riskBand ? (
                        <StatusBadge
                          variant={riskBandVariant(alt.metrics.riskBand)}
                          size="sm"
                          label={alt.metrics.riskBand}
                        />
                      ) : (
                        <span className="font-mono text-sm text-text-muted">—</span>
                      )}
                    </dd>
                  </div>

                  <div className="rounded-md border border-border/70 bg-surface p-2">
                    <dt className="text-[11px] text-text-muted">{copy.scenarios.durationLabel}</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-text">
                      {alt.metrics.durationDays !== null
                        ? fillNexusTemplate(copy.scenarios.daysUnit, { n: alt.metrics.durationDays })
                        : "—"}
                    </dd>
                  </div>
                </dl>

                {/* Cost basis */}
                <div className="rounded-md border border-border/70 bg-surface px-2.5 py-2 text-xs">
                  <span className="block text-[11px] text-text-muted">{copy.scenarios.costLabel}</span>
                  <span className="mt-0.5 block font-medium text-text tabular-nums">
                    {alt.metrics.costLkr !== null
                      ? formatLkr(alt.metrics.costLkr)
                      : copy.scenarios.costNotEstimated}
                  </span>
                </div>

                {/* Assumptions */}
                {alt.assumptions.length > 0 ? (
                  <div className="space-y-1 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-text-secondary">
                      <AlertTriangleIcon aria-hidden="true" className="size-3 text-[var(--status-warning-fg)]" />
                      <span>{copy.scenarios.assumptionsHeading}</span>
                    </span>
                    <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-text-secondary">
                      {alt.assumptions.map((a, idx) => (
                        <li key={idx}>{a}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              {/* Citation chips */}
              {alt.sourceRefs.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-2.5">
                  {isRecommended ? (
                    <CheckCircle2Icon
                      aria-hidden="true"
                      className="size-3.5 text-[var(--status-success-fg)]"
                    />
                  ) : null}
                  {alt.sourceRefs.map((n) => {
                    const active = selectedSourceN === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => onSelectSource(n)}
                        aria-label={fillNexusTemplate(copy.brief.citationAria, { n })}
                        aria-pressed={active}
                        className={`inline-flex min-h-6 items-center rounded border px-1.5 font-mono text-[11px] font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer ${
                          active
                            ? "border-[var(--status-selected-border)] bg-[var(--status-selected-bg)] text-text"
                            : "border-border bg-surface text-text-secondary hover:border-border-strong hover:text-text"
                        }`}
                      >
                        [{n}]
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
