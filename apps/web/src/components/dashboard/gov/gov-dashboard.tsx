"use client";

import Link from "next/link";
import {
  AlertTriangleIcon,
  ArrowUpRightIcon,
  FolderKanbanIcon,
  GavelIcon,
  MapIcon,
  MessageSquareWarningIcon,
  WalletIcon,
} from "lucide-react";

import { ChartCard } from "@/components/charts/chart-card";
import { BarChart } from "@/components/charts/lazy";
import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { ExecutiveBriefTrigger } from "@/components/nexus/executive-brief";
import type { AuthLocale } from "@/lib/auth/types";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { useGovDashboard } from "@/lib/projects/dashboard/use-gov-dashboard";

import { formatColomboDate } from "../data-freshness";

const STRATEGIC_LINKS = [
  { href: "/finance", label: "Fiscal Command", desc: "Budgets & payments", icon: WalletIcon },
  { href: "/risk", label: "Risk Observatory", desc: "Deterministic scores", icon: AlertTriangleIcon },
  { href: "/inframap", label: "InfraMap GIS", desc: "Spatial corridors", icon: MapIcon },
  { href: "/issues", label: "Citizen Issues", desc: "Agency-scoped triage", icon: MessageSquareWarningIcon },
] as const;

/**
 * Government Administrator — National Portfolio Intelligence.
 * Preserves organization/descendant scope (never unrestricted platform access).
 */
export function GovDashboard({ locale }: { locale: AuthLocale }) {
  const copy = getDashboardCopy(locale);
  const state = useGovDashboard(locale);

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
        description="No projects are currently stored inside your organization governance scope."
        action={
          <Link href="/projects" className="text-sm font-medium text-link underline">
            {copy.projects}
          </Link>
        }
      />
    );
  }

  const chartRows = model.mainRows
    .filter((row): row is typeof row & { value: number } => typeof row.value === "number" && row.value > 0)
    .map((row) => ({ status: row.label, count: row.value }));

  return (
    <div data-dashboard-role="gov" data-dashboard-edition="national-portfolio" className="space-y-6">
      {/* Compact Portfolio Context Header */}
      <section aria-labelledby="gov-portfolio-title" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--infra-orange-text)]">
              {model.eyebrow}
            </span>
            <StatusBadge variant={model.badge.variant} size="sm" label={model.badge.label} />
          </div>
          <h1 id="gov-portfolio-title" className="text-2xl font-bold tracking-tight text-text leading-tight">
            National Portfolio Intelligence
          </h1>
          <p className="text-sm text-text-secondary">
            Strategic delivery risk, pending approvals, provisional expenditure, and agency portfolio oversight.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href="/finance"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text transition-colors"
          >
            <WalletIcon className="size-3.5" aria-hidden="true" />
            <span>Finance Summary</span>
          </Link>
          <Link
            href="/projects/reviews"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <GavelIcon className="size-4" aria-hidden="true" />
            <span>Approval Queue</span>
          </Link>
        </div>
      </section>

      {/* NEXUS Executive Intelligence Brief (GOV_ADMIN) */}
      <ExecutiveBriefTrigger locale={locale} />

      {/* Portfolio Signal Strip */}
      <section aria-label="Portfolio indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
            <div className="mt-2 text-xl xl:text-[22px] font-bold tracking-tight text-text font-mono tabular-nums leading-snug">
              {kpi.value !== null ? kpi.value : "—"}
            </div>
            <p className="mt-1 text-xs text-text-muted">
              {kpi.value === null ? (kpi.unavailableReason ?? copy.unavailable) : (kpi.helperText ?? "Within organization scope")}
            </p>
          </Link>
        ))}
      </section>

      {/* ASYMMETRIC 8/4 STRATEGIC CORE */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left (8 cols): Portfolio Status Breakdown + Strategic Modules */}
        <div className="lg:col-span-8 space-y-6 min-w-0">
          <ChartCard
            title={model.mainTitle}
            description="Stored portfolio counts inside your authorized organization scope (provisional financial disclosures apply)."
          >
            {model.mainUnavailable ? (
              <p className="py-6 text-xs text-text-muted">{model.mainUnavailable}</p>
            ) : chartRows.length > 0 ? (
              <BarChart
                data={chartRows}
                xKey="status"
                xLabel="Category"
                series={[{ key: "count", label: "Projects", color: "var(--chart-2)" }]}
                orientation="rows"
                ariaLabel="Organization portfolio distribution chart"
                height={Math.max(210, chartRows.length * 46)}
                showLegend={false}
              />
            ) : (
              <EmptyState title="No portfolio rows to plot" description="Counts will render once projects enter your scope." />
            )}
          </ChartCard>

          <section aria-label="Strategic governance modules" className="rounded-xl border border-border bg-surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-text">Portfolio Oversight Workspaces</h2>
              <span className="text-xs text-text-muted">Organization scope</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {STRATEGIC_LINKS.map((item) => (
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

        {/* Right (4 cols): Priority Decision Queue */}
        <section
          aria-labelledby="gov-decision-queue"
          className="lg:col-span-4 rounded-xl border border-border bg-surface p-5 min-w-0"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 id="gov-decision-queue" className="text-base font-semibold text-text">
                Priority Decision Queue
              </h2>
              <p className="text-xs text-text-muted">Items requiring executive review or approval</p>
            </div>
            {model.queueViewAllHref ? (
              <Link href={model.queueViewAllHref} className="text-xs font-semibold text-link hover:underline shrink-0">
                View all →
              </Link>
            ) : null}
          </div>

          {model.queueUnavailable ? (
            <p className="py-4 text-xs text-text-muted">{model.queueUnavailable}</p>
          ) : model.queue.length === 0 ? (
            <EmptyState
              title="No urgent decisions pending"
              description="Submitted projects and maker-checker approvals will appear here."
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

      {/* Recent Authorized Project Activity */}
      <section aria-labelledby="gov-recent-activity" className="rounded-xl border border-border bg-surface p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FolderKanbanIcon className="size-4 text-text-muted" aria-hidden="true" />
            <h2 id="gov-recent-activity" className="text-base font-semibold text-text">
              {model.activityTitle}
            </h2>
          </div>
          <Link href="/projects" className="text-xs font-semibold text-link hover:underline">
            All projects →
          </Link>
        </div>

        {model.activity.length === 0 ? (
          <p className="py-2 text-xs text-text-muted">No recent project activity recorded.</p>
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
