"use client";

import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  getAuthEpoch,
  getMemoryAccessToken,
  subscribeAuth,
} from "@/lib/auth/state";
import { fetchProjectDashboard } from "@/lib/projects/dashboard-api";
import {
  statusRows,
  type DashboardPayload,
  type DashboardStatus,
} from "@/lib/projects/dashboard-view";
import { classifyEditError } from "@/lib/projects/edit-outcome";
import { fetchRecords, fetchRecordSummary } from "@/lib/roadsync/conflict-records-api";
import type { RecordRow, RecordSummary } from "@/lib/roadsync/conflict-records";

export type PmKpiId = "milestonesDue" | "overdue" | "reviews" | "risk";
export type PmKpi = { id: PmKpiId; value: number | null; href: string };

export type PmQueueKind = "overdue" | "due" | "review" | "conflict";
export type PmQueueItem = {
  id: string;
  kind: PmQueueKind;
  title: string;
  context: string;
  statusLabel: string;
  statusVariant: "danger" | "warning" | "info" | "neutral";
  dueDate: string | null;
  href: string;
};

export type PmStatusBar = {
  status: DashboardStatus;
  count: number;
  width: number;
  href: string;
};

export type PmRecentProject = {
  id: string;
  title: string;
  code: string;
  status: string;
  updatedAt: string;
  href: string;
};

export type PmDashboardModel = {
  asOf: string;
  scope: DashboardPayload["scope"];
  kpis: PmKpi[];
  queue: PmQueueItem[];
  queueTotal: number;
  statusBars: PmStatusBar[];
  recent: PmRecentProject[];
  total: number;
  isEmpty: boolean;
  /** True when milestones, reviews or conflicts were unavailable for this sign-in. */
  partial: boolean;
};

const QUEUE_LIMIT = 8;
const CLOSED_CONFLICT = new Set(["resolved", "dismissed", "auto_closed", "withdrawn"]);

function bandVariant(band: string): PmQueueItem["statusVariant"] {
  if (band === "critical" || band === "high") return "danger";
  if (band === "medium") return "warning";
  return "neutral";
}

/** Pure mapping from existing dashboard data to the PM view. Never invents a figure: missing sources stay null. */
export function mapPmDashboard(input: {
  data: DashboardPayload;
  conflictSummary?: RecordSummary | undefined;
  conflictRecords?: readonly RecordRow[];
}): PmDashboardModel {
  const { data, conflictSummary } = input;
  const milestones = data.milestones;
  const reviews = data.reviews;

  const firstOverdue = milestones?.items.find((i) => i.classification === "overdue");
  const firstDue = milestones?.items.find((i) => i.classification === "due");

  const kpis: PmKpi[] = [
    {
      id: "milestonesDue",
      value: milestones ? milestones.dueWithin14Days : null,
      href: firstDue ? `/projects/${firstDue.projectId}/milestones` : "/projects",
    },
    {
      id: "overdue",
      value: milestones ? milestones.overdue : null,
      href: firstOverdue ? `/projects/${firstOverdue.projectId}/milestones` : "/projects",
    },
    {
      id: "reviews",
      value: reviews ? reviews.pending : null,
      href: "/projects/reviews",
    },
    {
      id: "risk",
      value: conflictSummary ? conflictSummary.criticalHigh : null,
      href: "/roadsync/conflicts",
    },
  ];

  const queue: PmQueueItem[] = [];

  const sortedMilestones = [...(milestones?.items ?? [])].sort((a, b) =>
    a.plannedEnd.localeCompare(b.plannedEnd),
  );
  for (const kind of ["overdue", "due"] as const) {
    for (const m of sortedMilestones.filter((i) => i.classification === kind)) {
      queue.push({
        id: `milestone-${m.id}`,
        kind,
        title: m.title,
        context: `${m.projectCode} · ${m.projectTitle}`,
        statusLabel: kind,
        statusVariant: kind === "overdue" ? "danger" : "warning",
        dueDate: m.plannedEnd,
        href: `/projects/${m.projectId}/milestones`,
      });
    }
  }

  for (const r of reviews?.items ?? []) {
    queue.push({
      id: `review-${r.id}`,
      kind: "review",
      title: r.title,
      context: r.projectCode,
      statusLabel: "review",
      statusVariant: "info",
      dueDate: null,
      href: `/projects/${r.id}/review`,
    });
  }

  for (const c of input.conflictRecords ?? []) {
    if (CLOSED_CONFLICT.has(c.status)) continue;
    if (c.myAgency?.ackStatus !== "pending") continue;
    queue.push({
      id: `conflict-${c.id}`,
      kind: "conflict",
      title: `${c.parties.a.title} / ${c.parties.b.title}`,
      context: c.conflictNo,
      statusLabel: c.severity.band,
      statusVariant: bandVariant(c.severity.band),
      dueDate: c.myAgency.ackDueAt,
      href: `/roadsync/conflicts/${c.id}`,
    });
  }

  const rows = statusRows(data).filter((r) => r.count > 0);

  return {
    asOf: data.asOf,
    scope: data.scope,
    kpis,
    queue: queue.slice(0, QUEUE_LIMIT),
    queueTotal: queue.length,
    statusBars: rows.map((r) => ({
      status: r.status,
      count: r.count,
      width: r.width,
      href: `/projects?status=${r.status}`,
    })),
    recent: data.recentProjects.map((p) => ({
      id: p.id,
      title: p.title,
      code: p.projectCode,
      status: p.status,
      updatedAt: p.updatedAt,
      href: `/projects/${p.id}`,
    })),
    total: data.counts.total,
    isEmpty: data.counts.total === 0 && data.recentProjects.length === 0,
    partial: !milestones || !reviews || !conflictSummary,
  };
}

export type PmDashboardState =
  | { status: "loading" }
  | { status: "forbidden" }
  | { status: "error"; onRetry?: () => void }
  | {
      status: "ready";
      model: PmDashboardModel;
      /** ms epoch of the last successful dashboard fetch, null when unknown. */
      updatedAt: number | null;
      /** True when a refresh failed and the figures shown are from the previous successful load. */
      stale: boolean;
    };

/** Same query keys as ProjectDashboard, so the cache is shared and no extra requests are made. */
export function usePmDashboard(): PmDashboardState {
  const epoch = useSyncExternalStore(subscribeAuth, getAuthEpoch, () => 0);
  const hasToken = useSyncExternalStore(
    subscribeAuth,
    () => Boolean(getMemoryAccessToken()),
    () => false,
  );

  const dashboard = useQuery({
    queryKey: ["projects", "dashboard", epoch],
    queryFn: fetchProjectDashboard,
    enabled: hasToken,
    retry: false,
  });
  const summary = useQuery({
    queryKey: ["roadsync", "conflicts-summary", epoch],
    queryFn: fetchRecordSummary,
    enabled: hasToken,
    staleTime: 30_000,
    retry: false,
  });
  const top = useQuery({
    queryKey: ["roadsync", "conflicts-top", epoch],
    queryFn: () => fetchRecords("page=1&limit=3"),
    enabled: hasToken,
    staleTime: 30_000,
    retry: false,
  });

  if (!hasToken || (dashboard.isPending && !dashboard.data)) return { status: "loading" };
  if (!dashboard.data) {
    if (classifyEditError(dashboard.error) === "denied") return { status: "forbidden" };
    return { status: "error", onRetry: () => void dashboard.refetch() };
  }
  return {
    status: "ready",
    model: mapPmDashboard({
      data: dashboard.data,
      conflictSummary: summary.data,
      conflictRecords: top.data?.items ?? [],
    }),
    updatedAt: dashboard.dataUpdatedAt || null,
    stale: dashboard.isError,
  };
}
