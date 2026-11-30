"use client";

import Link from "next/link";

import { PageHeader } from "@/components/common/page-header";
import { ContentSkeleton } from "@/components/feedback/content-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { StatusBadge } from "@/components/common/status-badge";
import type { AuthLocale } from "@/lib/auth/types";
import type { DashboardCopy } from "@/lib/projects/dashboard-messages";
import type {
  RoleDashboardModel,
  RoleDashboardState,
  RoleRow,
} from "@/lib/projects/dashboard/role-model";

import { ActionQueue } from "./action-queue";
import { ActivityFeed } from "./activity-feed";
import { DashboardLayout } from "./dashboard-layout";
import { DataFreshness, formatColomboDate, formatColomboDateTime } from "./data-freshness";
import { KpiRow } from "./kpi-row";
import { MainPanel } from "./main-panel";

function Rows({ rows }: { rows: readonly RoleRow[] }) {
  return (
    <ul className="space-y-3">
      {rows.map((row) => {
        const body =
          row.value === null ? (
            <span className="text-sm text-text-muted">{row.unavailableText ?? "—"}</span>
          ) : (
            <span className="tabular-nums text-sm font-medium text-text">{row.value}</span>
          );
        const content =
          row.width !== undefined ? (
            <span className="grid min-h-11 grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm">
              <span className="truncate text-text-secondary">{row.label}</span>
              <span className="h-2 rounded-full bg-surface-muted" aria-hidden="true">
                <span className="block h-2 rounded-full bg-primary" style={{ width: `${row.width}%` }} />
              </span>
              {body}
            </span>
          ) : (
            <span className="flex min-h-11 flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-text-secondary">{row.label}</span>
              <span className="flex items-center gap-2">
                {row.badge ? (
                  <StatusBadge variant={row.badge.variant} label={row.badge.label} size="sm" />
                ) : null}
                {body}
              </span>
            </span>
          );
        return (
          <li key={row.id}>
            {row.href ? <Link href={row.href}>{content}</Link> : content}
          </li>
        );
      })}
    </ul>
  );
}

function Ready({
  model,
  updatedAt,
  stale,
  copy,
  locale,
}: {
  model: RoleDashboardModel;
  updatedAt: number | null;
  stale: boolean;
  copy: DashboardCopy;
  locale: AuthLocale;
}) {
  if (model.isEmpty) {
    return <EmptyState title={copy.empty} />;
  }
  return (
    <DashboardLayout
      header={
        <div className="space-y-3">
          <PageHeader eyebrow={model.eyebrow} title={copy.title} description={copy.description} />
          <DataFreshness
            label={copy.updated}
            locale={locale}
            updatedAt={updatedAt ?? model.asOf}
            badge={model.badge}
            staleNotice={stale ? copy.staleNotice : undefined}
          />
        </div>
      }
      kpis={<KpiRow items={model.kpis} />}
      queue={
        <ActionQueue
          title={copy.attention}
          items={model.queue.map((q) => ({
            id: q.id,
            title: q.title,
            context: q.context,
            status: { variant: q.statusVariant, label: q.statusLabel },
            dueText: q.dueDate ? formatColomboDate(q.dueDate, locale) : undefined,
            href: q.href,
          }))}
          emptyText={copy.attentionClear}
          unavailableText={model.queueUnavailable}
          note={model.queueNote}
          viewAllHref={model.queueViewAllHref}
          viewAllLabel={copy.viewAll}
        />
      }
      main={
        <MainPanel title={model.mainTitle} unavailableText={model.mainUnavailable}>
          <Rows rows={model.mainRows} />
        </MainPanel>
      }
      activity={
        <ActivityFeed
          title={model.activityTitle}
          emptyText={copy.noActivity}
          items={model.activity.map((a) => ({
            id: a.id,
            title: a.title,
            context: a.context,
            status:
              a.statusLabel && a.statusVariant
                ? { variant: a.statusVariant, label: a.statusLabel }
                : undefined,
            timeText: a.time ? formatColomboDateTime(a.time, locale) : undefined,
            href: a.href,
          }))}
        />
      }
    />
  );
}

/** Shared view for the role dashboards. Pure over a state, so every state is previewable. */
export function RoleDashboard({
  state,
  copy,
  locale,
}: {
  state: RoleDashboardState;
  copy: DashboardCopy;
  locale: AuthLocale;
}) {
  if (state.status === "loading") {
    return (
      <div className="space-y-6" role="status" aria-busy="true" aria-label={copy.loading}>
        <ContentSkeleton variant="kpi" label={copy.loading} />
        <ContentSkeleton variant="list" label={copy.loading} />
      </div>
    );
  }
  if (state.status === "forbidden") return <ErrorState title={copy.forbidden} />;
  if (state.status === "error") {
    return <ErrorState title={copy.unavailable} onRetry={state.onRetry} />;
  }
  return (
    <Ready
      model={state.model}
      updatedAt={state.updatedAt}
      stale={state.stale}
      copy={copy}
      locale={locale}
    />
  );
}
