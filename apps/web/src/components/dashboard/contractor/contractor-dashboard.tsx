"use client";

import Link from "next/link";
import { ArrowUpRightIcon, ClipboardCheckIcon, FolderKanbanIcon, HardHatIcon } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import type { AuthLocale } from "@/lib/auth/types";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { useContractorDashboard } from "@/lib/projects/dashboard/use-contractor-dashboard";

import { formatColomboDate } from "../data-freshness";

/**
 * Contractor — Delivery & Commitments Workspace.
 * Honors server-enforced assignment scope and never exposes confidential agency finance records.
 */
export function ContractorDashboard({ locale }: { locale: AuthLocale }) {
  const copy = getDashboardCopy(locale);
  const state = useContractorDashboard(locale);

  if (state.status === "loading") {
    return <LoadingState variant="section" label={copy.loading} />;
  }
  if (state.status === "forbidden") {
    return <ErrorState title={copy.forbidden} />;
  }
  if (state.status === "error") {
    return <ErrorState title={copy.unavailable} onRetry={state.onRetry} />;
  }

  const { model } = state;

  if (model.isEmpty) {
    return (
      <div data-dashboard-role="contractor" data-dashboard-edition="delivery-commitments" className="space-y-5">
        <section aria-labelledby="contractor-empty-title" className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--infra-orange-text)]">
              {model.eyebrow}
            </span>
            <StatusBadge variant={model.badge.variant} size="sm" label={model.badge.label} />
          </div>
          <h1 id="contractor-empty-title" className="text-2xl font-bold tracking-tight text-text leading-tight">
            Delivery &amp; Commitments Workspace
          </h1>
        </section>
        <EmptyState
          title="No projects currently linked to your contractor account"
          description="Contract assignments are enforced server-side. Contact your lead agency officer to link your account to an active project contract."
          action={
            <Link href="/projects" className="text-sm font-medium text-link underline">
              View authorized projects
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div data-dashboard-role="contractor" data-dashboard-edition="delivery-commitments" className="space-y-6">
      {/* Contractor Identity & Assignment Header */}
      <section aria-labelledby="contractor-workspace-title" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--infra-orange-text)]">
              {model.eyebrow}
            </span>
            <StatusBadge variant={model.badge.variant} size="sm" label={model.badge.label} />
          </div>
          <h1 id="contractor-workspace-title" className="text-2xl font-bold tracking-tight text-text leading-tight">
            Delivery &amp; Commitments Workspace
          </h1>
          <p className="text-sm text-text-secondary">
            Assigned project deliverables, submitted vs verified progress status, and authorized commitment updates.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href="/projects"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <HardHatIcon className="size-4" aria-hidden="true" />
            <span>Assigned Projects</span>
          </Link>
        </div>
      </section>

      {/* Commitment Hero Strip */}
      <section aria-label="Commitment metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {model.kpis.map((kpi) => (
          <Link
            key={kpi.id}
            href={kpi.href}
            className="group rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-text-secondary">
              <span className="truncate">{kpi.label}</span>
              <ArrowUpRightIcon className="size-3.5 shrink-0 text-text-muted group-hover:text-text" aria-hidden="true" />
            </div>
            <div className="mt-2 text-3xl font-bold tracking-tight text-text font-mono tabular-nums">
              {kpi.value !== null ? kpi.value : "—"}
            </div>
            <p className="mt-1 text-xs text-text-muted">
              {kpi.value === null ? (kpi.unavailableReason ?? copy.unavailable) : (kpi.helperText ?? "Reported vs verified kept distinct")}
            </p>
          </Link>
        ))}
      </section>

      {/* ASYMMETRIC 7/5 COMMITMENTS CORE */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left (7 cols): Assigned Deliverables & Progress */}
        <section aria-labelledby="contractor-progress" className="lg:col-span-7 rounded-xl border border-border bg-surface p-5 space-y-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FolderKanbanIcon className="size-4 text-[var(--infra-orange-text)]" aria-hidden="true" />
              <h2 id="contractor-progress" className="text-base font-semibold text-text">
                {model.mainTitle}
              </h2>
            </div>
            <StatusBadge variant="info" size="sm" label="Submitted ≠ Verified" />
          </div>

          {model.mainUnavailable ? (
            <p className="text-xs text-text-muted">{model.mainUnavailable}</p>
          ) : model.mainRows.length === 0 ? (
            <EmptyState title="No deliverable progress rows" description="Assigned project delivery progress will appear here." />
          ) : (
            <ul className="divide-y divide-border">
              {model.mainRows.map((row) => (
                <li key={row.id} className="py-3 first:pt-1 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    {row.href ? (
                      <Link href={row.href} className="text-sm font-semibold text-text hover:text-link truncate">
                        {row.label}
                      </Link>
                    ) : (
                      <span className="text-sm font-semibold text-text truncate">{row.label}</span>
                    )}
                    <div className="flex items-center gap-2 shrink-0">
                      {row.badge ? <StatusBadge variant={row.badge.variant} size="sm" label={row.badge.label} /> : null}
                      <span className="font-mono text-sm font-semibold text-text tabular-nums">
                        {row.value !== null ? row.value : (row.unavailableText ?? "—")}
                      </span>
                    </div>
                  </div>
                  {typeof row.width === "number" ? (
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
                      <div className="h-full rounded-full bg-[var(--chart-1)]" style={{ width: `${Math.min(100, Math.max(0, row.width))}%` }} />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Right (5 cols): Upcoming Actions & Submission Feedback */}
        <div className="lg:col-span-5 space-y-6 min-w-0">
          <section aria-labelledby="contractor-queue" className="rounded-xl border border-border bg-surface p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardCheckIcon className="size-4 text-text-muted" aria-hidden="true" />
                <h2 id="contractor-queue" className="text-base font-semibold text-text">
                  Upcoming Commitments
                </h2>
              </div>
              {model.queueViewAllHref ? (
                <Link href={model.queueViewAllHref} className="text-xs font-semibold text-link hover:underline">
                  View all →
                </Link>
              ) : null}
            </div>

            {model.queueUnavailable ? (
              <p className="text-xs text-text-muted">{model.queueUnavailable}</p>
            ) : model.queue.length === 0 ? (
              <p className="py-2 text-xs text-text-muted">No pending milestone or evidence actions.</p>
            ) : (
              <ul className="divide-y divide-border">
                {model.queue.map((item) => (
                  <li key={item.id} className="py-2.5 first:pt-1 last:pb-0">
                    <Link href={item.href} className="group flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-text group-hover:text-link truncate">{item.title}</div>
                        {item.context ? <div className="text-[11px] text-text-muted truncate">{item.context}</div> : null}
                      </div>
                      <StatusBadge variant={item.statusVariant} size="sm" label={item.statusLabel} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="contractor-activity" className="rounded-xl border border-border bg-surface p-5">
            <h2 id="contractor-activity" className="mb-3 text-base font-semibold text-text">
              {model.activityTitle}
            </h2>
            {model.activity.length === 0 ? (
              <p className="text-xs text-text-muted">No recent submission or payment activity.</p>
            ) : (
              <ul className="divide-y divide-border">
                {model.activity.map((item) => (
                  <li key={item.id} className="py-2.5 first:pt-1 last:pb-0">
                    <Link href={item.href} className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-text truncate">{item.title}</span>
                      {item.time ? <span className="font-mono text-text-muted shrink-0">{formatColomboDate(item.time, locale)}</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
