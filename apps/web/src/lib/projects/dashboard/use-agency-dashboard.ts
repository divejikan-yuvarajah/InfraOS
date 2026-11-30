"use client";

import { useQuery } from "@tanstack/react-query";

import type { AuthLocale } from "@/lib/auth/types";
import { fetchProjectDashboard } from "@/lib/projects/dashboard-api";
import { getDashboardCopy, type DashboardCopy } from "@/lib/projects/dashboard-messages";
import type { DashboardPayload } from "@/lib/projects/dashboard-view";
import { fetchRecords, fetchRecordSummary } from "@/lib/roadsync/conflict-records-api";
import type { RecordRow, RecordSummary } from "@/lib/roadsync/conflict-records";
import { fetchHubSummary } from "@/lib/roadsync/coordination-api";
import type { HubSummary } from "@/lib/roadsync/coordination";
import { fetchWorkRequests } from "@/lib/roadsync/api";
import type { WorkRequestListData } from "@/lib/roadsync/work-requests-view";

import {
  conflictQueue,
  joinNotes,
  milestoneQueue,
  prettyStatus,
  scopeLine,
} from "./queue-builders";
import {
  QUEUE_LIMIT,
  barWidth,
  roleState,
  useAuthEpoch,
  useHasToken,
  type RoleDashboardModel,
  type RoleDashboardState,
} from "./role-model";

export type AgencyDashboardInput = {
  data: DashboardPayload;
  conflictSummary?: RecordSummary | undefined;
  conflictRecords?: readonly RecordRow[];
  coordSummary?: HubSummary | undefined;
  workRequests?: WorkRequestListData | undefined;
  agencyId?: string;
};

/** Agency officer view. Agency scope comes from the server responses; nothing is filtered on the client for security. */
export function mapAgencyDashboard(
  input: AgencyDashboardInput,
  copy: DashboardCopy,
): RoleDashboardModel {
  const { data, conflictSummary, coordSummary, workRequests } = input;
  const conflicts = conflictQueue(input.conflictRecords ?? [], copy);

  const drafts = (workRequests?.workRequests ?? [])
    .filter((w) => w.status === "DRAFT")
    .map((w) => ({
      id: `wr-${w.id}`,
      title: w.referenceNo ?? w.projectTitle ?? copy.workRequestsLabel,
      context: w.projectTitle ?? undefined,
      statusLabel: copy.kindDraft,
      statusVariant: "info" as const,
      dueDate: w.plannedStart,
      href: `/roadsync/work-requests/${w.id}`,
    }));

  const queue = [...milestoneQueue(data, copy, ["overdue"]), ...conflicts, ...drafts];
  const sourcesMissing = !data.milestones || !conflictSummary || !workRequests;

  const byStatus = Object.entries(workRequests?.counts.byStatus ?? {}).filter(([, n]) => n > 0);
  const max = Math.max(1, ...byStatus.map(([, n]) => n));

  return {
    eyebrow: scopeLine(copy, data.scope, input.agencyId),
    asOf: data.asOf,
    badge: { variant: "neutral", label: copy.storedRecords },
    kpis: [
      { id: "ack", label: copy.conflictsAwaitingAck, value: conflictSummary?.needsMyAck ?? null, href: "/roadsync/conflicts", unavailableReason: copy.conflictsUnavailable },
      { id: "coord", label: copy.coordinationNeedsResponse, value: coordSummary?.needsMyResponse ?? null, href: "/roadsync/coordination", unavailableReason: copy.unavailable },
      { id: "wr", label: copy.workRequestsLabel, value: workRequests?.total ?? null, href: "/roadsync/work-requests", unavailableReason: copy.unavailable },
      { id: "due", label: copy.due, value: data.milestones?.dueWithin14Days ?? null, href: "/projects", unavailableReason: copy.milestonesUnavailable },
    ],
    queue: queue.slice(0, QUEUE_LIMIT),
    queueNote: joinNotes(sourcesMissing && copy.attentionUnavailable, conflicts.length > 0 && copy.latestNote),
    queueViewAllHref: "/roadsync/work-requests",
    mainTitle: copy.workPipeline,
    mainRows: byStatus.map(([status, n]) => ({
      id: status,
      label: prettyStatus(status),
      value: n,
      width: barWidth(n, max),
      href: "/roadsync/work-requests",
    })),
    mainUnavailable: workRequests ? undefined : copy.unavailable,
    activityTitle: copy.workRequestsLabel,
    activity: (workRequests?.workRequests ?? []).map((w) => ({
      id: w.id,
      title: w.referenceNo ?? w.projectTitle ?? copy.workRequestsLabel,
      context: w.projectTitle ?? undefined,
      statusLabel: prettyStatus(w.status),
      statusVariant: "neutral" as const,
      time: w.updatedAt,
      href: `/roadsync/work-requests/${w.id}`,
    })),
    isEmpty: data.counts.total === 0 && data.recentProjects.length === 0 && (!workRequests || workRequests.total === 0),
  };
}

/** Same query keys as the old agency view and the shell, so the cache is shared. */
export function useAgencyDashboard(locale: AuthLocale, agencyId?: string): RoleDashboardState {
  const epoch = useAuthEpoch();
  const hasToken = useHasToken();
  const copy = getDashboardCopy(locale);

  const dashboard = useQuery({ queryKey: ["projects", "dashboard", epoch], queryFn: fetchProjectDashboard, enabled: hasToken, retry: false });
  const summary = useQuery({ queryKey: ["roadsync", "conflicts-summary", epoch], queryFn: fetchRecordSummary, enabled: hasToken, staleTime: 30_000, retry: false });
  const top = useQuery({ queryKey: ["roadsync", "conflicts-top", epoch], queryFn: () => fetchRecords("page=1&limit=3"), enabled: hasToken, staleTime: 30_000, retry: false });
  const coord = useQuery({ queryKey: ["roadsync", "coordination-summary", epoch], queryFn: fetchHubSummary, enabled: hasToken, staleTime: 30_000, retry: false });
  const wr = useQuery({ queryKey: ["roadsync", "work-requests", "agency-officer", epoch], queryFn: () => fetchWorkRequests("page=1&limit=6"), enabled: hasToken, staleTime: 30_000, retry: false });

  return roleState(dashboard, hasToken, (data) =>
    mapAgencyDashboard(
      {
        data,
        conflictSummary: summary.data,
        conflictRecords: top.data?.items ?? [],
        coordSummary: coord.data,
        workRequests: wr.data,
        agencyId,
      },
      copy,
    ),
  );
}
