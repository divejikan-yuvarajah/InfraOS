"use client";

import { AlertTriangleIcon, InfoIcon, ShieldAlertIcon, ShieldCheckIcon } from "lucide-react";
import type { NexusAgentKey, NexusDecisionBrief, NexusFinding } from "@infraos/shared-types";

import { StatusBadge } from "@/components/common/status-badge";
import { fillNexusTemplate, type NexusMessages } from "@/lib/nexus/messages";

function evidenceVariant(level: NexusDecisionBrief["evidence"]["level"]): "success" | "warning" | "danger" {
  if (level === "VERIFIED") return "success";
  if (level === "PARTIAL") return "warning";
  return "danger";
}

function severityVariant(
  severity?: NexusFinding["severity"],
): "neutral" | "info" | "warning" | "danger" {
  if (severity === "critical" || severity === "high") return "danger";
  if (severity === "medium") return "warning";
  if (severity === "low") return "info";
  return "neutral";
}

export function DecisionBrief({
  brief,
  selectedSourceN,
  onSelectSource,
  copy,
}: {
  brief: NexusDecisionBrief | undefined;
  selectedSourceN: number | null;
  onSelectSource: (n: number) => void;
  copy: NexusMessages;
}) {
  // Group findings by agent preserving first-seen agent order
  const grouped = new Map<NexusAgentKey, NexusFinding[]>();
  for (const f of brief?.findings ?? []) {
    const arr = grouped.get(f.agent) ?? [];
    arr.push(f);
    grouped.set(f.agent, arr);
  }

  const openConstraints = brief?.recommendation?.openConstraints ?? [];

  return (
    <section
      aria-label={copy.brief.heading}
      className="flex flex-col rounded-xl border border-border bg-surface"
    >
      {/* Persistent human-decision banner */}
      <div
        role="note"
        className="flex items-center gap-2 rounded-t-xl border-b border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-4 py-2.5 text-xs font-medium text-[var(--status-info-fg)]"
      >
        <ShieldCheckIcon aria-hidden="true" className="size-4 shrink-0" />
        <span>{copy.page.humanDecisionBanner}</span>
      </div>

      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-text">{copy.brief.heading}</h2>
        {brief ? (
          <StatusBadge
            variant={evidenceVariant(brief.evidence.level)}
            size="sm"
            label={fillNexusTemplate(copy.brief.evidenceLevel, {
              level: copy.brief.evidenceLevels[brief.evidence.level],
            })}
          />
        ) : null}
      </header>

      <div className="space-y-5 p-4">
        {!brief ? (
          <p className="text-sm text-text-muted">{copy.brief.empty}</p>
        ) : (
          <>
            {/* Executive summary */}
            <div>
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-text-secondary">
                {copy.brief.summaryHeading}
              </h3>
              <p className="text-sm leading-relaxed text-text">{brief.summary}</p>
            </div>

            {/* Removed unverified figures notice */}
            {brief.evidence.unverifiedFigures.length > 0 || brief.evidence.droppedClaims > 0 ? (
              <div
                role="status"
                className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3 text-xs text-[var(--status-warning-fg)]"
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  <ShieldAlertIcon aria-hidden="true" className="size-4 shrink-0" />
                  <span>{copy.brief.unverifiedHeading}</span>
                </div>
                {brief.evidence.unverifiedFigures.length > 0 ? (
                  <>
                    <p className="mt-1">{copy.brief.unverifiedBody}</p>
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {brief.evidence.unverifiedFigures.map((fig) => (
                        <li
                          key={fig}
                          className="rounded border border-[var(--status-warning-border)] bg-surface px-2 py-0.5 font-mono text-[11px] text-text"
                        >
                          {fig}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
                {brief.evidence.droppedClaims > 0 ? (
                  <p className="mt-1.5 font-medium">
                    {fillNexusTemplate(copy.brief.droppedClaimsNote, {
                      count: brief.evidence.droppedClaims,
                    })}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Verified findings grouped by agent */}
            <div>
              <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-text-secondary">
                {copy.brief.findingsHeading}
              </h3>
              {grouped.size === 0 ? (
                <p className="text-sm text-text-muted">{copy.brief.noFindings}</p>
              ) : (
                <div className="space-y-3">
                  {[...grouped.entries()].map(([agent, findings]) => (
                    <div
                      key={agent}
                      className="rounded-lg border border-border bg-surface-muted/30 p-3"
                    >
                      <div className="mb-2 text-xs font-semibold text-text">
                        {copy.agents[agent]}
                      </div>
                      <ul className="space-y-2">
                        {findings.map((finding, idx) => (
                          <li
                            key={`${agent}-${idx}`}
                            className="rounded-md border border-border/70 bg-surface p-2.5 text-sm text-text"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <p className="flex-1 leading-relaxed">{finding.text}</p>
                              {finding.severity ? (
                                <StatusBadge
                                  variant={severityVariant(finding.severity)}
                                  size="sm"
                                  label={copy.brief.severity[finding.severity]}
                                />
                              ) : null}
                            </div>
                            {finding.sourceRefs.length > 0 ? (
                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                {finding.sourceRefs.map((n) => {
                                  const isSelected = selectedSourceN === n;
                                  return (
                                    <button
                                      key={n}
                                      type="button"
                                      onClick={() => onSelectSource(n)}
                                      aria-label={fillNexusTemplate(copy.brief.citationAria, { n })}
                                      aria-pressed={isSelected}
                                      className={`inline-flex min-h-6 items-center rounded border px-1.5 font-mono text-[11px] font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer ${
                                        isSelected
                                          ? "border-[var(--status-selected-border)] bg-[var(--status-selected-bg)] text-text"
                                          : "border-border bg-surface-muted text-text-secondary hover:border-border-strong hover:text-text"
                                      }`}
                                    >
                                      [{n}]
                                    </button>
                                  );
                                })}
                              </div>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Open constraints */}
            {openConstraints.length > 0 ? (
              <div className="rounded-lg border border-border bg-surface-muted/40 p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-text">
                  <AlertTriangleIcon aria-hidden="true" className="size-3.5 text-[var(--status-warning-fg)]" />
                  <span>{copy.brief.openConstraintsHeading}</span>
                </div>
                <ul className="list-disc space-y-1 pl-4 text-xs text-text-secondary">
                  {openConstraints.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Recommendation rationale (if present, without Phase 9 decision actions yet) */}
            {brief.recommendation ? (
              <div className="rounded-lg border border-border bg-surface-muted/30 p-3 text-xs text-text-secondary">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-text">
                  <InfoIcon aria-hidden="true" className="size-3.5 text-[var(--status-info-fg)]" />
                  <span>
                    {brief.recommendation.alternativeKey
                      ? `Option ${brief.recommendation.alternativeKey}`
                      : copy.brief.openConstraintsHeading}
                  </span>
                </div>
                <p className="leading-relaxed text-text">{brief.recommendation.rationale}</p>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
