"use client";

import { useSyncExternalStore } from "react";

import {
  getAuthEpoch,
  getMemoryAccessToken,
  getMemorySession,
  subscribeAuth,
} from "@/lib/auth/state";
import { classifyEditError } from "@/lib/projects/edit-outcome";

export type RoleVariant = "danger" | "warning" | "info" | "neutral" | "success";

export type RoleKpi = {
  id: string;
  label: string;
  /** null = the source is unavailable. Shown as an unavailable state, never as 0. */
  value: number | string | null;
  href: string;
  helperText?: string;
  unavailableReason?: string;
};

export type RoleQueueItem = {
  id: string;
  title: string;
  context?: string;
  statusLabel: string;
  statusVariant: RoleVariant;
  dueDate?: string | null;
  href: string;
};

/** Main panel row. With `width` it renders as a bar, otherwise as a label and value. */
export type RoleRow = {
  id: string;
  label: string;
  value: number | string | null;
  width?: number;
  href?: string;
  badge?: { variant: RoleVariant; label: string };
  unavailableText?: string;
};

export type RoleActivityItem = {
  id: string;
  title: string;
  context?: string;
  statusLabel?: string;
  statusVariant?: RoleVariant;
  time?: string | null;
  href: string;
};

export type RoleDashboardModel = {
  /** Scope line, for example "Agency read scope". */
  eyebrow: string;
  asOf: string | null;
  badge: { variant: RoleVariant; label: string };
  kpis: RoleKpi[];
  queue: RoleQueueItem[];
  queueUnavailable?: string;
  queueNote?: string;
  queueViewAllHref?: string;
  mainTitle: string;
  mainRows: RoleRow[];
  mainUnavailable?: string;
  activityTitle: string;
  activity: RoleActivityItem[];
  isEmpty: boolean;
};

export type RoleDashboardState =
  | { status: "loading" }
  | { status: "forbidden" }
  | { status: "error"; onRetry?: () => void }
  | {
      status: "ready";
      model: RoleDashboardModel;
      updatedAt: number | null;
      stale: boolean;
    };

export const QUEUE_LIMIT = 8;

export function barWidth(count: number, max: number): number {
  return Math.round((count / Math.max(1, max)) * 100);
}

export function useAuthEpoch(): number {
  return useSyncExternalStore(subscribeAuth, getAuthEpoch, () => 0);
}

export function useHasToken(): boolean {
  return useSyncExternalStore(
    subscribeAuth,
    () => Boolean(getMemoryAccessToken()),
    () => false,
  );
}

export function useSessionAgencyId(): string {
  return useSyncExternalStore(
    subscribeAuth,
    () => getMemorySession()?.user?.agencyId ?? "",
    () => "",
  );
}

type PrimaryQuery<T> = {
  data: T | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  dataUpdatedAt: number;
  refetch: () => unknown;
};

/** Loading, forbidden, error or ready (with stale flag) from the one primary query. */
export function roleState<T>(
  q: PrimaryQuery<T>,
  hasToken: boolean,
  build: (data: T) => RoleDashboardModel,
): RoleDashboardState {
  if (!hasToken || (q.isPending && !q.data)) return { status: "loading" };
  if (!q.data) {
    if (classifyEditError(q.error) === "denied") return { status: "forbidden" };
    return { status: "error", onRetry: () => void q.refetch() };
  }
  return {
    status: "ready",
    model: build(q.data),
    updatedAt: q.dataUpdatedAt || null,
    stale: q.isError,
  };
}
