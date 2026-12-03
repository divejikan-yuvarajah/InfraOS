"use client";

import Link from "next/link";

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

import { formatColomboDate, formatColomboDateTime } from "../data-freshness";
import {
  AtlasContextBar,
  DecisionRail,
  DeliveryTrackList,
  OperationalRegister,
  PanelShell,
  SignalStrip,
  inferTrackTone,
  type SignalStripItem,
} from "../intelligence-primitives";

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

function statusBadgeVariant(
  status: string,
): "danger" | "warning" | "success" | "info" | "neutral" {
  const upper = status.toUpperCase();
  if (upper.includes("DELAY") || upper.includes("CANCEL")) return "danger";
  if (upper.includes("PENDING") || upper.includes("REVIEW") || upper.includes("HOLD")) return "warning";
  if (upper.includes("COMPLET") || upper.includes("APPROV")) return "success";
  if (upper.includes("PROGRESS") || upper.includes("ACTIVE")) return "info";
  return "neutral";
}

function buildSignals(model: PmDashboardModel, copy: DashboardCopy): SignalStripItem[] {
  const meta: Record<
    string,
    { label: string; reason: string; helper?: string; tone?: SignalStripItem["tone"] }
  > = {
    milestonesDue: { label: copy.due, reason: copy.milestonesUnavailable, tone: "info" },
    overdue: {
      label: copy.overdue,
      reason: copy.milestonesUnavailable,
      helper: copy.plannedMeaning,
      tone: "danger",
    },
    reviews: { label: copy.reviews, reason: copy.reviewsUnavailable, tone: "warning" },
    risk: { label: copy.criticalConflicts, reason: copy.conflictsUnavailable, tone: "danger" },
  };
  return model.kpis.map((k) => ({
    id: k.id,
    label: meta[k.id].label,
    value: k.value,
    href: k.href,
    helperText: meta[k.id].helper,
    unavailableReason: meta[k.id].reason,
    tone: meta[k.id].tone,
  }));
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
        description="No projects are currently assigned to your agency or manager scope. Create a draft project or verify your agency assignment."
        action={
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/projects/new"
              className="inline-flex min-h-[38px] items-center rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Create Draft Project
            </Link>
            <Link href="/projects" className="text-sm font-medium text-link underline">
              {copy.projects}
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <div data-dashboard-role="pm" data-dashboard-edition="delivery-tracks" className="space-y-5">
      <AtlasContextBar
        eyebrow={scopeText}
        title="Project Delivery Command"
        description={copy.description}
        locale={locale}
        freshnessLabel={copy.updated}
        updatedAt={updatedAt ?? model.asOf}
        badge={{ variant: "neutral", label: copy.storedRecords }}
        staleNotice={stale ? copy.staleNotice : undefined}
        actions={[
          { label: copy.projects, href: "/projects" },
          { label: copy.reviews, href: "/projects/reviews", primary: true },
        ]}
      />

      <SignalStrip items={buildSignals(model, copy)} title={copy.title} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <PanelShell
            title={copy.statusChart}
            count={model.total}
            actionHref="/projects"
            actionLabel={copy.viewAll}
            className="h-full"
          >
            <DeliveryTrackList
              rows={model.statusBars.map((bar) => ({
                id: bar.status,
                label: dashboardStatusLabel(bar.status, copy),
                count: bar.count,
                width: bar.width,
                href: bar.href,
                tone: inferTrackTone(bar.status),
              }))}
              emptyText={copy.empty}
            />
          </PanelShell>
        </div>

        <div className="min-w-0 lg:col-span-4">
          <DecisionRail
            title={copy.attention}
            totalCount={model.queueTotal}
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
        </div>
      </div>

      <OperationalRegister
        title={copy.recent}
        rows={model.recent.map((p) => ({
          id: p.id,
          code: p.code,
          title: p.title,
          status: {
            variant: statusBadgeVariant(p.status),
            label: dashboardStatusLabel(p.status, copy),
          },
          metaText: formatColomboDateTime(p.updatedAt, locale),
          href: p.href,
        }))}
        emptyText={copy.empty}
        viewAllHref="/projects"
        viewAllLabel={copy.viewAll}
        columns={{ code: "Code", primary: copy.projects, status: "Status", meta: copy.updated }}
      />
    </div>
  );
}

/** Project manager dashboard (Delivery Tracks). Pure over state so all states are testable & previewable. */
export function PmDashboard({ state, copy, locale, scopeText }: PmDashboardProps) {
  if (state.status === "loading") {
    return (
      <div className="space-y-5" role="status" aria-busy="true" aria-label={copy.loading}>
        <ContentSkeleton variant="kpi" label={copy.loading} />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <ContentSkeleton variant="list" label={copy.loading} />
          </div>
          <div className="lg:col-span-4">
            <ContentSkeleton variant="list" label={copy.loading} />
          </div>
        </div>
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
