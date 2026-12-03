"use client";

import Link from "next/link";
import {
  AlertTriangleIcon,
  ArrowUpRightIcon,
  FilePenIcon,
  FolderKanbanIcon,
  GitForkIcon,
  MapIcon,
} from "lucide-react";

import { ChartCard } from "@/components/charts/chart-card";
import { BarChart } from "@/components/charts/lazy";
import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import type { AuthLocale } from "@/lib/auth/types";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { useAgencyDashboard } from "@/lib/projects/dashboard/use-agency-dashboard";
import { useSessionAgencyId } from "@/lib/projects/dashboard/role-model";

import { formatColomboDate } from "../data-freshness";

const COORDINATION_LINKS = [
  { href: "/roadsync/conflicts", label: "Conflict Lab", desc: "Spatial overlaps", icon: AlertTriangleIcon },
  { href: "/roadsync/coordination", label: "Coordination Hub", desc: "Inter-agency threads", icon: GitForkIcon },
  { href: "/inframap", label: "InfraMap GIS", desc: "Corridor layers", icon: MapIcon },
  { href: "/projects", label: "Agency Projects", desc: "Scoped register", icon: FolderKanbanIcon },
] as const;

/**
 * Agency Officer — Coordination Intelligence.
 * Connects RoadSync, InfraMap, and ProjectTrace while preserving partial-scan disclosures.
 */
export function AgencyDashboard({ locale }: { locale: AuthLocale }) {
  const copy = getDashboardCopy(locale);
  const agencyId = useSessionAgencyId();
  const state = useAgencyDashboard(locale, agencyId);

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
      <EmptyState
        title={copy.empty}
        description="No work requests, conflicts, or projects are currently stored in your agency scope."
        action={
          <Link
            href="/roadsync/work-requests/new"
            className="inline-flex min-h-[38px] items-center rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            New Work Request
          </Link>
        }
      />
    );
  }

  const pipelineRows = model.mainRows
    .filter((row): row is typeof row & { value: number } => typeof row.value === "number" && row.value > 0)
    .map((row) => ({ stage: row.label, count: row.value }));

  return (
    <div data-dashboard-role="agency" data-dashboard-edition="coordination-intelligence" className="space-y-6">
      {/* Agency Context Header */}
      <section aria-labelledby="agency-coord-title" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--infra-orange-text)]">
              {model.eyebrow}
            </span>
            <StatusBadge variant={model.badge.variant} size="sm" label={model.badge.label} />
          </div>
          <h1 id="agency-coord-title" className="text-2xl font-bold tracking-tight text-text leading-tight">
            Coordination Intelligence
          </h1>
          <p className="text-sm text-text-secondary">
            RoadSync work-request pipeline, spatial conflict triage, and inter-agency coordination schedules.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href="/inframap"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text transition-colors"
          >
            <MapIcon className="size-3.5" aria-hidden="true" />
            <span>Open InfraMap</span>
          </Link>
          <Link
            href="/roadsync/work-requests/new"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <FilePenIcon className="size-4" aria-hidden="true" />
            <span>New Work Request</span>
          </Link>
        </div>
      </section>

      {/* Coordination Signal Strip */}
      <section aria-label="Agency coordination indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
              {kpi.value === null ? (kpi.unavailableReason ?? copy.unavailable) : (kpi.helperText ?? "Agency operational scope")}
            </p>
          </Link>
        ))}
      </section>

      {/* ASYMMETRIC 7/5 COORDINATION CORE */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left (7 cols): Work Request Pipeline Chart + Connected Spatial Workflows */}
        <div className="lg:col-span-7 space-y-6 min-w-0">
          <ChartCard
            title={model.mainTitle}
            description="Stored work-request and coordination counts inside your agency scope (no fabricated savings or avoided-conflict estimates)."
          >
            {model.mainUnavailable ? (
              <p className="py-6 text-xs text-text-muted">{model.mainUnavailable}</p>
            ) : pipelineRows.length > 0 ? (
              <BarChart
                data={pipelineRows}
                xKey="stage"
                xLabel="Stage"
                series={[{ key: "count", label: "Records", color: "var(--chart-3)" }]}
                orientation="rows"
                ariaLabel="Agency work request pipeline distribution"
                height={Math.max(210, pipelineRows.length * 46)}
                showLegend={false}
              />
            ) : (
              <EmptyState title="No active pipeline records" description="Submit a work request to populate the coordination pipeline." />
            )}
          </ChartCard>

          <section aria-label="Connected coordination modules" className="rounded-xl border border-border bg-surface p-5">
            <h2 className="mb-3 text-sm font-semibold text-text">Connected Spatial &amp; Corridor Workspaces</h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {COORDINATION_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex flex-col gap-1.5 rounded-lg border border-border bg-background/60 p-3 transition-colors hover:border-border-strong hover:bg-surface-muted"
                >
                  <item.icon className="size-4 text-[var(--infra-orange-text)]" aria-hidden="true" />
                  <div className="text-xs font-semibold text-text">{item.label}</div>
                  <div className="text-[11px] text-text-muted">{item.desc}</div>
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Right (5 cols): Coordination & Conflict Decision Queue */}
        <section
          aria-labelledby="agency-decision-queue"
          className="lg:col-span-5 rounded-xl border border-border bg-surface p-5 min-w-0"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 id="agency-decision-queue" className="text-base font-semibold text-text">
                Coordination &amp; Conflict Queue
              </h2>
              <p className="text-xs text-text-muted">Pending acknowledgements and inter-agency responses</p>
            </div>
            {model.queueViewAllHref ? (
              <Link href={model.queueViewAllHref} className="text-xs font-semibold text-link hover:underline shrink-0">
                View all →
              </Link>
            ) : null}
          </div>

          {model.queueNote ? (
            <p className="mb-3 rounded-md border border-status-warning-border bg-status-warning-bg px-3 py-2 text-xs text-status-warning-fg" role="status">
              {model.queueNote}
            </p>
          ) : null}

          {model.queueUnavailable ? (
            <p className="py-4 text-xs text-text-muted">{model.queueUnavailable}</p>
          ) : model.queue.length === 0 ? (
            <EmptyState
              title="No pending conflicts or requests"
              description="Active RoadSync conflicts and coordination requests requiring your agency will appear here."
            />
          ) : (
            <ul className="divide-y divide-border">
              {model.queue.map((item) => (
                <li key={item.id} className="py-3 first:pt-1 last:pb-0">
                  <Link href={item.href} className="group flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-text group-hover:text-link truncate">{item.title}</div>
                      {item.context ? (
                        <div className="text-xs text-text-secondary truncate">{item.context}</div>
                      ) : null}
                    </div>
                    <StatusBadge variant={item.statusVariant} size="sm" label={item.statusLabel} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Agency Project & Coordination Activity */}
      <section aria-labelledby="agency-recent-activity" className="rounded-xl border border-border bg-surface p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="agency-recent-activity" className="text-base font-semibold text-text">
            {model.activityTitle}
          </h2>
          <Link href="/projects" className="text-xs font-semibold text-link hover:underline">
            Agency register →
          </Link>
        </div>

        {model.activity.length === 0 ? (
          <p className="py-2 text-xs text-text-muted">No recent agency project records.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {model.activity.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-start justify-between gap-3 rounded-lg border border-border bg-background/50 p-3 transition-colors hover:border-border-strong hover:bg-surface-muted"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-text truncate">{item.title}</div>
                  {item.context ? <div className="mt-0.5 text-[11px] text-text-muted truncate">{item.context}</div> : null}
                  {item.time ? (
                    <div className="mt-1 font-mono text-[11px] text-text-muted">
                      {formatColomboDate(item.time, locale)}
                    </div>
                  ) : null}
                </div>
                {item.statusLabel ? (
                  <StatusBadge variant={item.statusVariant ?? "neutral"} size="sm" label={item.statusLabel} />
                ) : null}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
