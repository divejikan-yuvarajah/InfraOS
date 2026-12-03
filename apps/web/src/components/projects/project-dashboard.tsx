"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarIcon, DownloadIcon, PlusCircleIcon, SearchIcon } from "lucide-react";
import type { ProjectStatus } from "@infraos/shared-types";

import { KpiCard } from "@/components/common/kpi-card";
import { ChartCard } from "@/components/charts/chart-card";
import { BarChart } from "@/components/charts/lazy";
import { PageHeader } from "@/components/common/page-header";
import { Section } from "@/components/common/section";
import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { PerspectiveSwitcher } from "@/components/dashboard/perspective-switcher";
import { AgencyDashboard } from "@/components/dashboard/agency/agency-dashboard";
import { ContractorDashboard } from "@/components/dashboard/contractor/contractor-dashboard";
import { GovDashboard } from "@/components/dashboard/gov/gov-dashboard";
import { InspectorDashboard } from "@/components/dashboard/inspector/inspector-dashboard";
import { PmDashboardContainer } from "@/components/dashboard/pm/pm-dashboard-container";
import { SuperDashboard } from "@/components/dashboard/super/super-dashboard";
import { getAuthEpoch, getMemoryAccessToken, getMemorySession, subscribeAuth } from "@/lib/auth/state";
import type { AuthLocale } from "@/lib/auth/types";
import { fetchProjects } from "@/lib/projects/api";
import { fetchProjectDashboard } from "@/lib/projects/dashboard-api";
import {
  resolveEffectiveView,
  type CommandViewMode,
} from "@/lib/projects/dashboard-perspectives";
import { projectStatusVisual } from "@/lib/design/semantic-colors";
import { formatLkrMinor } from "@/lib/projects/format-lkr";
import { getDashboardCopy, type DashboardCopy } from "@/lib/projects/dashboard-messages";
import {
  attentionItems,
  dashboardIsEmpty,
  dashboardStatusLabel,
  portfolioLine,
  type DashboardPayload,
} from "@/lib/projects/dashboard-view";
import { classifyEditError } from "@/lib/projects/edit-outcome";
import { fetchRecords, fetchRecordSummary } from "@/lib/roadsync/conflict-records-api";
import { fetchHubSummary } from "@/lib/roadsync/coordination-api";

type TableFilter = "ALL" | "ATTENTION" | "PENDING" | "ACTIVE";
export type { CommandViewMode };

export function ProjectDashboard({
  locale,
  initialViewMode = "ROLE_DEFAULT",
}: {
  locale: AuthLocale;
  initialViewMode?: CommandViewMode;
}) {
  const copy = getDashboardCopy(locale);
  const epoch = useSyncExternalStore(subscribeAuth, getAuthEpoch, () => 0);
  const hasToken = useSyncExternalStore(
    subscribeAuth,
    () => Boolean(getMemoryAccessToken()),
    () => false,
  );
  const sessionUser = useSyncExternalStore(
    subscribeAuth,
    () => getMemorySession()?.user ?? null,
    () => null,
  );

  const [tableFilter, setTableFilter] = useState<TableFilter>("ALL");
  const [page, setPage] = useState(1);
  const [quarterWindow, setQuarterWindow] = useState<"ALL" | "ACTIVE_ONLY">("ALL");
  const [viewMode, setViewMode] = useState<CommandViewMode>(initialViewMode);

  const previewRole = resolveEffectiveView(viewMode, sessionUser?.roleKey ?? "");
  const isOverviewMode = previewRole === "CIVIC_COMMAND";

  const query = useQuery({
    queryKey: ["projects", "dashboard", epoch],
    queryFn: fetchProjectDashboard,
    enabled: hasToken && isOverviewMode,
    retry: false,
  });

  const projectsListQuery = useQuery({
    queryKey: ["projects", "dashboard-table", epoch, page],
    queryFn: () => fetchProjects({ page, limit: 6 }),
    enabled: hasToken && isOverviewMode,
    staleTime: 30_000,
    retry: false,
  });

  const conflictSummaryQuery = useQuery({
    queryKey: ["roadsync", "conflicts-summary", epoch],
    queryFn: fetchRecordSummary,
    enabled: hasToken && isOverviewMode,
    staleTime: 30_000,
    retry: false,
  });

  const conflictRecordsQuery = useQuery({
    queryKey: ["roadsync", "conflicts-top", epoch],
    queryFn: () => fetchRecords("page=1&limit=3"),
    enabled: hasToken && isOverviewMode,
    staleTime: 30_000,
    retry: false,
  });

  const coordSummaryQuery = useQuery({
    queryKey: ["roadsync", "coordination-summary", epoch],
    queryFn: fetchHubSummary,
    enabled: hasToken && isOverviewMode,
    staleTime: 30_000,
    retry: false,
  });

  const userRole = sessionUser?.roleKey ?? "CONTRACTOR";
  const effectiveView = resolveEffectiveView(viewMode, userRole);

  if (!hasToken) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
        <LoadingState variant="section" label={copy.loading} />
      </div>
    );
  }

  if (!isOverviewMode) {
    return (
      <div>
        <PerspectiveSwitcher
          userRole={userRole}
          effectiveView={effectiveView}
          onSelectView={setViewMode}
        />

        {effectiveView === "SUPER_ADMIN" ? (
          <SuperDashboard locale={locale} />
        ) : effectiveView === "GOV_ADMIN" ? (
          <GovDashboard locale={locale} />
        ) : effectiveView === "AGENCY_OFFICER" ? (
          <AgencyDashboard locale={locale} />
        ) : effectiveView === "PROJECT_MANAGER" ? (
          <PmDashboardContainer locale={locale} />
        ) : effectiveView === "CONTRACTOR" ? (
          <ContractorDashboard locale={locale} />
        ) : (
          <InspectorDashboard locale={locale} />
        )}
      </div>
    );
  }

  if (query.isPending) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
        <LoadingState variant="section" label={copy.loading} />
      </div>
    );
  }

  if (query.isError) {
    const failure = classifyEditError(query.error);
    const isForbidden = failure === "denied";
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
        <ErrorState
          title={isForbidden ? copy.forbidden : copy.unavailable}
          onRetry={isForbidden ? undefined : () => void query.refetch()}
        />
      </div>
    );
  }

  const data = query.data;
  const scopeText =
    data.scope === "agency"
      ? `${copy.scopeAgency}${sessionUser?.agencyId ? ` · ${sessionUser.agencyId}` : ""}`
      : data.scope === "assigned"
        ? copy.scopeAssigned
        : copy.scopePlatform;

  if (dashboardIsEmpty(data)) {
    return (
      <div>
        <PerspectiveSwitcher
          userRole={userRole}
          effectiveView={effectiveView}
          onSelectView={setViewMode}
        />
        <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
          <EmptyState
            title={copy.empty}
            action={
              <Link href="/projects" className="type-label rounded-md bg-primary px-4 py-2 text-primary-foreground">
                {copy.projects}
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PerspectiveSwitcher
        userRole={userRole}
        effectiveView={effectiveView}
        onSelectView={setViewMode}
      />

      <DashboardView
        data={data}
        copy={copy}
        locale={locale}
        scopeText={scopeText}
        sessionUser={sessionUser}
        projectsList={projectsListQuery.data}
        conflictSummary={conflictSummaryQuery.data}
        conflictRecords={conflictRecordsQuery.data?.items ?? []}
        coordSummary={coordSummaryQuery.data}
        tableFilter={tableFilter}
        onTableFilterChange={setTableFilter}
        page={page}
        onPageChange={setPage}
        quarterWindow={quarterWindow}
        onToggleWindow={() =>
          setQuarterWindow((w) => (w === "ALL" ? "ACTIVE_ONLY" : "ALL"))
        }
      />
    </div>
  );
}

function DashboardView({
  data,
  copy,
  locale,
  scopeText,
  projectsList,
  conflictSummary,
  conflictRecords,
  coordSummary,
  tableFilter,
  onTableFilterChange,
  page,
  onPageChange,
  quarterWindow,
  onToggleWindow,
}: {
  data: DashboardPayload;
  copy: DashboardCopy;
  locale: AuthLocale;
  scopeText: string;
  sessionUser: ReturnType<typeof getMemorySession> extends infer S
    ? S extends { user: infer U }
      ? U | null
      : null
    : null;
  projectsList: Awaited<ReturnType<typeof fetchProjects>> | undefined;
  conflictSummary: Awaited<ReturnType<typeof fetchRecordSummary>> | undefined;
  conflictRecords: Awaited<ReturnType<typeof fetchRecords>>["items"];
  coordSummary: Awaited<ReturnType<typeof fetchHubSummary>> | undefined;
  tableFilter: TableFilter;
  onTableFilterChange: (f: TableFilter) => void;
  page: number;
  onPageChange: (p: number) => void;
  quarterWindow: "ALL" | "ACTIVE_ONLY";
  onToggleWindow: () => void;
}) {
  const [tableSearch, setTableSearch] = useState("");

  const line = portfolioLine(data);
  const fin = data.finance;
  const phys = data.physical;
  const attentionList = attentionItems(data);

  // Real values only: undefined renders as an honest unavailable state.
  const conflictsNeedingAck = conflictSummary?.needsMyAck;
  const criticalConflicts = conflictSummary?.criticalHigh;
  const reviewsPending = data.reviews?.pending;

  const projectRows = useMemo(() => {
    const items = projectsList?.projects ?? [];
    const combined =
      items.length > 0
        ? items.map((p) => ({
            id: p.id,
            code: p.projectCode,
            title: p.title,
            agency: p.agencyCode ?? p.agencyId,
            projectType: p.projectType.replace(/_/g, " "),
            status: p.status,
          }))
        : data.recentProjects.map((r) => ({
            id: r.id,
            code: r.projectCode,
            title: r.title,
            agency: scopeText,
            projectType: "—",
            status: r.status,
          }));

    return combined.filter((row) => {
      if (quarterWindow === "ACTIVE_ONLY" && row.status === "COMPLETED") {
        return false;
      }
      if (tableFilter === "ATTENTION") {
        if (
          row.status !== "ON_HOLD" &&
          row.status !== "DELAYED" &&
          row.status !== "REJECTED"
        ) {
          return false;
        }
      } else if (tableFilter === "PENDING") {
        if (
          row.status !== "UNDER_REVIEW" &&
          row.status !== "SUBMITTED" &&
          row.status !== "DRAFT"
        ) {
          return false;
        }
      } else if (tableFilter === "ACTIVE") {
        if (row.status !== "ACTIVE" && row.status !== "APPROVED") {
          return false;
        }
      }
      if (tableSearch.trim()) {
        const q = tableSearch.toLowerCase();
        return (
          row.code.toLowerCase().includes(q) ||
          row.title.toLowerCase().includes(q) ||
          row.agency.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [projectsList, data.recentProjects, scopeText, tableFilter, quarterWindow, tableSearch]);

  const handleExportTelemetry = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      asOf: data.asOf,
      scope: data.scope,
      counts: data.counts,
      physical: data.physical,
      finance: data.finance,
      milestones: data.milestones,
      reviews: data.reviews,
      conflicts: conflictSummary ?? null,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `infraos-telemetry-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buttonClass =
    "type-label inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted";

  const filterPills = [
    { id: "ALL", label: "All Projects" },
    {
      id: "ATTENTION",
      label: `Delayed / Hold (${data.counts.delayed + data.counts.onHold})`,
    },
    { id: "PENDING", label: "Pending Approval" },
    { id: "ACTIVE", label: "Active" },
  ] as const;

  const statusChartRows = [
    { status: "Draft", count: data.counts.byStatus.DRAFT ?? 0 },
    { status: "Approved", count: data.counts.byStatus.APPROVED ?? 0 },
    { status: "Active", count: data.counts.active },
    { status: "On hold", count: data.counts.onHold },
    { status: "Delayed", count: data.counts.delayed },
    { status: "Completed", count: data.counts.byStatus.COMPLETED ?? 0 },
  ];

  const agencyCounts = Array.from(
    projectRows.reduce((map, row) => {
      const key = row.agency || "Unassigned";
      map.set(key, (map.get(key) ?? 0) + 1);
      return map;
    }, new Map<string, number>()),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="mx-auto w-full max-w-[1600px] min-w-0 space-y-6 pb-12">
      <PageHeader
        eyebrow={scopeText}
        title={copy.title}
        description={copy.description}
        actions={
          <>
            <button type="button" onClick={onToggleWindow} aria-pressed={quarterWindow === "ACTIVE_ONLY"} className={buttonClass}>
              <CalendarIcon className="size-4" aria-hidden="true" />
              <span>{quarterWindow === "ALL" ? "All Active Windows" : "Execution Window Only"}</span>
            </button>
            <button type="button" onClick={handleExportTelemetry} className={buttonClass}>
              <DownloadIcon className="size-4" aria-hidden="true" />
              <span>Export Telemetry</span>
            </button>
            <Link
              href="/roadsync/work-requests/new"
              className="type-label inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-primary-foreground hover:bg-primary/90"
            >
              <PlusCircleIcon className="size-4" aria-hidden="true" />
              <span>Initiate Work Request</span>
            </Link>
          </>
        }
      />

      {/* Primary 4-column Executive Signal Strip (zero horizontal overflow) */}
      <section
        aria-label="Executive metrics"
        data-slot="overview-signal-strip"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <KpiCard
          label={copy.total}
          value={data.counts.total}
          helperText={`${data.counts.active} active · ${data.counts.delayed} delayed · ${data.counts.onHold} on hold`}
        />
        <KpiCard
          label={copy.reviews}
          value={reviewsPending}
          unavailable={reviewsPending === undefined}
          unavailableReason="Review counts unavailable"
          helperText="Submitted & awaiting approval"
        />
        <KpiCard
          label="Conflicts to acknowledge"
          value={conflictsNeedingAck}
          unavailable={conflictsNeedingAck === undefined}
          unavailableReason="RoadSync summary unavailable"
          helperText={criticalConflicts !== undefined ? `${criticalConflicts} critical / high` : undefined}
        />
        <KpiCard
          label={`${copy.finance} (${copy.provisional})`}
          value={fin ? formatLkrMinor(fin.storedPaidAmountMinor, locale) : undefined}
          unavailable={!fin}
          unavailableReason={copy.financeMeaning}
          helperText={fin ? `${fin.storedPaidCount} paid rows · ${phys.completedByStatus} completed` : undefined}
        />
      </section>

      {/* Portfolio Analytics & Operational Pulse (100% real DB records) */}
      <section
        aria-label="Portfolio analytics"
        data-slot="overview-analytics-row"
        className="grid grid-cols-1 gap-5 xl:grid-cols-12"
      >
        <div className="min-w-0 xl:col-span-7">
          <ChartCard
            title="Portfolio Status Distribution"
            description="Live project counts across lifecycle stages in your authorized scope"
          >
            <BarChart
              data={statusChartRows}
              xKey="status"
              xLabel="Lifecycle stage"
              series={[{ key: "count", label: "Projects", color: "var(--chart-1)" }]}
              orientation="rows"
              ariaLabel="Project counts by lifecycle stage"
              height={230}
              showLegend={false}
            />
          </ChartCard>
        </div>

        <div className="min-w-0 rounded-lg border border-border bg-surface p-5 flex flex-col justify-between gap-4 xl:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
              <div>
                <h2 className="text-sm font-semibold text-text">Operational &amp; Delivery Pulse</h2>
                <p className="text-xs text-text-secondary">Live counts from stored portfolio records</p>
              </div>
              <Link href="/reports" className="text-xs font-semibold text-link hover:underline">
                Full reports →
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <Link
                href="/projects/reviews"
                className="rounded-md border border-border bg-surface-muted/50 p-3 hover:border-primary/50 transition-colors"
              >
                <span className="text-text-secondary block">Pending Reviews</span>
                <span className="mt-1 block text-lg font-bold tabular-nums text-text">
                  {reviewsPending ?? "—"}
                </span>
              </Link>
              <Link
                href="/roadsync/conflicts"
                className="rounded-md border border-border bg-surface-muted/50 p-3 hover:border-primary/50 transition-colors"
              >
                <span className="text-text-secondary block">RoadSync Conflicts</span>
                <span className="mt-1 block text-lg font-bold tabular-nums text-text">
                  {conflictsNeedingAck ?? "—"}
                </span>
              </Link>
              <Link
                href="/projects?status=DELAYED"
                className="rounded-md border border-border bg-surface-muted/50 p-3 hover:border-primary/50 transition-colors"
              >
                <span className="text-text-secondary block">Delayed / On Hold</span>
                <span className="mt-1 block text-lg font-bold tabular-nums text-text">
                  {data.counts.delayed + data.counts.onHold}
                </span>
              </Link>
              <Link
                href="/projects?status=COMPLETED"
                className="rounded-md border border-border bg-surface-muted/50 p-3 hover:border-primary/50 transition-colors"
              >
                <span className="text-text-secondary block">{copy.completedByStatus}</span>
                <span className="mt-1 block text-lg font-bold tabular-nums text-text">
                  {phys.completedByStatus}
                </span>
              </Link>
            </div>
          </div>

          {agencyCounts.length > 0 ? (
            <div className="border-t border-border pt-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
                <span>Active Agencies (Visible Page)</span>
                <Link href="/inframap" className="text-link hover:underline">
                  Open InfraMap →
                </Link>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {agencyCounts.map(([agencyName, count]) => (
                  <span
                    key={agencyName}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-xs text-text"
                  >
                    <span className="truncate max-w-[160px]">{agencyName}</span>
                    <span className="font-mono font-bold text-primary">{count}</span>
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <Section
        title="Projects"
        description={`${projectsList?.total ?? data.counts.total} total`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <span className="sr-only">Filter projects by code, title, or agency</span>
              <SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-text-muted" aria-hidden="true" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Filter projects…"
                className="h-9 rounded-md border border-border bg-surface pl-8 pr-3 text-sm text-text placeholder:text-text-muted"
              />
            </label>
            <div className="flex items-center gap-1 rounded-md border border-border bg-surface-muted p-1">
              {filterPills.map((pill) => {
                const active = tableFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onTableFilterChange(pill.id)}
                    className={`type-label rounded px-2.5 py-1 ${
                      active ? "bg-surface text-text" : "text-text-secondary hover:text-text"
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>
        }
      >
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-muted text-text-secondary">
                  <th className="px-4 py-3 font-semibold">Project</th>
                  <th className="px-3 py-3 font-semibold">Lead Agency</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {projectRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-text-muted">
                      {copy.attentionClear}
                    </td>
                  </tr>
                ) : (
                  projectRows.map((row) => (
                    <tr key={row.id} className="hover:bg-surface-muted">
                      <td className="px-4 py-3">
                        <Link href={`/projects/${row.id}`} className="font-semibold text-text hover:text-link">
                          {row.title}
                        </Link>
                        <div className="mt-0.5 text-sm text-text-muted tabular-nums">
                          {row.code} · {row.projectType}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-text-secondary">{row.agency}</td>
                      <td className="px-3 py-3">
                        <StatusBadge
                          variant={projectStatusVisual(row.status as ProjectStatus)}
                          label={dashboardStatusLabel(row.status, copy)}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/projects/${row.id}`} className="type-label text-link hover:underline">
                          Inspect
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-muted px-4 py-3 text-sm text-text-secondary">
            <span>
              Showing <strong className="tabular-nums">{projectRows.length}</strong> records (Page{" "}
              <strong className="tabular-nums">{page}</strong>)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => onPageChange(Math.max(1, page - 1))}
                className={`${buttonClass} disabled:opacity-50`}
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!projectsList || page * projectsList.limit >= projectsList.total}
                onClick={() => onPageChange(page + 1)}
                className={`${buttonClass} disabled:opacity-50`}
              >
                Next
              </button>
              <Link href="/projects" className="type-label rounded-md bg-primary px-3 py-2 text-primary-foreground">
                {copy.viewList}
              </Link>
            </div>
          </div>
        </div>
      </Section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section
          title={copy.physicalMeaning}
          description={copy.statusTable}
          action={<StatusBadge variant="warning" label={copy.provisional} />}
        >
          <div className="rounded-lg border border-border bg-surface p-4">
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {line.main.map((node) => (
                <Link
                  key={node.status}
                  href={node.href}
                  className="rounded-md border border-border bg-surface-muted p-2 text-center hover:bg-surface"
                >
                  <div className="text-base font-semibold text-text tabular-nums">{node.count}</div>
                  <div className="mt-0.5 truncate text-xs text-text-secondary">
                    {dashboardStatusLabel(node.status, copy)}
                  </div>
                </Link>
              ))}
            </div>
            {line.branches.length > 0 ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                {line.branches.map((b) => (
                  <Link key={b.status} href={b.href} className="rounded-md">
                    <StatusBadge
                      variant="danger"
                      label={`${dashboardStatusLabel(b.status, copy)}: ${b.count}`}
                    />
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </Section>

        <Section
          title={copy.plannedMeaning}
          description={copy.attention}
          action={<StatusBadge variant={attentionList.length > 0 ? "warning" : "success"} label={`${attentionList.length} flagged`} />}
        >
          <div className="space-y-2 rounded-lg border border-border bg-surface p-4">
            {attentionList.length === 0 ? (
              <p className="text-sm text-text-muted">{copy.attentionClear}</p>
            ) : (
              attentionList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-border bg-surface-muted p-2.5 text-sm"
                >
                  <span className="font-medium text-text">{copy[item.id]}</span>
                  <span className="flex items-center gap-3">
                    <span className="font-semibold tabular-nums text-text">{item.count}</span>
                    {item.href ? (
                      <Link href={item.href} className="type-label text-link hover:underline">
                        Inspect
                      </Link>
                    ) : null}
                  </span>
                </div>
              ))
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm text-text-secondary">
              <span>
                {copy.overdue}:{" "}
                <strong className="tabular-nums text-text">{data.milestones?.overdue ?? "—"}</strong> · {copy.due}:{" "}
                <strong className="tabular-nums text-text">{data.milestones?.dueWithin14Days ?? "—"}</strong>
              </span>
              <Link href="/projects/reviews" className="type-label text-link hover:underline">
                {copy.reviewQueue}
              </Link>
            </div>
          </div>
        </Section>
      </div>

      <Section
        title="RoadSync conflicts and coordination"
        description="Records from the conflict register and coordination hub."
        action={
          <Link href="/roadsync/conflicts" className="type-label text-link hover:underline">
            Open conflicts
          </Link>
        }
      >
        <div className="divide-y divide-border rounded-lg border border-border bg-surface">
          {conflictRecords.length > 0 ? (
            conflictRecords.slice(0, 3).map((rec) => (
              <div key={rec.id} className="space-y-1 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge variant="danger" label={`${rec.conflictNo} (${rec.severity.band})`} />
                  <span className="text-text-muted">{rec.status}</span>
                </div>
                <p className="font-semibold text-text">{rec.parties.a.title}</p>
                <p className="text-text-secondary">Overlaps with: {rec.parties.b.title}</p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href={`/roadsync/conflicts/${rec.id}`} className="type-label text-link hover:underline">
                    Open Dossier
                  </Link>
                  <Link href="/roadsync/coordination" className="type-label text-link hover:underline">
                    Coordination Hub
                  </Link>
                </div>
              </div>
            ))
          ) : (
            <div className="space-y-2 p-4 text-sm text-text-secondary">
              <p>
                {copy.reviews}: <strong className="tabular-nums text-text">{reviewsPending ?? "—"}</strong> · Needs my
                response (coordination):{" "}
                <strong className="tabular-nums text-text">{coordSummary?.needsMyResponse ?? "—"}</strong>
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/roadsync/coordination" className="type-label text-link hover:underline">
                  Open Coordination Hub
                </Link>
                <Link href="/projects/reviews" className="type-label text-link hover:underline">
                  {copy.reviewQueue}
                </Link>
              </div>
            </div>
          )}
        </div>
      </Section>
    </div>
  );
}
