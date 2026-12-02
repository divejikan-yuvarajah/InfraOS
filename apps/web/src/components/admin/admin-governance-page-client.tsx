"use client";

import { FileSearchIcon, ShieldAlertIcon, UserPlusIcon } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { GovernanceStudioNav } from "@/components/admin/governance-studio-nav";
import { KpiCard } from "@/components/common/kpi-card";
import { Section } from "@/components/common/section";
import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { fetchAdminAuditLogs, fetchAdminGovernance } from "@/lib/admin-audit/api";
import { fetchAgencies } from "@/lib/admin-agencies/api";
import { fetchRoles } from "@/lib/admin-roles/api";
import { fetchAdminUsers } from "@/lib/admin-users/api";
import {
  getAuthEpoch,
  getMemoryAccessToken,
  getMemorySession,
  subscribeAuth,
} from "@/lib/auth/state";

const linkBtn =
  "type-label inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted";

const SECTIONS = [
  { href: "/admin/users", title: "Staff registry", text: "Provision staff, bind role and agency scope." },
  { href: "/admin/agencies", title: "Agency hierarchy", text: "Register agencies and review the hierarchy." },
  { href: "/admin/roles", title: "Permission matrix", text: "Inspect role permissions." },
  { href: "/admin/audit-logs", title: "Audit ledger", text: "Search and export audit entries." },
  { href: "/admin/security-alerts", title: "Security alerts", text: "Recent sensitive actions and failed sign-ins." },
  { href: "/admin/system", title: "System and integrity", text: "Runtime health and security policy." },
] as const;

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export function AdminGovernancePageClient() {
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

  const canQueryAdmin =
    sessionUser?.roleKey === "SUPER_ADMIN" || sessionUser?.roleKey === "GOV_ADMIN";

  const usersQ = useQuery({
    queryKey: ["admin", "users", "governance", epoch],
    queryFn: () => fetchAdminUsers({ page: 1 }),
    enabled: hasToken && canQueryAdmin,
    staleTime: 30_000,
    retry: false,
  });

  const agenciesQ = useQuery({
    queryKey: ["admin", "agencies", "governance", epoch],
    queryFn: () => fetchAgencies({ page: 1 }),
    enabled: hasToken && canQueryAdmin,
    staleTime: 30_000,
    retry: false,
  });

  const rolesQ = useQuery({
    queryKey: ["admin", "roles", "governance", epoch],
    queryFn: () => fetchRoles(),
    enabled: hasToken && sessionUser?.roleKey === "SUPER_ADMIN",
    staleTime: 30_000,
    retry: false,
  });

  const auditQ = useQuery({
    queryKey: ["admin", "audit-logs", "governance", epoch],
    queryFn: () => fetchAdminAuditLogs(10),
    enabled: hasToken && canQueryAdmin,
    staleTime: 20_000,
    retry: false,
  });

  const governanceQ = useQuery({
    queryKey: ["admin", "governance", "summary", epoch],
    queryFn: () => fetchAdminGovernance(),
    enabled: hasToken && canQueryAdmin,
    staleTime: 30_000,
    retry: false,
  });

  const auditRows = (auditQ.data?.items ?? []).slice(0, 6);

  return (
    <StaffWorkspaceShell
      title="Platform governance"
      subtitle="Staff identity, agency hierarchy, role permissions and audit oversight."
      wide
      breadcrumbs={[{ label: "Administration" }, { label: "Governance" }]}
      actions={
        <>
          <Link href="/admin/audit-logs" className={linkBtn}>
            <FileSearchIcon className="size-4" aria-hidden="true" />
            <span>Audit ledger</span>
          </Link>
          <Link href="/admin/security-alerts" className={linkBtn}>
            <ShieldAlertIcon className="size-4" aria-hidden="true" />
            <span>Security alerts</span>
          </Link>
          <Link
            href="/admin/users"
            className="type-label inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-primary-foreground hover:bg-primary/90"
          >
            <UserPlusIcon className="size-4" aria-hidden="true" />
            <span>Provision staff account</span>
          </Link>
        </>
      }
    >
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 pb-12">
        <GovernanceStudioNav active="governance" />
        <div role="group" aria-label="Governance summary" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <KpiCard
            label="Staff accounts"
            value={usersQ.data?.total}
            helperText="Institutional directory"
            loading={usersQ.isPending && usersQ.fetchStatus !== "idle"}
            unavailable={!usersQ.isPending && usersQ.data === undefined}
          />
          <KpiCard
            label="Registered agencies"
            value={agenciesQ.data?.total}
            helperText="Agency hierarchy"
            loading={agenciesQ.isPending && agenciesQ.fetchStatus !== "idle"}
            unavailable={!agenciesQ.isPending && agenciesQ.data === undefined}
          />
          <KpiCard
            label="Roles"
            value={rolesQ.data?.length}
            helperText="Visible to Super Admin only"
            loading={rolesQ.isPending && rolesQ.fetchStatus !== "idle"}
            unavailable={!rolesQ.isPending && rolesQ.data === undefined}
          />
          <KpiCard
            label="Failed sign-ins (7 days)"
            value={governanceQ.data?.failedLoginCount7d}
            loading={governanceQ.isPending && governanceQ.fetchStatus !== "idle"}
            unavailable={!governanceQ.isPending && governanceQ.data === undefined}
          />
        </div>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <Section
              title="Recent administrative activity"
              description="Latest entries from the audit ledger."
              actionHref="/admin/audit-logs"
              actionLabel="Full ledger"
            >
              {auditQ.isPending && auditQ.fetchStatus !== "idle" ? (
                <LoadingState variant="section" label="Loading audit entries" />
              ) : auditQ.isError ? (
                <ErrorState title="Audit entries are unavailable." onRetry={() => void auditQ.refetch()} />
              ) : auditRows.length === 0 ? (
                <EmptyState title="No audit entries" description="The audit ledger returned no entries." />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border bg-surface">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-surface-muted text-text-secondary">
                        <th scope="col" className="px-3 py-2 font-medium">Time</th>
                        <th scope="col" className="px-3 py-2 font-medium">Actor</th>
                        <th scope="col" className="px-3 py-2 font-medium">Action</th>
                        <th scope="col" className="px-3 py-2 font-medium">Target</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Outcome</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {auditRows.map((row) => (
                        <tr key={row.id}>
                          <td className="px-3 py-2 tabular-nums text-text-secondary">{formatWhen(row.createdAt)}</td>
                          <td className="px-3 py-2 text-text">
                            {row.actorName ?? (row.actorUserId ? `Staff ${row.actorUserId.slice(-6)}` : "System")}
                          </td>
                          <td className="px-3 py-2 text-text">{row.action}</td>
                          <td className="px-3 py-2 text-text-secondary">
                            {row.entityType}
                            {row.entityId ? ` · ${row.entityId.slice(0, 12)}` : ""}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <StatusBadge
                              size="sm"
                              variant={row.outcome === "SUCCESS" ? "success" : "danger"}
                              label={row.outcome === "SUCCESS" ? "Succeeded" : "Denied"}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Section>
          </div>

          <div className="xl:col-span-5">
            <Section title="Administration">
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SECTIONS.map((s) => (
                  <li key={s.href}>
                    <Link
                      href={s.href}
                      className="flex h-full flex-col gap-1 rounded-lg border border-border bg-surface p-3 hover:bg-surface-muted"
                    >
                      <span className="type-label text-text">{s.title}</span>
                      <span className="text-sm text-text-secondary">{s.text}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-text-secondary">
                Super Admin governs users, agencies, roles and system settings. It does not approve milestones, certify
                inspections or disburse payments.
              </p>
            </Section>
          </div>
        </div>
      </div>
    </StaffWorkspaceShell>
  );
}
