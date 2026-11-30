"use client";

import { useQuery } from "@tanstack/react-query";

import type { AuthLocale } from "@/lib/auth/types";
import { fetchProjectDashboard } from "@/lib/projects/dashboard-api";
import { getDashboardCopy, type DashboardCopy } from "@/lib/projects/dashboard-messages";
import type { DashboardPayload } from "@/lib/projects/dashboard-view";

import {
  milestoneQueue,
  projectStatusRows,
  recentProjectsActivity,
  scopeLine,
} from "./queue-builders";
import {
  QUEUE_LIMIT,
  roleState,
  useAuthEpoch,
  useHasToken,
  type RoleDashboardModel,
  type RoleDashboardState,
} from "./role-model";

/**
 * Contractor view. Scope is assigned work and is enforced by the server response.
 * No data source exists for required submissions or progress updates, so that is said plainly.
 */
export function mapContractorDashboard(data: DashboardPayload, copy: DashboardCopy): RoleDashboardModel {
  const milestones = data.milestones;
  return {
    eyebrow: scopeLine(copy, data.scope),
    asOf: data.asOf,
    badge: { variant: "info", label: copy.storedRecords },
    kpis: [
      { id: "assigned", label: copy.assignedProjects, value: data.assignedToYou ?? data.counts.total, href: "/projects" },
      { id: "due", label: copy.due, value: milestones ? milestones.dueWithin14Days : null, href: "/projects", unavailableReason: copy.milestonesUnavailable },
      { id: "overdue", label: copy.overdue, value: milestones ? milestones.overdue : null, href: "/projects", helperText: copy.plannedMeaning, unavailableReason: copy.milestonesUnavailable },
      { id: "reported", label: copy.reportedOpen, value: data.physical.reportedAt100StillNotCompleted, href: "/projects", helperText: copy.physicalMeaning },
    ],
    queue: milestoneQueue(data, copy).slice(0, QUEUE_LIMIT),
    queueNote: copy.submissionsUnavailable,
    queueViewAllHref: "/projects",
    mainTitle: copy.statusChart,
    mainRows: projectStatusRows(data, copy),
    activityTitle: copy.recent,
    activity: recentProjectsActivity(data, copy),
    isEmpty: data.counts.total === 0 && data.recentProjects.length === 0,
  };
}

export function useContractorDashboard(locale: AuthLocale): RoleDashboardState {
  const epoch = useAuthEpoch();
  const hasToken = useHasToken();
  const copy = getDashboardCopy(locale);
  const dashboard = useQuery({ queryKey: ["projects", "dashboard", epoch], queryFn: fetchProjectDashboard, enabled: hasToken, retry: false });
  return roleState(dashboard, hasToken, (data) => mapContractorDashboard(data, copy));
}
