"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangleIcon,
  CheckIcon,
  CloudOffIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  InfoIcon,
  Loader2Icon,
  LockIcon,
  PrinterIcon,
  RefreshCwIcon,
  ShieldAlertIcon,
  SparklesIcon,
} from "lucide-react";
import type { NexusExecutiveBriefDto } from "@infraos/shared-types";

import { StatusBadge } from "@/components/common/status-badge";
import { LimitBanner } from "@/components/copilot/limit-banner";
import { ApiError } from "@/lib/api/client";
import type { AuthLocale } from "@/lib/auth/types";
import { isSafeInternalLink } from "@/lib/copilot/view";
import { generateExecutiveBrief } from "@/lib/nexus/api";
import { fillNexusTemplate, getNexusCopy, type NexusMessages } from "@/lib/nexus/messages";

export function formatExecutiveBriefMarkdown(
  brief: NexusExecutiveBriefDto,
  copy: NexusMessages,
): string {
  const lines: string[] = [
    `# ${copy.executive.heading}`,
    `- ${fillNexusTemplate(copy.executive.asOfLabel, { date: brief.asOf })}`,
    `- ${brief.scope === "platform" ? copy.executive.scopePlatform : copy.executive.scopeAgency}`,
    `- ${copy.executive.provisionalLabel}`,
    `- ${copy.executive.reportedProgressNote}`,
    "",
    brief.summary,
    "",
  ];

  for (const sec of brief.sections) {
    lines.push(`## ${copy.executive.sections[sec.key]}`);
    if (sec.empty || sec.claims.length === 0) {
      lines.push(`- ${copy.executive.noItems}`);
    } else {
      for (const c of sec.claims) {
        const refs = c.sourceRefs.map((n) => `[${n}]`).join(" ");
        lines.push(`- ${c.text}${refs ? ` ${refs}` : ""}`);
      }
    }
    lines.push("");
  }

  if (brief.sources.length > 0) {
    lines.push(`## ${fillNexusTemplate(copy.executive.sourcesHeading, { count: brief.sources.length })}`);
    for (const s of brief.sources) {
      lines.push(`- [${s.n}] ${s.label}${s.asOf ? ` (${s.asOf})` : ""}`);
    }
  }

  return lines.join("\n");
}

function evidenceVariant(level: NexusExecutiveBriefDto["evidence"]["level"]): "success" | "warning" | "danger" {
  if (level === "VERIFIED") return "success";
  if (level === "PARTIAL") return "warning";
  return "danger";
}

export function ExecutiveBriefPanel({
  brief,
  copy,
  onRefresh,
  refreshing = false,
}: {
  brief: NexusExecutiveBriefDto;
  copy: NexusMessages;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [activeSourceN, setActiveSourceN] = useState<number | null>(null);

  const handleCopy = () => {
    const md = formatExecutiveBriefMarkdown(brief, copy);
    void navigator.clipboard?.writeText(md).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  const handleExportMarkdown = () => {
    const md = formatExecutiveBriefMarkdown(brief, copy);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `infraos-executive-brief-${brief.asOf.slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <section
      aria-label={copy.executive.heading}
      className="rounded-xl border border-border bg-surface p-5 space-y-4"
    >
      {/* Header & export toolbar */}
      <header className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-text">{copy.executive.heading}</h2>
            <StatusBadge
              variant={evidenceVariant(brief.evidence.level)}
              size="sm"
              label={fillNexusTemplate(copy.brief.evidenceLevel, {
                level: copy.brief.evidenceLevels[brief.evidence.level],
              })}
            />
            <StatusBadge
              variant="neutral"
              size="sm"
              label={
                brief.scope === "platform"
                  ? copy.executive.scopePlatform
                  : copy.executive.scopeAgency
              }
            />
          </div>
          <p className="font-mono text-xs tabular-nums text-text-muted">
            {fillNexusTemplate(copy.executive.asOfLabel, { date: brief.asOf })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text cursor-pointer"
          >
            {copied ? <CheckIcon aria-hidden="true" className="size-3.5" /> : <CopyIcon aria-hidden="true" className="size-3.5" />}
            <span>{copied ? copy.executive.copiedButton : copy.executive.copyButton}</span>
          </button>

          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text cursor-pointer"
          >
            <DownloadIcon aria-hidden="true" className="size-3.5" />
            <span>{copy.executive.markdownExport}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text cursor-pointer"
          >
            <PrinterIcon aria-hidden="true" className="size-3.5" />
            <span>{copy.executive.printExport}</span>
          </button>

          {onRefresh ? (
            <button
              type="button"
              disabled={refreshing}
              onClick={onRefresh}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text disabled:opacity-50 cursor-pointer"
            >
              <RefreshCwIcon aria-hidden="true" className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>{copy.executive.regenerate}</span>
            </button>
          ) : null}
        </div>
      </header>

      {/* Mandatory provisional finance & reported progress disclosures */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <p className="flex items-start gap-1.5 rounded-md border border-border bg-surface-muted/50 px-3 py-2 text-xs text-text-secondary">
          <InfoIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span>{copy.executive.provisionalLabel}</span>
        </p>
        <p className="flex items-start gap-1.5 rounded-md border border-border bg-surface-muted/50 px-3 py-2 text-xs text-text-secondary">
          <InfoIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span>{copy.executive.reportedProgressNote}</span>
        </p>
      </div>

      {/* Partial notice */}
      {brief.status === "PARTIAL" ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3 text-xs text-[var(--status-warning-fg)]"
        >
          <AlertTriangleIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{copy.executive.partialNotice}</span>
        </div>
      ) : null}

      {/* Unverified figures notice */}
      {brief.evidence.unverifiedFigures.length > 0 ? (
        <div
          role="status"
          className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3 text-xs text-[var(--status-warning-fg)]"
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <ShieldAlertIcon aria-hidden="true" className="size-4 shrink-0" />
            <span>{copy.brief.unverifiedHeading}</span>
          </div>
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
        </div>
      ) : null}

      {/* Summary */}
      <p className="text-sm leading-relaxed text-text">{brief.summary}</p>

      {/* Sections */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {brief.sections.map((sec) => (
          <div
            key={sec.key}
            data-executive-section={sec.key}
            className="rounded-lg border border-border bg-surface-muted/30 p-3.5 space-y-2"
          >
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              {copy.executive.sections[sec.key]}
            </h3>
            {sec.empty || sec.claims.length === 0 ? (
              <p className="text-xs text-text-muted">{copy.executive.noItems}</p>
            ) : (
              <ul className="space-y-2">
                {sec.claims.map((claim, idx) => (
                  <li
                    key={idx}
                    className="rounded-md border border-border/70 bg-surface p-2.5 text-xs leading-relaxed text-text"
                  >
                    <p>{claim.text}</p>
                    {claim.sourceRefs.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {claim.sourceRefs.map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setActiveSourceN(n)}
                            aria-label={fillNexusTemplate(copy.brief.citationAria, { n })}
                            className={`inline-flex min-h-5 items-center rounded border px-1.5 font-mono text-[11px] font-semibold tabular-nums cursor-pointer ${
                              activeSourceN === n
                                ? "border-[var(--status-selected-border)] bg-[var(--status-selected-bg)] text-text"
                                : "border-border bg-surface-muted text-text-secondary hover:text-text"
                            }`}
                          >
                            [{n}]
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      {/* Sources list */}
      {brief.sources.length > 0 ? (
        <div className="border-t border-border pt-3 space-y-2">
          <h3 className="text-xs font-semibold text-text-secondary">
            {fillNexusTemplate(copy.executive.sourcesHeading, { count: brief.sources.length })}
          </h3>
          <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {brief.sources.map((src) => {
              const safeLink = src.link && isSafeInternalLink(src.link) ? src.link : null;
              const isHighlighted = activeSourceN === src.n;
              return (
                <li
                  key={src.n}
                  className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs ${
                    isHighlighted
                      ? "border-[var(--status-selected-border)] bg-[var(--status-selected-bg)] text-text"
                      : "border-border/70 bg-surface-muted/40 text-text-secondary"
                  }`}
                >
                  <span className="min-w-0 truncate">
                    <span className="mr-1.5 font-mono font-semibold text-text">[{src.n}]</span>
                    <span>{src.label}</span>
                  </span>
                  {safeLink ? (
                    <Link
                      href={safeLink}
                      className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-text hover:underline"
                    >
                      <ExternalLinkIcon aria-hidden="true" className="size-3" />
                    </Link>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

/**
 * Self-contained "Generate Intelligence Brief" trigger + inline panel for SUPER_ADMIN and GOV_ADMIN dashboards.
 */
export function ExecutiveBriefTrigger({ locale }: { locale: AuthLocale }) {
  const copy = getNexusCopy(locale);
  const [loading, setLoading] = useState(false);
  const [brief, setBrief] = useState<NexusExecutiveBriefDto | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [failed, setFailed] = useState(false);
  const [limitKind, setLimitKind] = useState<
    "rate_limited" | "budget_exceeded" | "disabled" | "unavailable" | null
  >(null);

  const run = async () => {
    setLoading(true);
    setForbidden(false);
    setFailed(false);
    setLimitKind(null);

    try {
      const data = await generateExecutiveBrief(locale);
      setBrief(data);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          setForbidden(true);
        } else if (err.code === "FEATURE_DISABLED") {
          setLimitKind("disabled");
        } else if (err.code === "AI_BUDGET_EXCEEDED") {
          setLimitKind("budget_exceeded");
        } else if (err.status === 429 || err.code === "AI_RATE_LIMITED" || err.code === "AI_CONCURRENCY_EXCEEDED") {
          setLimitKind("rate_limited");
        } else {
          setFailed(true);
        }
      } else {
        setFailed(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-text">{copy.executive.heading}</p>
          <p className="text-xs text-text-muted">{copy.executive.provisionalLabel}</p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void run()}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <Loader2Icon aria-hidden="true" className="size-3.5 animate-spin" />
          ) : (
            <SparklesIcon aria-hidden="true" className="size-3.5" />
          )}
          <span>{loading ? copy.executive.generating : copy.executive.generateButton}</span>
        </button>
      </div>

      {limitKind ? <LimitBanner kind={limitKind} locale={locale} /> : null}

      {forbidden ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-4 py-2.5 text-xs text-[var(--status-warning-fg)]"
        >
          <LockIcon aria-hidden="true" className="size-4 shrink-0" />
          <span>{copy.executive.forbiddenNotice}</span>
        </div>
      ) : null}

      {failed ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-2.5 text-xs text-[var(--status-danger-fg)]"
        >
          <span className="inline-flex items-center gap-2">
            <CloudOffIcon aria-hidden="true" className="size-4 shrink-0" />
            <span>{copy.executive.failedNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => void run()}
            className="inline-flex min-h-7 items-center rounded border border-[var(--status-danger-border)] bg-surface px-2.5 text-xs font-semibold text-text hover:bg-surface-muted cursor-pointer"
          >
            {copy.executive.retry}
          </button>
        </div>
      ) : null}

      {brief ? (
        <ExecutiveBriefPanel
          brief={brief}
          copy={copy}
          onRefresh={() => void run()}
          refreshing={loading}
        />
      ) : null}
    </div>
  );
}
