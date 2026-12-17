"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ActivityIcon,
  ArrowUpRightIcon,
  Building2Icon,
  FileTextIcon,
  FolderKanbanIcon,
  GitForkIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  UserCheckIcon,
  UsersIcon,
} from "lucide-react";

import { ChartCard } from "@/components/charts/chart-card";
import { BarChart } from "@/components/charts/lazy";
import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { ExecutiveBriefTrigger } from "@/components/nexus/executive-brief";
import { fetchAdminGovernance } from "@/lib/admin-audit/api";
import { fetchAgencies } from "@/lib/admin-agencies/api";
import { fetchAdminRegistrations } from "@/lib/admin-registrations/api";
import { fetchAdminUsers } from "@/lib/admin-users/api";
import { apiClient } from "@/lib/api/client";
import type { AuthLocale } from "@/lib/auth/types";
import { fetchProjectDashboard } from "@/lib/projects/dashboard-api";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { prettyStatus } from "@/lib/projects/dashboard/queue-builders";
import { useAuthEpoch, useHasToken } from "@/lib/projects/dashboard/role-model";

const SHORTCUTS = [
  { href: "/admin/agencies", label: "Agencies", desc: "Hierarchy & orgs", icon: Building2Icon },
  { href: "/admin/roles", label: "Roles & IAM", desc: "RBAC policy ceiling", icon: ShieldCheckIcon },
  { href: "/admin/audit-logs", label: "Audit Logs", desc: "Append-only ledger", icon: ActivityIcon },
  { href: "/roadsync/conflicts", label: "RoadSync", desc: "Spatial conflicts", icon: GitForkIcon },
  { href: "/documents", label: "DocTrace", desc: "Evidence & archives", icon: FileTextIcon },
  { href: "/projects/reviews", label: "Review Queue", desc: "Submitted projects", icon: FolderKanbanIcon },
] as const;

/**
 * Super Administrator — Platform Intelligence Centre (Stage C Pilot).
 * Built strictly from real authorized platform endpoints; zero invented trends or duplicate health cards.
 */
export function SuperDashboard({ locale }: { locale: AuthLocale }) {
  const epoch = useAuthEpoch();
  const hasToken = useHasToken();
  const copy = getDashboardCopy(locale);

  const dashboard = useQuery({
    queryKey: ["projects", "dashboard", epoch],
    queryFn: fetchProjectDashboard,
    enabled: hasToken,
    retry: false,
  });
  const regs = useQuery({
    queryKey: ["admin", "registrations", "dashboard", epoch],
    queryFn: () => fetchAdminRegistrations({ status: "PENDING", limit: 6 }),
    enabled: hasToken,
    staleTime: 30_000,
    retry: false,
  });
  const agencies = useQuery({
    queryKey: ["admin", "agencies", "dashboard", epoch],
    queryFn: () => fetchAgencies({ page: 1 }),
    enabled: hasToken,
    staleTime: 30_000,
    retry: false,
  });
  const users = useQuery({
    queryKey: ["admin", "users", "dashboard", epoch],
    queryFn: () => fetchAdminUsers({ page: 1 }),
    enabled: hasToken,
    staleTime: 30_000,
    retry: false,
  });
  const health = useQuery({
    queryKey: ["system", "health-probe"],
    queryFn: () => apiClient<{ status?: string }>("/api/v1/health", { method: "GET" }),
    staleTime: 15_000,
    retry: false,
  });
  const governance = useQuery({
    queryKey: ["admin", "governance", "dashboard", epoch],
    queryFn: fetchAdminGovernance,
    enabled: hasToken,
    staleTime: 30_000,
    retry: false,
  });

  if (!hasToken || dashboard.isPending) {
    return <LoadingState variant="section" label={copy.loading} />;
  }

  if (dashboard.isError || !dashboard.data) {
    return (
      <ErrorState
        title={copy.unavailable}
        onRetry={() => void dashboard.refetch()}
      />
    );
  }

  const data = dashboard.data;
  const counts = data.counts;
  const pendingRegs = (regs.data?.items ?? []).filter((r) => r.status === "PENDING");
  const pendingCount = regs.data?.counts.pending ?? null;
  const recentAudit = (governance.data?.recentSensitiveActions ?? []).slice(0, 6);
  const apiResponding = health.isSuccess;

  const pendingApprovalCount = counts.byStatus.SUBMITTED + counts.byStatus.UNDER_REVIEW;
  const completedCount = counts.byStatus.COMPLETED;

  const statusRows = [
    { status: "Active", count: counts.active },
    { status: "Delayed", count: counts.delayed },
    { status: "Approved", count: counts.byStatus.APPROVED },
    { status: "Pending Review", count: pendingApprovalCount },
    { status: "Draft", count: counts.byStatus.DRAFT },
    { status: "On Hold", count: counts.onHold },
    { status: "Completed", count: completedCount },
    { status: "Cancelled", count: counts.byStatus.CANCELLED },
  ].filter((r) => typeof r.count === "number" && r.count > 0);

  return (
    <div className="space-y-6">
      {/* Compact Platform Context Header */}
      <section aria-labelledby="super-platform-title" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--infra-orange-text)]">
              Platform Governance Scope
            </span>
            <StatusBadge variant="neutral" size="sm" label={copy.storedRecords} />
          </div>
          <h1 id="super-platform-title" className="text-2xl font-bold tracking-tight text-text leading-tight">
            Platform Intelligence Centre
          </h1>
          <p className="text-sm text-text-secondary">
            Cross-agency governance, institutional registrations, portfolio status, and append-only audit activity.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href="/admin/audit-logs"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text transition-colors"
          >
            <span>Audit Ledger</span>
            <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/admin/registrations"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <UserCheckIcon className="size-4" aria-hidden="true" />
            <span>
              {copy.pendingRegistrations}
              {pendingCount !== null ? ` (${pendingCount})` : ""}
            </span>
          </Link>
        </div>
      </section>

      {/* NEXUS Executive Intelligence Brief (SUPER_ADMIN) */}
      <ExecutiveBriefTrigger locale={locale} />

      {/* 4-Metric Administrative Signal Strip (No Duplicate Health Card) */}
      <section aria-label="Platform key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          href="/admin/registrations"
          className="group rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
        >
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>{copy.pendingRegistrations}</span>
            <UserCheckIcon className="size-4 text-[var(--infra-orange-text)]" aria-hidden="true" />
          </div>
          <div className="mt-2 text-3xl font-bold tracking-tight text-text font-mono tabular-nums">
            {pendingCount ?? "—"}
          </div>
          <p className="mt-1 text-xs text-text-muted">Awaiting governance approval</p>
        </Link>

        <Link
          href="/admin/agencies"
          className="group rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
        >
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>{copy.agenciesTotal}</span>
            <Building2Icon className="size-4 text-text-muted" aria-hidden="true" />
          </div>
          <div className="mt-2 text-3xl font-bold tracking-tight text-text font-mono tabular-nums">
            {agencies.data?.total ?? "—"}
          </div>
          <p className="mt-1 text-xs text-text-muted">Active national &amp; demo agencies</p>
        </Link>

        <Link
          href="/admin/users"
          className="group rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
        >
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>{copy.staffAccounts}</span>
            <UsersIcon className="size-4 text-text-muted" aria-hidden="true" />
          </div>
          <div className="mt-2 text-3xl font-bold tracking-tight text-text font-mono tabular-nums">
            {users.data?.total ?? "—"}
          </div>
          <p className="mt-1 text-xs text-text-muted">Provisioned directory accounts</p>
        </Link>

        <Link
          href="/projects"
          className="group rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
        >
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>Projects in Scope</span>
            <FolderKanbanIcon className="size-4 text-text-muted" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-text font-mono tabular-nums">
              {counts.total}
            </span>
            {counts.delayed > 0 ? (
              <StatusBadge variant="danger" size="sm" label={`${counts.delayed} delayed`} />
            ) : null}
          </div>
          <p className="mt-1 text-xs text-text-muted">Platform read scope · {counts.active} active</p>
        </Link>
      </section>

      {/* PRIMARY ASYMMETRIC ANALYTICAL CORE (7 / 5) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left (7 cols): Portfolio Status Distribution Chart + Governance Shortcuts */}
        <div className="lg:col-span-7 space-y-6 min-w-0">
          <ChartCard
            title="National Portfolio Distribution by Status"
            description={`Denominator: ${counts.total} stored projects across platform read scope (real database counts).`}
          >
            {statusRows.length > 0 ? (
              <BarChart
                data={statusRows}
                xKey="status"
                xLabel="Status"
                series={[{ key: "count", label: "Projects", color: "var(--chart-1)" }]}
                orientation="rows"
                ariaLabel="Platform project count distribution by status"
                height={Math.max(210, statusRows.length * 40)}
                showLegend={false}
              />
            ) : (
              <EmptyState title="No projects recorded yet" description="Projects created across agencies will appear here." />
            )}
          </ChartCard>

          {/* Contextual Governance Module Shortcuts */}
          <section aria-label="Platform governance modules" className="rounded-xl border border-border bg-surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-text">Governance &amp; Oversight Shortcuts</h2>
              <span className="text-xs text-text-muted">Platform scope</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {SHORTCUTS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-start gap-2.5 rounded-lg border border-border bg-background/60 p-3 transition-colors hover:border-border-strong hover:bg-surface-muted"
                >
                  <item.icon className="mt-0.5 size-4 shrink-0 text-[var(--infra-orange-text)]" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-text truncate">{item.label}</div>
                    <div className="text-[11px] text-text-muted truncate">{item.desc}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Right (5 cols): Priority Governance Review Queue + Service Health */}
        <div className="lg:col-span-5 space-y-6 min-w-0">
          <section
            aria-labelledby="super-review-queue"
            className="rounded-xl border border-border bg-surface p-5 min-w-0"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 id="super-review-queue" className="text-base font-semibold text-text">
                  Priority Registration Queue
                </h2>
                <p className="text-xs text-text-muted">Institutional onboarding requests requiring verification</p>
              </div>
              <Link href="/admin/registrations" className="text-xs font-semibold text-link hover:underline shrink-0">
                View all →
              </Link>
            </div>

            {pendingRegs.length === 0 ? (
              <EmptyState
                title="No pending registrations"
                description="All institutional staff registration requests have been processed."
              />
            ) : (
              <ul className="divide-y divide-border">
                {pendingRegs.map((reg) => (
                  <li key={reg.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-text truncate">{reg.fullName}</div>
                      <div className="text-xs text-text-secondary truncate">
                        {reg.organizationName}
                      </div>
                    </div>
                    <Link
                      href="/admin/registrations"
                      className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-md border border-border bg-surface-muted px-2.5 py-1 text-xs font-semibold text-text hover:border-border-strong"
                    >
                      <span>Review</span>
                      <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Genuine Service Health & Security Panel */}
          <section
            aria-labelledby="super-service-health"
            className="rounded-xl border border-border bg-surface p-5 space-y-3 min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="super-service-health" className="text-base font-semibold text-text">
                Service Health &amp; Security Posture
              </h2>
              <Link href="/admin/system" className="text-xs font-semibold text-link hover:underline">
                Details →
              </Link>
            </div>

            <div className="divide-y divide-border text-sm">
              <div className="flex items-center justify-between py-2.5">
                <span className="inline-flex items-center gap-2 text-text-secondary">
                  <ShieldCheckIcon className="size-4 text-text-muted" aria-hidden="true" />
                  <span>API Liveness Probe</span>
                </span>
                <StatusBadge
                  variant={health.isPending ? "neutral" : apiResponding ? "success" : "danger"}
                  size="sm"
                  label={health.isPending ? "Checking…" : apiResponding ? copy.healthOk : copy.healthDown}
                />
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="inline-flex items-center gap-2 text-text-secondary">
                  <ShieldAlertIcon className="size-4 text-text-muted" aria-hidden="true" />
                  <span>{copy.failedSignIns}</span>
                </span>
                <span className="font-mono font-semibold text-text tabular-nums">
                  {governance.data ? governance.data.failedLoginCount7d : "—"}
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-text-muted">Historical Uptime %</span>
                <span className="font-mono text-xs text-text-muted">Not instrumented</span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* LOWER TRUST & CHRONOLOGY BAND */}
      <section
        aria-labelledby="super-audit-chronology"
        className="rounded-xl border border-border bg-surface p-5 min-w-0"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 id="super-audit-chronology" className="text-base font-semibold text-text">
              {copy.recentSensitive}
            </h2>
            <p className="text-xs text-text-muted">Append-only governance and sensitive operational events</p>
          </div>
          <Link href="/admin/audit-logs" className="text-xs font-semibold text-link hover:underline shrink-0">
            Full ledger →
          </Link>
        </div>

        {recentAudit.length === 0 ? (
          <p className="py-4 text-xs text-text-muted">No recent sensitive actions recorded in this window.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-x-6 divide-y divide-border md:grid-cols-2 md:divide-y-0">
            {recentAudit.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2.5">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-text">{prettyStatus(item.action)}</div>
                  <div className="text-[11px] text-text-muted font-mono">
                    {prettyStatus(item.resourceType)} · {new Date(item.timestamp).toISOString().slice(0, 16).replace("T", " ")} UTC
                  </div>
                </div>
                <Link href="/admin/audit-logs" className="text-xs font-medium text-link hover:underline">
                  Inspect
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
