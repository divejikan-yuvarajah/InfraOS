"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchAdminGovernance, type AdminGovernanceSummary } from "@/lib/admin-audit/api";
import { fetchAgencies } from "@/lib/admin-agencies/api";
import { fetchAdminRegistrations } from "@/lib/admin-registrations/api";
import type { AdminRegistrationListPayload } from "@/lib/admin-registrations/types";
import { fetchAdminUsers } from "@/lib/admin-users/api";
import { apiClient } from "@/lib/api/client";
import type { AuthLocale } from "@/lib/auth/types";
import { fetchProjectDashboard } from "@/lib/projects/dashboard-api";
import { getDashboardCopy, type DashboardCopy } from "@/lib/projects/dashboard-messages";
import type { DashboardPayload } from "@/lib/projects/dashboard-view";

import { prettyStatus, scopeLine } from "./queue-builders";
import {
  QUEUE_LIMIT,
  roleState,
  useAuthEpoch,
  useHasToken,
  type RoleDashboardModel,
  type RoleDashboardState,
} from "./role-model";

export type SuperDashboardInput = {
  data: DashboardPayload;
  registrations?: AdminRegistrationListPayload | undefined;
  agenciesTotal?: number | undefined;
  usersTotal?: number | undefined;
  /** true = health endpoint answered, false = it failed, undefined = not known yet. */
  healthy?: boolean | undefined;
  governance?: AdminGovernanceSummary | undefined;
};

/** Platform governance. There is no security-alert feed, so security shows real failed sign-ins and sensitive actions only. */
export function mapSuperDashboard(input: SuperDashboardInput, copy: DashboardCopy): RoleDashboardModel {
  const { data, registrations, governance } = input;
  const healthLabel = input.healthy === undefined ? null : input.healthy ? copy.healthOk : copy.healthDown;

  return {
    eyebrow: scopeLine(copy, data.scope),
    asOf: data.asOf,
    badge: { variant: "neutral", label: copy.storedRecords },
    kpis: [
      { id: "registrations", label: copy.pendingRegistrations, value: registrations ? registrations.counts.pending : null, href: "/admin/registrations", unavailableReason: copy.unavailable },
      { id: "agencies", label: copy.agenciesTotal, value: input.agenciesTotal ?? null, href: "/admin/agencies", unavailableReason: copy.unavailable },
      { id: "staff", label: copy.staffAccounts, value: input.usersTotal ?? null, href: "/admin/users", unavailableReason: copy.unavailable },
      { id: "health", label: copy.systemHealth, value: healthLabel, href: "/admin/system", unavailableReason: copy.unavailable },
    ],
    queue: (registrations?.items ?? [])
      .filter((r) => r.status === "PENDING")
      .slice(0, QUEUE_LIMIT)
      .map((r) => ({
        id: `registration-${r.id}`,
        title: r.fullName,
        context: r.organizationName,
        statusLabel: copy.kindRegistration,
        statusVariant: "info" as const,
        dueDate: null,
        href: "/admin/registrations",
      })),
    queueUnavailable: registrations ? undefined : copy.unavailable,
    queueViewAllHref: "/admin/registrations",
    mainTitle: copy.platformStatus,
    mainRows: [
      {
        id: "health",
        label: copy.systemHealth,
        value: healthLabel,
        href: "/admin/system",
        badge:
          input.healthy === undefined
            ? undefined
            : { variant: input.healthy ? "success" : "danger", label: healthLabel ?? "" },
        unavailableText: copy.unavailable,
      },
      {
        id: "failed",
        label: copy.failedSignIns,
        value: governance ? governance.failedLoginCount7d : null,
        href: "/admin/audit-logs",
        unavailableText: copy.unavailable,
      },
    ],
    activityTitle: copy.recentSensitive,
    activity: (governance?.recentSensitiveActions ?? []).slice(0, 6).map((a) => ({
      id: a.id,
      title: prettyStatus(a.action),
      context: prettyStatus(a.resourceType),
      time: a.timestamp,
      href: "/admin/audit-logs",
    })),
    isEmpty: false,
  };
}

/** Existing admin helpers only. Every secondary source degrades to its own unavailable state. */
export function useSuperDashboard(locale: AuthLocale): RoleDashboardState {
  const epoch = useAuthEpoch();
  const hasToken = useHasToken();
  const copy = getDashboardCopy(locale);

  const dashboard = useQuery({ queryKey: ["projects", "dashboard", epoch], queryFn: fetchProjectDashboard, enabled: hasToken, retry: false });
  const regs = useQuery({ queryKey: ["admin", "registrations", "dashboard", epoch], queryFn: () => fetchAdminRegistrations({ status: "PENDING", limit: 5 }), enabled: hasToken, staleTime: 30_000, retry: false });
  const agencies = useQuery({ queryKey: ["admin", "agencies", "dashboard", epoch], queryFn: () => fetchAgencies({ page: 1 }), enabled: hasToken, staleTime: 30_000, retry: false });
  const users = useQuery({ queryKey: ["admin", "users", "dashboard", epoch], queryFn: () => fetchAdminUsers({ page: 1 }), enabled: hasToken, staleTime: 30_000, retry: false });
  const health = useQuery({ queryKey: ["system", "health-probe"], queryFn: () => apiClient<{ status?: string }>("/api/v1/health", { method: "GET" }), staleTime: 15_000, retry: false });
  const governance = useQuery({ queryKey: ["admin", "governance", "dashboard", epoch], queryFn: fetchAdminGovernance, enabled: hasToken, staleTime: 30_000, retry: false });

  return roleState(dashboard, hasToken, (data) =>
    mapSuperDashboard(
      {
        data,
        registrations: regs.data,
        agenciesTotal: agencies.data?.total,
        usersTotal: users.data?.total,
        healthy: health.isSuccess ? true : health.isError ? false : undefined,
        governance: governance.data,
      },
      copy,
    ),
  );
}
