"use client";

import { useQuery } from "@tanstack/react-query";

import type { AuthLocale } from "@/lib/auth/types";
import { getDashboardCopy, type DashboardCopy } from "@/lib/projects/dashboard-messages";
import { fetchMyWork, fetchSummary } from "@/lib/inspections/api";
import type { InspectionRow, MyWork, Summary } from "@/lib/inspections/types";

import { prettyStatus } from "./queue-builders";
import {
  QUEUE_LIMIT,
  roleState,
  useAuthEpoch,
  useHasToken,
  type RoleDashboardModel,
  type RoleDashboardState,
  type RoleQueueItem,
  type RoleVariant,
} from "./role-model";

function title(r: InspectionRow): string {
  return r.projectTitle ?? r.projectCode ?? r.inspectionNo ?? r.id;
}

/** Inspector view. Reported progress (claimed) is shown next to verified progress and never merged. */
export function mapInspectorDashboard(
  my: MyWork,
  summary: Summary | undefined,
  copy: DashboardCopy,
): RoleDashboardModel {
  const seen = new Set<string>();
  const queue: RoleQueueItem[] = [];
  const add = (rows: readonly InspectionRow[], label: string, variant: RoleVariant) => {
    for (const r of rows) {
      if (seen.has(r.id)) continue;
      seen.add(r.id);
      queue.push({
        id: `inspection-${r.id}`,
        title: title(r),
        context: r.inspectionNo ?? undefined,
        statusLabel: label,
        statusVariant: variant,
        dueDate: r.inspectionDate,
        href: `/inspections/${r.id}`,
      });
    }
  };
  add(my.overdue, copy.insOverdue, "danger");
  add(my.revisions, copy.kindRevision, "warning");
  add(my.today, copy.insDueToday, "info");
  add(my.inProgress, copy.insInProgress, "info");

  const gaps = summary?.verificationGaps ?? [];

  return {
    eyebrow: copy.scopeAssigned,
    asOf: my.asOf,
    badge: { variant: "neutral", label: copy.storedRecords },
    kpis: [
      { id: "today", label: copy.insDueToday, value: my.today.length, href: "/inspections/my" },
      { id: "progress", label: copy.insInProgress, value: my.inProgress.length, href: "/inspections/my" },
      { id: "revisions", label: copy.insRevisions, value: my.revisions.length, href: "/inspections/my" },
      { id: "awaiting", label: copy.insAwaiting, value: summary ? summary.counts.awaitingReview : null, href: "/inspections", unavailableReason: copy.unavailable },
    ],
    queue: queue.slice(0, QUEUE_LIMIT),
    queueViewAllHref: "/inspections/my",
    mainTitle: copy.verificationGaps,
    mainRows: gaps.map((g) => ({
      id: g.inspectionId,
      label: g.projectTitle ?? g.projectCode ?? g.inspectionId,
      value: `${copy.reportedLabel} ${g.claimedPercent ?? "—"}% · ${copy.verifiedLabel} ${g.verifiedPercent}%`,
      href: `/inspections/${g.inspectionId}`,
    })),
    mainUnavailable: summary ? (gaps.length === 0 ? copy.attentionClear : undefined) : copy.unavailable,
    activityTitle: copy.recent,
    activity: my.recentDecisions.map((r) => ({
      id: r.id,
      title: title(r),
      context: r.inspectionNo ?? undefined,
      statusLabel: prettyStatus(r.status),
      statusVariant: "neutral" as const,
      time: r.inspectionDate,
      href: `/inspections/${r.id}`,
    })),
    isEmpty:
      my.today.length + my.upcoming.length + my.overdue.length + my.inProgress.length + my.revisions.length + my.recentDecisions.length === 0,
  };
}

export function useInspectorDashboard(locale: AuthLocale): RoleDashboardState {
  const epoch = useAuthEpoch();
  const hasToken = useHasToken();
  const copy = getDashboardCopy(locale);
  const my = useQuery({ queryKey: ["inspections", "my", "dashboard", epoch], queryFn: ({ signal }) => fetchMyWork(signal), enabled: hasToken, retry: false });
  const summary = useQuery({ queryKey: ["inspections", "summary", "dashboard", epoch], queryFn: ({ signal }) => fetchSummary({}, signal), enabled: hasToken, retry: false });
  return roleState(my, hasToken, (data) => mapInspectorDashboard(data, summary.data, copy));
}
