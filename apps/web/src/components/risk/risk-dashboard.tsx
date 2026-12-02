"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DownloadIcon,
  BookOpenIcon,
  RefreshCwIcon,
} from "lucide-react";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { StatusBadge } from "@/components/common/status-badge";
import { getMemorySession, subscribeAuth } from "@/lib/auth/state";
import { useWorkspaceLocale } from "@/lib/i18n/workspace-locale";
import {
  assessAllProjects,
  assessProjectOnDemand,
  fetchProjectResolutions,
  fetchProjectRisk,
  fetchRiskOverview,
  fetchRiskPortfolioTrend,
  fetchRiskProjects,
  fetchRiskRuns,
  fetchRiskScatter,
  getRiskExportCsvUrl,
} from "@/lib/risk/api";
import { buildRiskQueryString, parseRiskQueryParams } from "@/lib/risk/list-query";
import { getRiskCopy } from "@/lib/risk/messages";
import { canHintRisk, canResolveRisk } from "@/lib/risk/session";
import type { RiskListFilters } from "@/lib/risk/types";
import { formatDaysAgo } from "@/lib/risk/view";

import { CategoryBreakdown } from "./category-breakdown";
import { FinVsPhysChart } from "./fin-vs-phys-chart";
import { PortfolioTrendChart } from "./portfolio-trend-chart";
import { RiskDetailDrawer } from "./risk-detail-drawer";
import { RiskFilters } from "./risk-filters";
import { RiskProjectsTable } from "./risk-projects-table";
import { SeverityCards } from "./severity-cards";
import { SourceAvailabilityBanner } from "./source-availability-banner";

export function RiskDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [locale] = useWorkspaceLocale();
  const copy = getRiskCopy(locale);

  const session = useSyncExternalStore(subscribeAuth, getMemorySession, () => null);
  const roleKey = session?.user?.roleKey ?? "";
  const canAssess = canHintRisk(roleKey);
  const canResolve = canResolveRisk(roleKey);

  const [filters, setFilters] = useState<RiskListFilters>(() =>
    parseRiskQueryParams(searchParams),
  );

  // Selected project for detail drawer
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [assessingProjectId, setAssessingProjectId] = useState<string | null>(null);

  // Bulk assess run status
  const [isBulkAssessing, setIsBulkAssessing] = useState(false);
  const [bulkRunMsg, setBulkRunMsg] = useState<string | null>(null);

  // 1. Fetch Overview metrics
  const { data: overview, refetch: refetchOverview } = useQuery({
    queryKey: ["risk", "overview"],
    queryFn: fetchRiskOverview,
    staleTime: 30_000,
  });

  // 2. Fetch Projects list
  const queryString = buildRiskQueryString(filters);
  const { data: projectsData, refetch: refetchProjects } = useQuery({
    queryKey: ["risk", "projects", queryString],
    queryFn: () => fetchRiskProjects(queryString),
    staleTime: 15_000,
  });

  // 3. Fetch Scatter data
  const { data: scatterData } = useQuery({
    queryKey: ["risk", "scatter"],
    queryFn: fetchRiskScatter,
    staleTime: 60_000,
  });

  // 4. Fetch Portfolio Trend
  const { data: trendData } = useQuery({
    queryKey: ["risk", "trend"],
    // The API takes the window as a number of weeks (4-26); "12w" was rejected with 400.
    queryFn: () => fetchRiskPortfolioTrend("12"),
    staleTime: 60_000,
  });

  // 5. Fetch Recent Runs
  const { data: runsData } = useQuery({
    queryKey: ["risk", "runs"],
    queryFn: fetchRiskRuns,
    staleTime: 30_000,
    // GET /risk/runs is limited to GOV_ADMIN and SUPER_ADMIN; other roles would only collect a 403.
    enabled: roleKey === "GOV_ADMIN" || roleKey === "SUPER_ADMIN",
  });

  // 6. Selected project risk query
  const { data: selectedProjectRisk, refetch: refetchSelectedRisk } = useQuery({
    queryKey: ["risk", "project", selectedProjectId],
    queryFn: () => fetchProjectRisk(selectedProjectId!),
    enabled: Boolean(selectedProjectId),
  });

  // 7. Selected project resolutions query
  const { data: selectedProjectResolutions, refetch: refetchSelectedResolutions } = useQuery({
    queryKey: ["risk", "resolutions", selectedProjectId],
    queryFn: () => fetchProjectResolutions(selectedProjectId!),
    enabled: Boolean(selectedProjectId),
  });

  // Synchronize URL query params
  useEffect(() => {
    const qs = buildRiskQueryString(filters);
    const target = qs ? `/risk?${qs}` : "/risk";
    router.replace(target, { scroll: false });
  }, [filters, router]);

  function handleFilterChange(updated: Partial<RiskListFilters>) {
    setFilters((prev) => ({ ...prev, ...updated }));
  }

  function handleResetFilters() {
    setFilters({ page: 1, limit: 20 });
  }

  async function handleAssessProject(projectId: string) {
    setAssessingProjectId(projectId);
    try {
      await assessProjectOnDemand(projectId, true);
      queryClient.invalidateQueries({ queryKey: ["risk"] });
      if (selectedProjectId === projectId) {
        refetchSelectedRisk();
      }
    } catch (err: unknown) {
      console.error("Assessment failed:", err);
    } finally {
      setAssessingProjectId(null);
    }
  }

  async function handleBulkAssess() {
    setIsBulkAssessing(true);
    setBulkRunMsg(null);
    try {
      const res = await assessAllProjects();
      setBulkRunMsg(`Bulk run initiated (Run ID: ${res.runId}). Evaluating portfolio…`);
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["risk"] });
        setIsBulkAssessing(false);
      }, 3000);
    } catch (err: unknown) {
      setBulkRunMsg(err instanceof Error ? err.message : "Bulk assessment request failed.");
      setIsBulkAssessing(false);
    }
  }

  const latestRun = runsData?.items?.[0];

  return (
    <StaffWorkspaceShell
      title={copy.dashboardTitle}
      description={copy.dashboardSub}
      wide
      actions={
        <>
          {canAssess ? (
            <button
              type="button"
              onClick={handleBulkAssess}
              disabled={isBulkAssessing}
              className="type-label inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted disabled:opacity-50"
            >
              <RefreshCwIcon className={isBulkAssessing ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
              <span>{isBulkAssessing ? copy.header.assessingAll : copy.header.assessAll}</span>
            </button>
          ) : null}
          <a
            href={getRiskExportCsvUrl()}
            download="risk-intelligence-export.csv"
            className="type-label inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted"
          >
            <DownloadIcon className="size-4" aria-hidden="true" />
            <span>{copy.header.exportCsv}</span>
          </a>
          <Link
            href="/risk/methodology"
            className="type-label inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-primary-foreground"
          >
            <BookOpenIcon className="size-4" aria-hidden="true" />
            <span>{copy.header.methodology}</span>
          </Link>
        </>
      }
      context={
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge
            variant="neutral"
            label={latestRun ? `Last Run: ${formatDaysAgo(latestRun.finishedAt ?? latestRun.startedAt)}` : "No runs recorded"}
          />
          <p className="type-body-small text-text-secondary">{copy.honesty.notPredictionModel}</p>
        </div>
      }
    >
      <div className="space-y-5">
        <div
          data-slot="risk-observatory-trust"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-xs text-text-secondary"
        >
          <span>
            <strong className="text-text">Deterministic Risk Observatory:</strong> Scores are computed from verified rule factors; AI narrative explanations are advisory and clearly separated.
          </span>
          <Link href="/risk/methodology" className="font-medium text-link hover:underline">
            {copy.header.methodology} →
          </Link>
        </div>

        {bulkRunMsg ? (
          <div className="rounded-lg border border-status-info-border bg-status-info-bg p-3 text-sm text-status-info-fg">
            {bulkRunMsg}
          </div>
        ) : null}

        {/* Source Availability Banner */}
        <SourceAvailabilityBanner sourceFreshness={overview?.sourceNotices} />

        {/* Severity Metrics Cards */}
        <SeverityCards
          overview={overview}
          selectedLevel={filters.level}
          isStaleFilter={filters.stale}
          isUnacknowledgedFilter={filters.resolution === "unacknowledged"}
          onSelectLevel={(lvl) => handleFilterChange({ level: lvl, page: 1 })}
          onToggleStale={() => handleFilterChange({ stale: filters.stale ? undefined : true, page: 1 })}
          onToggleUnacknowledged={() =>
            handleFilterChange({
              resolution: filters.resolution === "unacknowledged" ? undefined : "unacknowledged",
              page: 1,
            })
          }
        />

        {/* Visual Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <FinVsPhysChart
              points={scatterData?.points}
              onSelectProject={(id) => setSelectedProjectId(id)}
            />
          </div>
          <div className="space-y-6">
            <CategoryBreakdown
              overview={overview}
              selectedCategory={filters.category}
              onSelectCategory={(cat) => handleFilterChange({ category: cat, page: 1 })}
            />
            <PortfolioTrendChart
              points={trendData?.points}
              insufficientHistory={trendData?.insufficientHistory}
            />
          </div>
        </div>

        {/* Filters Bar */}
        <RiskFilters
          filters={filters}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        {/* Main High-Risk Projects Table */}
        <RiskProjectsTable
          projects={projectsData?.items ?? []}
          total={projectsData?.pagination?.total ?? 0}
          page={filters.page ?? 1}
          limit={filters.limit ?? 20}
          onPageChange={(p) => handleFilterChange({ page: p })}
          onSelectProject={(id) => setSelectedProjectId(id)}
          onAssessProject={handleAssessProject}
          assessingProjectId={assessingProjectId}
          canAssess={canAssess}
        />
      </div>

      {/* Slide-over Risk Drawer */}
      {selectedProjectId && selectedProjectRisk?.assessment ? (
        <RiskDetailDrawer
          projectId={selectedProjectId}
          assessment={selectedProjectRisk.assessment}
          resolutions={selectedProjectResolutions?.items ?? []}
          onClose={() => setSelectedProjectId(null)}
          onAssessNow={() => handleAssessProject(selectedProjectId)}
          isAssessing={assessingProjectId === selectedProjectId}
          canAssess={canAssess}
          canResolve={canResolve}
          onResolutionUpdated={() => {
            refetchSelectedResolutions();
            refetchProjects();
            refetchOverview();
          }}
        />
      ) : null}
    </StaffWorkspaceShell>
  );
}
