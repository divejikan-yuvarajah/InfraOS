"use client";

import Link from "next/link";
import { ArrowUpRightIcon, ClipboardCheckIcon, MapPinIcon, ShieldCheckIcon } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import type { AuthLocale } from "@/lib/auth/types";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { useInspectorDashboard } from "@/lib/projects/dashboard/use-inspector-dashboard";

import { formatColomboDate } from "../data-freshness";

/**
 * Inspector — Field Intelligence Centre (Mobile-First).
 * Prioritizes today's inspection agenda, overdue/revision items, and reported vs verified progress.
 */
export function InspectorDashboard({ locale }: { locale: AuthLocale }) {
  const copy = getDashboardCopy(locale);
  const state = useInspectorDashboard(locale);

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
      <div data-dashboard-role="inspector" data-dashboard-edition="field-intelligence" className="space-y-5">
        <section aria-labelledby="inspector-empty-title" className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--infra-orange-text)]">
              {model.eyebrow}
            </span>
            <StatusBadge variant={model.badge.variant} size="sm" label={model.badge.label} />
          </div>
          <h1 id="inspector-empty-title" className="text-2xl font-bold tracking-tight text-text leading-tight">
            Field Intelligence Centre
          </h1>
        </section>
        <EmptyState
          title="No inspections currently assigned"
          description="Assigned field inspections and verification requests will appear here once scheduled by an agency officer or project manager."
          action={
            <Link
              href="/inspections"
              className="inline-flex min-h-[44px] items-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Open Inspections Register
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div data-dashboard-role="inspector" data-dashboard-edition="field-intelligence" className="space-y-6">
      {/* Mobile-First Field Context Header */}
      <section aria-labelledby="inspector-field-title" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--infra-orange-text)]">
              {model.eyebrow}
            </span>
            <StatusBadge variant={model.badge.variant} size="sm" label={model.badge.label} />
          </div>
          <h1 id="inspector-field-title" className="text-2xl font-bold tracking-tight text-text leading-tight">
            Field Intelligence Centre
          </h1>
          <p className="text-sm text-text-secondary">
            Assigned site inspections, overdue verifications, and observed versus contractor-reported progress.
          </p>
        </div>

        <Link
          href="/inspections"
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <ClipboardCheckIcon className="size-4" aria-hidden="true" />
          <span>Inspection Agenda</span>
        </Link>
      </section>

      {/* Field Agenda Signal Strip */}
      <section aria-label="Inspection summary counts" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {model.kpis.map((kpi) => (
          <Link
            key={kpi.id}
            href={kpi.href}
            className="group rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-text-secondary">
              <span className="truncate">{kpi.label}</span>
              <ArrowUpRightIcon className="size-3.5 shrink-0 text-text-muted" aria-hidden="true" />
            </div>
            <div className="mt-2 text-3xl font-bold tracking-tight text-text font-mono tabular-nums">
              {kpi.value !== null ? kpi.value : "—"}
            </div>
            <p className="mt-1 text-xs text-text-muted">
              {kpi.value === null ? (kpi.unavailableReason ?? copy.unavailable) : (kpi.helperText ?? "Assigned field scope")}
            </p>
          </Link>
        ))}
      </section>

      {/* MOBILE-FIRST AGENDA (7 cols) + VERIFICATION COMPARISON (5 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Primary: Field Inspection Agenda (48px touch targets) */}
        <section
          aria-labelledby="inspector-agenda-queue"
          className="lg:col-span-7 rounded-xl border border-border bg-surface p-5 min-w-0"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 id="inspector-agenda-queue" className="text-base font-semibold text-text">
                Field Inspection Agenda
              </h2>
              <p className="text-xs text-text-muted">Ordered by overdue, revision required, today, and in-progress</p>
            </div>
            {model.queueViewAllHref ? (
              <Link href={model.queueViewAllHref} className="text-xs font-semibold text-link hover:underline shrink-0">
                All inspections →
              </Link>
            ) : null}
          </div>

          {model.queueUnavailable ? (
            <p className="py-4 text-xs text-text-muted">{model.queueUnavailable}</p>
          ) : model.queue.length === 0 ? (
            <EmptyState
              title="No active field inspections"
              description="You have no overdue, revision-required, or scheduled site visits right now."
            />
          ) : (
            <ul className="divide-y divide-border">
              {model.queue.map((item) => (
                <li key={item.id} className="py-2 first:pt-0 last:pb-0">
                  <Link
                    href={item.href}
                    className="group flex min-h-[52px] items-center justify-between gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-surface-muted"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-text group-hover:text-link truncate">{item.title}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                        {item.context ? (
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPinIcon className="size-3 text-text-muted" aria-hidden="true" />
                            <span>{item.context}</span>
                          </span>
                        ) : null}
                        {item.dueDate ? (
                          <span className="font-mono text-[11px] text-text-muted">
                            Due {formatColomboDate(item.dueDate, locale)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <StatusBadge variant={item.statusVariant} size="sm" label={item.statusLabel} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Secondary: Reported vs Verified Comparison + Recent Field Evidence */}
        <div className="lg:col-span-5 space-y-6 min-w-0">
          <section aria-labelledby="inspector-verification" className="rounded-xl border border-border bg-surface p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheckIcon className="size-4 text-[var(--infra-orange-text)]" aria-hidden="true" />
                <h2 id="inspector-verification" className="text-base font-semibold text-text">
                  {model.mainTitle}
                </h2>
              </div>
              <StatusBadge variant="neutral" size="sm" label="Observed vs Reported" />
            </div>

            {model.mainUnavailable ? (
              <p className="text-xs text-text-muted">{model.mainUnavailable}</p>
            ) : model.mainRows.length === 0 ? (
              <p className="text-xs text-text-muted">Verification comparisons appear once inspections are submitted.</p>
            ) : (
              <ul className="divide-y divide-border">
                {model.mainRows.map((row) => (
                  <li key={row.id} className="py-2.5 first:pt-1 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-text truncate">{row.label}</span>
                      <span className="font-mono text-xs font-semibold text-text tabular-nums shrink-0">
                        {row.value !== null ? row.value : (row.unavailableText ?? "—")}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="inspector-activity" className="rounded-xl border border-border bg-surface p-5">
            <h2 id="inspector-activity" className="mb-3 text-base font-semibold text-text">
              {model.activityTitle}
            </h2>
            {model.activity.length === 0 ? (
              <p className="text-xs text-text-muted">No recent field verification activity.</p>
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
