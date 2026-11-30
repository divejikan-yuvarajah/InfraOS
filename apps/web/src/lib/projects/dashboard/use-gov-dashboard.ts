"use client";

import { useQuery } from "@tanstack/react-query";

import type { AuthLocale } from "@/lib/auth/types";
import { fetchProjectDashboard } from "@/lib/projects/dashboard-api";
import { getDashboardCopy, type DashboardCopy } from "@/lib/projects/dashboard-messages";
import type { DashboardPayload } from "@/lib/projects/dashboard-view";
import { formatLkrMinor } from "@/lib/projects/format-lkr";
import { fetchRecords, fetchRecordSummary } from "@/lib/roadsync/conflict-records-api";
import type { RecordRow, RecordSummary } from "@/lib/roadsync/conflict-records";

import {
  joinNotes,
  projectStatusRows,
  recentProjectsActivity,
  scopeLine,
  severeConflictQueue,
} from "./queue-builders";
import {
  QUEUE_LIMIT,
  roleState,
  useAuthEpoch,
  useHasToken,
  type RoleDashboardModel,
  type RoleDashboardState,
} from "./role-model";

export type GovDashboardInput = {
  data: DashboardPayload;
  conflictSummary?: RecordSummary | undefined;
  conflictRecords?: readonly RecordRow[];
};

/** National view. Expenditure is the stored PAID total and is always provisional; withheld or missing stays unavailable. */
export function mapGovDashboard(
  input: GovDashboardInput,
  copy: DashboardCopy,
  locale: AuthLocale,
): RoleDashboardModel {
  const { data, conflictSummary } = input;
  const severe = severeConflictQueue(input.conflictRecords ?? [], copy);
  const reviewItems = (data.reviews?.items ?? []).map((r) => ({
    id: `review-${r.id}`,
    title: r.title,
    context: r.projectCode,
    statusLabel: copy.kindReview,
    statusVariant: "info" as const,
    dueDate: null,
    href: `/projects/${r.id}/review`,
  }));
  const financeReason =
    data.coverage.finance === "withheld" ? copy.financeUnavailable : copy.financeSourceDown;

  return {
    eyebrow: scopeLine(copy, data.scope),
    asOf: data.asOf,
    badge: { variant: "neutral", label: copy.storedRecords },
    kpis: [
      { id: "approvals", label: copy.reviews, value: data.reviews ? data.reviews.pending : null, href: "/projects/reviews", unavailableReason: copy.reviewsUnavailable },
      { id: "risk", label: copy.criticalConflicts, value: conflictSummary ? conflictSummary.criticalHigh : null, href: "/roadsync/conflicts", unavailableReason: copy.conflictsUnavailable },
      { id: "delayed", label: copy.delayed, value: data.counts.delayed, href: "/projects?status=DELAYED" },
      {
        id: "paid",
        label: `${copy.paidAmount} (${copy.provisional})`,
        value: data.finance ? formatLkrMinor(data.finance.storedPaidAmountMinor, locale) : null,
        href: "/finance",
        helperText: data.finance ? copy.paidMeaning : undefined,
        unavailableReason: financeReason,
      },
    ],
    queue: [...reviewItems, ...severe].slice(0, QUEUE_LIMIT),
    queueNote: joinNotes(
      (!data.reviews || !conflictSummary) && copy.attentionUnavailable,
      severe.length > 0 && copy.latestNote,
    ),
    queueViewAllHref: "/projects/reviews",
    mainTitle: copy.nationalStatus,
    mainRows: projectStatusRows(data, copy),
    activityTitle: copy.recent,
    activity: recentProjectsActivity(data, copy),
    isEmpty: data.counts.total === 0 && data.recentProjects.length === 0,
  };
}

export function useGovDashboard(locale: AuthLocale): RoleDashboardState {
  const epoch = useAuthEpoch();
  const hasToken = useHasToken();
  const copy = getDashboardCopy(locale);

  const dashboard = useQuery({ queryKey: ["projects", "dashboard", epoch], queryFn: fetchProjectDashboard, enabled: hasToken, retry: false });
  const summary = useQuery({ queryKey: ["roadsync", "conflicts-summary", epoch], queryFn: fetchRecordSummary, enabled: hasToken, staleTime: 30_000, retry: false });
  const top = useQuery({ queryKey: ["roadsync", "conflicts-top", epoch], queryFn: () => fetchRecords("page=1&limit=3"), enabled: hasToken, staleTime: 30_000, retry: false });

  return roleState(dashboard, hasToken, (data) =>
    mapGovDashboard(
      { data, conflictSummary: summary.data, conflictRecords: top.data?.items ?? [] },
      copy,
      locale,
    ),
  );
}
