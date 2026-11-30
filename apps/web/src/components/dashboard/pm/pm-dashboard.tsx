"use client";

import Link from "next/link";

import { PageHeader } from "@/components/common/page-header";
import { ContentSkeleton } from "@/components/feedback/content-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import type { AuthLocale } from "@/lib/auth/types";
import type { DashboardCopy } from "@/lib/projects/dashboard-messages";
import { dashboardStatusLabel } from "@/lib/projects/dashboard-view";
import type {
  PmDashboardModel,
  PmDashboardState,
  PmQueueKind,
} from "@/lib/projects/dashboard/use-pm-dashboard";

import { ActionQueue } from "../action-queue";
import { ActivityFeed } from "../activity-feed";
import { DashboardLayout } from "../dashboard-layout";
import {
  DataFreshness,
  formatColomboDate,
  formatColomboDateTime,
} from "../data-freshness";
import { KpiRow, type KpiRowItem } from "../kpi-row";
import { MainPanel } from "../main-panel";

export type PmDashboardProps = {
  state: PmDashboardState;
  copy: DashboardCopy;
  locale: AuthLocale;
  /** Read scope line, for example "Agency read scope". */
  scopeText: string;
};

function kindLabel(kind: PmQueueKind, copy: DashboardCopy): string {
  switch (kind) {
    case "overdue":
      return copy.kindOverdue;
    case "due":
      return copy.kindDue;
    case "review":
      return copy.kindReview;
    default:
      return copy.kindConflict;
  }
}

function buildKpis(model: PmDashboardModel, copy: DashboardCopy): KpiRowItem[] {
  const meta: Record<string, { label: string; reason: string; helper?: string }> = {
    milestonesDue: { label: copy.due, reason: copy.milestonesUnavailable },
    overdue: { label: copy.overdue, reason: copy.milestonesUnavailable, helper: copy.plannedMeaning },
    reviews: { label: copy.reviews, reason: copy.reviewsUnavailable },
    risk: { label: copy.criticalConflicts, reason: copy.conflictsUnavailable },
  };
  return model.kpis.map((k) => ({
    id: k.id,
    label: meta[k.id].label,
    value: k.value,
    href: k.href,
    helperText: meta[k.id].helper,
    unavailableReason: meta[k.id].reason,
  }));
}

function StatusBars({ model, copy }: { model: PmDashboardModel; copy: DashboardCopy }) {
  return (
    <ul className="space-y-3">
      {model.statusBars.map((bar) => (
        <li key={bar.status}>
          <Link
            href={bar.href}
            className="grid min-h-11 grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm"
          >
            <span className="truncate text-text-secondary">
              {dashboardStatusLabel(bar.status, copy)}
            </span>
            <span className="h-2 rounded-full bg-surface-muted" aria-hidden="true">
              <span
                className="block h-2 rounded-full bg-primary"
                style={{ width: `${bar.width}%` }}
              />
            </span>
            <span className="tabular-nums font-medium text-text">{bar.count}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function PmReady({
  model,
  updatedAt,
  stale,
  copy,
  locale,
  scopeText,
}: {
  model: PmDashboardModel;
  updatedAt: number | null;
  stale: boolean;
  copy: DashboardCopy;
  locale: AuthLocale;
  scopeText: string;
}) {
  if (model.isEmpty) {
    return (
      <EmptyState
        title={copy.empty}
        action={
          <Link href="/projects" className="text-sm font-medium text-link underline">
            {copy.projects}
          </Link>
        }
      />
    );
  }

  return (
    <DashboardLayout
      header={
        <div className="space-y-3">
          <PageHeader eyebrow={scopeText} title={copy.title} description={copy.description} />
          <DataFreshness
            label={copy.updated}
            locale={locale}
            updatedAt={updatedAt ?? model.asOf}
            badge={{ variant: "neutral", label: copy.storedRecords }}
            staleNotice={stale ? copy.staleNotice : undefined}
          />
        </div>
      }
      kpis={<KpiRow items={buildKpis(model, copy)} />}
      queue={
        <ActionQueue
          title={copy.attention}
          items={model.queue.map((item) => ({
            id: item.id,
            title: item.title,
            context: item.context,
            status: { variant: item.statusVariant, label: kindLabel(item.kind, copy) },
            dueText: item.dueDate ? formatColomboDate(item.dueDate, locale) : undefined,
            href: item.href,
          }))}
          emptyText={copy.attentionClear}
          incompleteText={model.partial ? copy.attentionUnavailable : undefined}
          note={model.queue.some((q) => q.kind === "conflict") ? copy.latestNote : undefined}
          viewAllHref="/projects/reviews"
          viewAllLabel={copy.viewAll}
        />
      }
      main={
        <MainPanel title={copy.statusChart}>
          <StatusBars model={model} copy={copy} />
        </MainPanel>
      }
      activity={
        <ActivityFeed
          title={copy.recent}
          emptyText={copy.empty}
          items={model.recent.map((p) => ({
            id: p.id,
            title: p.title,
            context: p.code,
            status: { variant: "neutral", label: dashboardStatusLabel(p.status, copy) },
            timeText: formatColomboDateTime(p.updatedAt, locale),
            href: p.href,
          }))}
        />
      }
    />
  );
}

/** Project manager dashboard. Pure view over a state so loading, error, empty, unavailable and stale are all previewable. */
export function PmDashboard({ state, copy, locale, scopeText }: PmDashboardProps) {
  if (state.status === "loading") {
    return (
      <div className="space-y-6" role="status" aria-busy="true" aria-label={copy.loading}>
        <ContentSkeleton variant="kpi" label={copy.loading} />
        <ContentSkeleton variant="list" label={copy.loading} />
      </div>
    );
  }
  if (state.status === "forbidden") {
    return <ErrorState title={copy.forbidden} />;
  }
  if (state.status === "error") {
    return <ErrorState title={copy.unavailable} onRetry={state.onRetry} />;
  }
  return (
    <PmReady
      model={state.model}
      updatedAt={state.updatedAt}
      stale={state.stale}
      copy={copy}
      locale={locale}
      scopeText={scopeText}
    />
  );
}
