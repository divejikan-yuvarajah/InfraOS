"use client";

import { ShieldAlertIcon, ShieldCheckIcon, UserPlusIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { TrustOperationsNav } from "@/components/admin/governance-studio-nav";
import { KpiCard } from "@/components/common/kpi-card";
import { Section } from "@/components/common/section";
import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { ApiError } from "@/lib/api/client";
import { fetchAdminGovernance } from "@/lib/admin-audit/api";
import { fetchAgencies } from "@/lib/admin-agencies/api";
import { createAdminUser } from "@/lib/admin-users/api";
import {
  getAuthEpoch,
  getMemoryAccessToken,
  getMemorySession,
  subscribeAuth,
} from "@/lib/auth/state";

const ROLES = [
  "SUPER_ADMIN",
  "GOV_ADMIN",
  "AGENCY_OFFICER",
  "PROJECT_MANAGER",
  "CONTRACTOR",
  "INSPECTOR",
  "CITIZEN",
] as const;

const NAV_LINKS = [
  { href: "/admin/governance", label: "Governance overview" },
  { href: "/admin/users", label: "Staff registry" },
  { href: "/admin/agencies", label: "Agency hierarchy" },
  { href: "/admin/roles", label: "Permission matrix" },
  { href: "/admin/audit-logs", label: "Audit ledger" },
  { href: "/admin/system", label: "System and integrity" },
] as const;

const fieldLabel = "flex flex-col gap-1 type-label text-text";
const fieldControl =
  "h-10 rounded-md border border-border bg-surface px-3 text-sm text-text disabled:opacity-50";

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export function AdminSecurityAlertsPageClient() {
  const queryClient = useQueryClient();
  const epoch = useSyncExternalStore(subscribeAuth, getAuthEpoch, () => 0);
  const hasToken = useSyncExternalStore(
    subscribeAuth,
    () => Boolean(getMemoryAccessToken()),
    () => false,
  );
  const actor = useSyncExternalStore(
    subscribeAuth,
    () => getMemorySession()?.user ?? null,
    () => null,
  );

  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Staff provisioning form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleKey, setRoleKey] = useState<string>("AGENCY_OFFICER");
  const [agencyCode, setAgencyCode] = useState<string>("");
  const [gazetteWarrant, setGazetteWarrant] = useState("");

  const governanceQ = useQuery({
    queryKey: ["admin", "governance", "security-alerts", epoch],
    queryFn: () => fetchAdminGovernance(),
    enabled: hasToken && Boolean(actor),
    staleTime: 30_000,
    retry: false,
  });

  const agenciesQ = useQuery({
    queryKey: ["admin", "agencies", "security-provisioning", epoch],
    queryFn: () => fetchAgencies({ page: 1 }),
    enabled: hasToken && Boolean(actor),
    staleTime: 30_000,
    retry: false,
  });

  const agencyOptions = useMemo(
    () => (agenciesQ.data?.agencies ?? []).map((a) => ({ code: a.code, name: a.name })),
    [agenciesQ.data],
  );

  const provisionMutation = useMutation({
    mutationFn: () =>
      createAdminUser({
        firstName,
        lastName,
        email,
        password,
        roleKey,
        agencyCode,
      }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      setStatusMessage(
        `Provisioned staff principal ${created.displayName} (${created.email}) with role ${created.roleKey} under ${created.agencyName ?? agencyCode}. Warrant: ${gazetteWarrant}.`,
      );
      setFirstName("");
      setLastName("");
      setEmail("");
      setPassword("");
    },
    onError: (err) => {
      const status = err instanceof ApiError ? err.status : 0;
      setStatusMessage(
        status === 409
          ? "Provisioning conflict: Email already exists or agency code is invalid."
          : status === 401 || status === 403
            ? "Only Super Administrators or authorized Gov Admins can provision staff."
            : "Unable to complete provisioning request. Check field values and retry.",
      );
    },
  });

  const gov = governanceQ.data;

  return (
    <StaffWorkspaceShell
      title="Security alerts and staff provisioning"
      subtitle="Recent sensitive actions and failed sign-ins from the audit ledger, plus staff onboarding with role and agency binding."
      wide
      breadcrumbs={[
        { label: "Administration", href: "/admin/governance" },
        { label: "Security alerts" },
      ]}
      actions={
        <nav aria-label="Administration sections" className="flex flex-wrap items-center gap-1.5">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="type-label rounded-md border border-border bg-surface px-3 py-1.5 text-text-secondary hover:bg-surface-muted"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      }
    >
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 pb-12">
        <TrustOperationsNav active="security-alerts" />
        <div
          role="note"
          data-slot="security-signal-disclosure"
          className="rounded-lg border border-border bg-surface-muted/60 px-4 py-2.5 text-xs text-text-secondary"
        >
          <strong className="font-semibold text-text">Recorded Signals vs. Confirmed Incidents:</strong>{" "}
          This triage register displays actual recorded failed sign-ins, sensitive audit actions, and exports returned by the backend. Recorded events are operational signals requiring review — not automatically confirmed security incidents.
        </div>
        {statusMessage ? (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-lg border border-status-success-border bg-status-success-bg px-4 py-3 text-sm text-status-success-fg"
          >
            <div className="flex items-center gap-2">
              <ShieldCheckIcon className="size-4" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
            <button type="button" onClick={() => setStatusMessage(null)} className="type-label underline">
              Dismiss
            </button>
          </div>
        ) : null}

        <div role="group" aria-label="Security summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <KpiCard
            label="Failed sign-ins (7 days)"
            value={gov?.failedLoginCount7d}
            loading={governanceQ.isPending && governanceQ.fetchStatus !== "idle"}
            unavailable={!governanceQ.isPending && gov === undefined}
            unavailableReason="Governance summary not available"
          />
          <KpiCard
            label="Recent sensitive actions"
            value={gov?.recentSensitiveActions.length}
            helperText="Latest entries returned by the audit ledger"
            loading={governanceQ.isPending && governanceQ.fetchStatus !== "idle"}
            unavailable={!governanceQ.isPending && gov === undefined}
            unavailableReason="Governance summary not available"
          />
          <KpiCard
            label="Recent exports"
            value={gov?.recentExports.length}
            helperText="Latest entries returned by the audit ledger"
            loading={governanceQ.isPending && governanceQ.fetchStatus !== "idle"}
            unavailable={!governanceQ.isPending && gov === undefined}
            unavailableReason="Governance summary not available"
          />
        </div>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <Section
              title="Recent sensitive actions"
              description="Read-only view of the audit ledger. Open the audit ledger for full history."
              actionHref="/admin/audit-logs"
              actionLabel="Open audit ledger"
            >
              {governanceQ.isPending && governanceQ.fetchStatus !== "idle" ? (
                <LoadingState variant="section" label="Loading security events" />
              ) : governanceQ.isError ? (
                <ErrorState
                  title={
                    governanceQ.error instanceof ApiError && governanceQ.error.status === 403
                      ? "You do not have access to security events."
                      : "Security events are unavailable."
                  }
                  onRetry={() => void governanceQ.refetch()}
                />
              ) : !gov ? (
                <EmptyState title="Security events unavailable" description="Sign in with an administrator role to view them." />
              ) : gov.recentSensitiveActions.length === 0 ? (
                <EmptyState title="No recent sensitive actions" description="The audit ledger returned no sensitive actions." />
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
                  {gov.recentSensitiveActions.map((item) => (
                    <li key={item.id} className="flex flex-col gap-2 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge variant="warning" size="sm" label={item.action} />
                        <span className="text-sm text-text-secondary">
                          {item.resourceType}
                          {item.resourceId ? ` · ${item.resourceId}` : ""}
                        </span>
                        <span className="text-sm tabular-nums text-text-muted sm:ml-auto">
                          {formatWhen(item.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm text-text-secondary">
                        Actor: <span className="text-text">{item.userId}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>

          <div className="xl:col-span-5">
            <Section
              title="Staff provisioning"
              description="New accounts start in PENDING_VERIFICATION until verification completes."
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  provisionMutation.mutate();
                }}
                className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className={fieldLabel}>
                    First name
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className={fieldControl}
                    />
                  </label>
                  <label className={fieldLabel}>
                    Last name
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className={fieldControl}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className={fieldLabel}>
                    Official email
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={fieldControl}
                    />
                  </label>
                  <label className={fieldLabel}>
                    Temporary password
                    <input
                      type="password"
                      required
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={fieldControl}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className={fieldLabel}>
                    Role
                    <select value={roleKey} onChange={(e) => setRoleKey(e.target.value)} className={fieldControl}>
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={fieldLabel}>
                    Agency
                    <select
                      required
                      value={agencyCode}
                      onChange={(e) => setAgencyCode(e.target.value)}
                      className={fieldControl}
                    >
                      <option value="">
                        {agenciesQ.isError ? "Agencies unavailable" : "Select agency"}
                      </option>
                      {agencyOptions.map((a) => (
                        <option key={a.code} value={a.code}>
                          {a.code} — {a.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className={fieldLabel}>
                  Appointment reference
                  <input
                    type="text"
                    required
                    value={gazetteWarrant}
                    onChange={(e) => setGazetteWarrant(e.target.value)}
                    className={fieldControl}
                  />
                </label>

                <div className="rounded-lg border border-border bg-surface-muted p-3 text-sm">
                  <p className="type-label text-text">Summary</p>
                  <p className="text-text-secondary">
                    {email || "No email entered"} · Role: {roleKey} · Agency: {agencyCode || "not selected"}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <Link href="/admin/users" className="type-label text-link hover:underline">
                    Open staff registry
                  </Link>
                  <button
                    type="submit"
                    disabled={provisionMutation.isPending}
                    className="type-label inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                  >
                    <UserPlusIcon className="size-4" aria-hidden="true" />
                    <span>{provisionMutation.isPending ? "Provisioning…" : "Provision staff account"}</span>
                  </button>
                </div>
              </form>
            </Section>

            <p className="mt-3 flex items-center gap-2 text-sm text-text-secondary">
              <ShieldAlertIcon className="size-4" aria-hidden="true" />
              Provisioning is enforced by the API. Only authorized administrators can complete it.
            </p>
          </div>
        </div>
      </div>
    </StaffWorkspaceShell>
  );
}
