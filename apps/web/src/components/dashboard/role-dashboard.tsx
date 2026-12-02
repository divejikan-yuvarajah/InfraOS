"use client";

import Link from "next/link";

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

import { formatColomboDate, formatColomboDateTime } from "./data-freshness";
import {
  AtlasContextBar,
  CommitmentHeroStrip,
  DecisionRail,
  DeliveryTrackList,
  EvidenceLensList,
  OperationalRegister,
  PanelShell,
  SignalStrip,
  SpatialPulseStrip,
  inferTrackTone,
  type SignalStripItem,
} from "./intelligence-primitives";

export type RoleDashboardVariant =
  | "super"
  | "gov"
  | "agency"
  | "contractor"
  | "inspector"
  | "default";

/** Infer composition variant from KPI ids when callers omit an explicit variant prop. */
function inferVariant(model: RoleDashboardModel): RoleDashboardVariant {
  const ids = new Set(model.kpis.map((k) => k.id));
  if (ids.has("registrations") || ids.has("health")) return "super";
  if (ids.has("paid") || ids.has("approvals")) return "gov";
  if (ids.has("ack") || ids.has("coord")) return "agency";
  if (ids.has("assigned") || ids.has("reported")) return "contractor";
  if (ids.has("today") || ids.has("revisions")) return "inspector";
  return "default";
}

function kpiTone(id: string): SignalStripItem["tone"] {
  if (id === "risk" || id === "overdue" || id === "ack" || id === "revisions") return "danger";
  if (id === "delayed" || id === "approvals" || id === "reported") return "warning";
  if (id === "health") return "success";
  if (id === "registrations" || id === "coord" || id === "today" || id === "due") return "info";
  return "default";
}

function toSignals(model: RoleDashboardModel): SignalStripItem[] {
  return model.kpis.map((k) => ({
    ...k,
    tone: kpiTone(k.id),
  }));
}

function toQueueItems(model: RoleDashboardModel, locale: AuthLocale) {
  return model.queue.map((q) => ({
    id: q.id,
    title: q.title,
    context: q.context,
    status: { variant: q.statusVariant, label: q.statusLabel },
    dueText: q.dueDate ? formatColomboDate(q.dueDate, locale) : undefined,
    href: q.href,
  }));
}

function toTrackRows(rows: readonly RoleRow[]) {
  return rows.map((row) => ({
    id: row.id,
    label: row.label,
    count: typeof row.value === "number" ? row.value : null,
    width: row.width,
    href: row.href,
    tone: inferTrackTone(row.id),
  }));
}

function toActivityRows(model: RoleDashboardModel, locale: AuthLocale) {
  return model.activity.map((a) => ({
    id: a.id,
    title: a.title,
    subtitle: a.context,
    status:
      a.statusLabel && a.statusVariant
        ? { variant: a.statusVariant, label: a.statusLabel }
        : undefined,
    metaText: a.time ? formatColomboDateTime(a.time, locale) : undefined,
    href: a.href,
  }));
}

function VerificationGapRows({
  rows,
  emptyText,
}: {
  rows: readonly RoleRow[];
  emptyText?: string;
}) {
  if (rows.length === 0) {
    return <p className="p-4 text-sm text-text-secondary">{emptyText ?? "—"}</p>;
  }
  return (
    <ul className="divide-y divide-border">
      {rows.map((row) => {
        const valueStr = row.value === null ? (row.unavailableText ?? "—") : String(row.value);
        const parts = valueStr.split("·").map((p) => p.trim()).filter(Boolean);
        const content = (
          <div className="flex min-h-12 flex-col gap-1.5 px-4 py-3 transition-colors hover:bg-surface-muted sm:flex-row sm:items-center sm:justify-between">
            <span className="truncate text-sm font-medium text-text">{row.label}</span>
            <span className="flex shrink-0 flex-wrap items-center gap-1.5 tabular-nums">
              {parts.length >= 2 ? (
                <>
                  <StatusBadge variant="neutral" label={parts[0]} size="sm" />
                  <StatusBadge variant="warning" label={parts[1]} size="sm" />
                </>
              ) : (
                <span className="text-xs font-medium text-text-secondary">{valueStr}</span>
              )}
            </span>
          </div>
        );
        return (
          <li key={row.id}>
            {row.href ? (
              <Link href={row.href} className="block focus-visible:outline-2">
                {content}
              </Link>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Super Admin — Governance Console                                        */
/* -------------------------------------------------------------------------- */
function SuperAdminReady({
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
  return (
    <div data-dashboard-role="super" data-dashboard-edition="governance-console" className="space-y-5">
      <AtlasContextBar
        eyebrow={model.eyebrow}
        title={copy.title}
        description={copy.description}
        locale={locale}
        freshnessLabel={copy.updated}
        updatedAt={updatedAt ?? model.asOf}
        badge={model.badge}
        staleNotice={stale ? copy.staleNotice : undefined}
        actions={[
          { label: copy.systemHealth, href: "/admin/system" },
          { label: copy.pendingRegistrations, href: "/admin/registrations", primary: true },
        ]}
      />

      <SignalStrip items={toSignals(model)} title={copy.platformStatus} />

      <OperationalRegister
        title={copy.attention}
        rows={model.queue.map((q) => ({
          id: q.id,
          title: q.title,
          subtitle: q.context,
          status: { variant: q.statusVariant, label: q.statusLabel },
          metaText: copy.viewAll,
          href: q.href,
        }))}
        emptyText={copy.attentionClear}
        unavailableText={model.queueUnavailable}
        viewAllHref={model.queueViewAllHref}
        viewAllLabel={copy.viewAll}
        columns={{ primary: copy.pendingRegistrations, status: "Type", meta: "Action" }}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <EvidenceLensList
            title={model.mainTitle}
            rows={model.mainRows}
            viewAllHref="/admin/system"
            viewAllLabel={copy.viewAll}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <OperationalRegister
            title={model.activityTitle}
            rows={toActivityRows(model, locale)}
            emptyText={copy.noActivity}
            viewAllHref="/admin/audit-logs"
            viewAllLabel={copy.viewAll}
            columns={{ primary: model.activityTitle, status: "Type", meta: copy.updated }}
          />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Gov Admin — National Portfolio Atlas                                    */
/* -------------------------------------------------------------------------- */
function GovAdminReady({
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
  return (
    <div data-dashboard-role="gov" data-dashboard-edition="national-portfolio-atlas" className="space-y-5">
      <AtlasContextBar
        eyebrow={model.eyebrow}
        title={copy.title}
        description={copy.description}
        locale={locale}
        freshnessLabel={copy.updated}
        updatedAt={updatedAt ?? model.asOf}
        badge={model.badge}
        staleNotice={stale ? copy.staleNotice : undefined}
        actions={[
          { label: "InfraMap", href: "/inframap" },
          { label: copy.reviews, href: "/projects/reviews", primary: true },
        ]}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <PanelShell
            title={model.mainTitle}
            actionHref="/projects"
            actionLabel={copy.viewAll}
            className="h-full"
          >
            {model.mainUnavailable ? (
              <p role="status" className="p-4 text-sm text-text-secondary">
                {model.mainUnavailable}
              </p>
            ) : (
              <DeliveryTrackList rows={toTrackRows(model.mainRows)} emptyText={copy.empty} />
            )}
            <SpatialPulseStrip
              links={[
                { label: "InfraMap Explorer", href: "/inframap", icon: "map" },
                { label: copy.criticalConflicts, href: "/roadsync/conflicts", icon: "conflicts" },
                { label: copy.paidAmount, href: "/finance", icon: "finance" },
              ]}
            />
          </PanelShell>
        </div>

        <div className="min-w-0 lg:col-span-4">
          <SignalStrip items={toSignals(model)} orientation="vertical" title={copy.storedRecords} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <DecisionRail
            title={copy.attention}
            items={toQueueItems(model, locale)}
            emptyText={copy.attentionClear}
            unavailableText={model.queueUnavailable}
            note={model.queueNote}
            viewAllHref={model.queueViewAllHref}
            viewAllLabel={copy.viewAll}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <OperationalRegister
            title={model.activityTitle}
            rows={toActivityRows(model, locale)}
            emptyText={copy.noActivity}
            viewAllHref="/projects"
            viewAllLabel={copy.viewAll}
            columns={{ primary: model.activityTitle, status: "Status", meta: copy.updated }}
          />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Agency Officer — Coordination Desk                                      */
/* -------------------------------------------------------------------------- */
function AgencyOfficerReady({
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
  return (
    <div data-dashboard-role="agency" data-dashboard-edition="coordination-desk" className="space-y-5">
      <AtlasContextBar
        eyebrow={model.eyebrow}
        title={copy.title}
        description={copy.description}
        locale={locale}
        freshnessLabel={copy.updated}
        updatedAt={updatedAt ?? model.asOf}
        badge={model.badge}
        staleNotice={stale ? copy.staleNotice : undefined}
        actions={[
          { label: copy.conflictsAwaitingAck, href: "/roadsync/conflicts" },
          { label: copy.workRequestsLabel, href: "/roadsync/work-requests", primary: true },
        ]}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <DecisionRail
            title={copy.attention}
            items={toQueueItems(model, locale)}
            emptyText={copy.attentionClear}
            unavailableText={model.queueUnavailable}
            note={model.queueNote}
            viewAllHref={model.queueViewAllHref}
            viewAllLabel={copy.viewAll}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <PanelShell
            title={model.mainTitle}
            actionHref="/roadsync/work-requests"
            actionLabel={copy.viewAll}
            className="h-full"
          >
            {model.mainUnavailable ? (
              <p role="status" className="p-4 text-sm text-text-secondary">
                {model.mainUnavailable}
              </p>
            ) : (
              <DeliveryTrackList rows={toTrackRows(model.mainRows)} emptyText={copy.empty} />
            )}
          </PanelShell>
        </div>
      </div>

      <SignalStrip items={toSignals(model)} title={copy.workPipeline} />

      <OperationalRegister
        title={model.activityTitle}
        rows={toActivityRows(model, locale)}
        emptyText={copy.noActivity}
        viewAllHref="/roadsync/work-requests"
        viewAllLabel={copy.viewAll}
        columns={{ primary: model.activityTitle, status: "Status", meta: copy.updated }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Contractor — Execution Board                                            */
/* -------------------------------------------------------------------------- */
function ContractorReady({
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
  const firstQueue = model.queue[0];
  const assignedKpi = model.kpis.find((k) => k.id === "assigned");
  const reportedKpi = model.kpis.find((k) => k.id === "reported");

  return (
    <div data-dashboard-role="contractor" data-dashboard-edition="execution-board" className="space-y-5">
      <AtlasContextBar
        eyebrow={model.eyebrow}
        title={copy.title}
        description={copy.description}
        locale={locale}
        freshnessLabel={copy.updated}
        updatedAt={updatedAt ?? model.asOf}
        badge={model.badge}
        staleNotice={stale ? copy.staleNotice : undefined}
        actions={[{ label: copy.assignedProjects, href: "/projects", primary: true }]}
      />

      <CommitmentHeroStrip
        eyebrow={copy.attention}
        headline={firstQueue ? firstQueue.title : copy.attentionClear}
        meta={[
          firstQueue?.context,
          firstQueue?.dueDate ? formatColomboDate(firstQueue.dueDate, locale) : null,
          assignedKpi?.value !== null && assignedKpi?.value !== undefined
            ? `${copy.assignedProjects}: ${assignedKpi.value}`
            : null,
          reportedKpi?.value !== null && reportedKpi?.value !== undefined
            ? `${copy.reportedOpen}: ${reportedKpi.value}`
            : null,
        ]
          .filter(Boolean)
          .join(" · ")}
        badge={
          firstQueue
            ? { variant: firstQueue.statusVariant, label: firstQueue.statusLabel }
            : { variant: "success", label: copy.attentionClear }
        }
        href={firstQueue ? firstQueue.href : "/projects"}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <DecisionRail
            title={copy.attention}
            items={toQueueItems(model, locale)}
            emptyText={copy.attentionClear}
            unavailableText={model.queueUnavailable}
            note={model.queueNote}
            viewAllHref={model.queueViewAllHref}
            viewAllLabel={copy.viewAll}
          />
        </div>
        <div className="min-w-0 space-y-5 lg:col-span-5">
          <SignalStrip items={toSignals(model)} orientation="vertical" title={copy.assignedProjects} />
          <PanelShell title={model.mainTitle} actionHref="/projects" actionLabel={copy.viewAll}>
            <DeliveryTrackList rows={toTrackRows(model.mainRows)} emptyText={copy.empty} />
          </PanelShell>
        </div>
      </div>

      <OperationalRegister
        title={model.activityTitle}
        rows={toActivityRows(model, locale)}
        emptyText={copy.noActivity}
        viewAllHref="/projects"
        viewAllLabel={copy.viewAll}
        columns={{ primary: model.activityTitle, status: "Status", meta: copy.updated }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Inspector — Field Brief                                                 */
/* -------------------------------------------------------------------------- */
function InspectorReady({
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
  return (
    <div data-dashboard-role="inspector" data-dashboard-edition="field-brief" className="space-y-5">
      <AtlasContextBar
        eyebrow={model.eyebrow}
        title={copy.title}
        description={copy.description}
        locale={locale}
        freshnessLabel={copy.updated}
        updatedAt={updatedAt ?? model.asOf}
        badge={model.badge}
        staleNotice={stale ? copy.staleNotice : undefined}
        actions={[{ label: copy.insDueToday, href: "/inspections/my", primary: true }]}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <DecisionRail
            title={copy.attention}
            items={toQueueItems(model, locale)}
            emptyText={copy.attentionClear}
            unavailableText={model.queueUnavailable}
            note={model.queueNote}
            viewAllHref={model.queueViewAllHref}
            viewAllLabel={copy.viewAll}
            touchFriendly
          />
        </div>
        <div className="min-w-0 space-y-5 lg:col-span-5">
          <PanelShell
            title={model.mainTitle}
            count={model.mainUnavailable ? undefined : model.mainRows.length}
            actionHref="/inspections"
            actionLabel={copy.viewAll}
          >
            {model.mainUnavailable ? (
              <p role="status" className="p-4 text-sm text-text-secondary">
                {model.mainUnavailable}
              </p>
            ) : (
              <VerificationGapRows rows={model.mainRows} emptyText={copy.attentionClear} />
            )}
          </PanelShell>

          <OperationalRegister
            title={model.activityTitle}
            rows={toActivityRows(model, locale)}
            emptyText={copy.noActivity}
            viewAllHref="/inspections/my"
            viewAllLabel={copy.viewAll}
            columns={{ primary: model.activityTitle, status: "Status", meta: copy.updated }}
          />
        </div>
      </div>

      <SignalStrip items={toSignals(model)} title={copy.insDueToday} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Shared RoleDashboard Entry                                                 */
/* -------------------------------------------------------------------------- */

function Ready({
  model,
  updatedAt,
  stale,
  copy,
  locale,
  variant,
}: {
  model: RoleDashboardModel;
  updatedAt: number | null;
  stale: boolean;
  copy: DashboardCopy;
  locale: AuthLocale;
  variant?: RoleDashboardVariant;
}) {
  if (model.isEmpty) {
    return <EmptyState title={copy.empty} />;
  }

  const resolved = variant && variant !== "default" ? variant : inferVariant(model);
  switch (resolved) {
    case "super":
      return (
        <SuperAdminReady
          model={model}
          updatedAt={updatedAt}
          stale={stale}
          copy={copy}
          locale={locale}
        />
      );
    case "gov":
      return (
        <GovAdminReady
          model={model}
          updatedAt={updatedAt}
          stale={stale}
          copy={copy}
          locale={locale}
        />
      );
    case "agency":
      return (
        <AgencyOfficerReady
          model={model}
          updatedAt={updatedAt}
          stale={stale}
          copy={copy}
          locale={locale}
        />
      );
    case "contractor":
      return (
        <ContractorReady
          model={model}
          updatedAt={updatedAt}
          stale={stale}
          copy={copy}
          locale={locale}
        />
      );
    case "inspector":
    default:
      return (
        <InspectorReady
          model={model}
          updatedAt={updatedAt}
          stale={stale}
          copy={copy}
          locale={locale}
        />
      );
  }
}

/** Shared view for the role dashboards. Pure over state so every role & state is testable and previewable. */
export function RoleDashboard({
  state,
  copy,
  locale,
  variant,
}: {
  state: RoleDashboardState;
  copy: DashboardCopy;
  locale: AuthLocale;
  variant?: RoleDashboardVariant;
}) {
  if (state.status === "loading") {
    return (
      <div className="space-y-5" role="status" aria-busy="true" aria-label={copy.loading}>
        <ContentSkeleton variant="kpi" label={copy.loading} />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ContentSkeleton variant="list" label={copy.loading} />
          </div>
          <div className="lg:col-span-5">
            <ContentSkeleton variant="list" label={copy.loading} />
          </div>
        </div>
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
      variant={variant}
    />
  );
}
