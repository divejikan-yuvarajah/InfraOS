"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { ROLE_LABELS } from "@/components/auth/workspace-nav";
import { logoutWithAuthClient } from "@/lib/auth/client";
import {
  getAuthEpoch,
  getMemoryAccessToken,
  getMemorySession,
  subscribeAuth,
} from "@/lib/auth/state";
import { useWorkspaceLocale } from "@/lib/i18n/workspace-locale";
import { fetchNotices, fetchUnreadCount } from "@/lib/projects/notice-api";
import { noticeHref } from "@/lib/projects/notice-view";
import { fetchRecordSummary } from "@/lib/roadsync/conflict-records-api";
import { fetchHubSummary } from "@/lib/roadsync/coordination-api";

import type { AppShellPreviewOverride } from "./app-shell";
import type { NotificationPreviewItem } from "./notifications-bell";
import { SHELL_COPY } from "./shell-copy";

const RAIL_STORAGE_KEY = "infraos:rail-collapsed:v1";

function useAuthPart(read: () => string): string {
  return useSyncExternalStore(subscribeAuth, read, () => "");
}

/**
 * Auth identity, badge counts, notifications, rail-collapse and sign-out for the shell.
 * Counts come from the same real API sources as before; in preview they come from the override.
 * Unavailable data stays 0 / empty (nothing is rendered for it).
 */
export function useShellState(
  previewOverride: AppShellPreviewOverride | undefined,
  scopeLabel: string | undefined,
  notifOpen: boolean,
) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [storedLocale, setStoredLocale] = useWorkspaceLocale();
  const [loggingOut, setLoggingOut] = useState(false);
  const [localCollapsed, setLocalCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(RAIL_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });

  const isPreview = Boolean(previewOverride);
  const locale = previewOverride?.locale ?? storedLocale;
  const setLocale = previewOverride?.onLocaleChange ?? setStoredLocale;
  const collapsed = previewOverride?.collapsed ?? localCollapsed;

  const toggleCollapse = () => {
    if (previewOverride?.onToggleCollapse) {
      previewOverride.onToggleCollapse();
      return;
    }
    setLocalCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(RAIL_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // "[" toggles the rail (parity with the previous shell), ignored while typing.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "[" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.tagName === "SELECT" ||
          t.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      toggleCollapse();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const authDisplayName = useAuthPart(() => {
    const u = getMemorySession()?.user;
    if (!u) return "";
    return u.displayName || `${u.firstName} ${u.lastName}`.trim() || u.email;
  });
  const authRole = useAuthPart(() => getMemorySession()?.user?.roleKey ?? "");
  const authAgency = useAuthPart(() => getMemorySession()?.user?.agencyId ?? "");
  const epoch = useSyncExternalStore(subscribeAuth, getAuthEpoch, () => 0);
  const hasToken = useSyncExternalStore(
    subscribeAuth,
    () => Boolean(getMemoryAccessToken()),
    () => false,
  );

  const role = previewOverride?.role ?? authRole;
  const displayName = previewOverride?.displayName ?? authDisplayName;
  const roleLabel = ROLE_LABELS[role] ?? role;
  const copy = SHELL_COPY[locale];
  const live = !isPreview && hasToken;

  const unreadQuery = useQuery({
    queryKey: ["notifications", "unread-count", epoch],
    queryFn: fetchUnreadCount,
    enabled: live,
    staleTime: 30_000,
  });
  const noticesQuery = useQuery({
    queryKey: ["projects", "notices-popover", epoch],
    queryFn: () => fetchNotices("all"),
    enabled: live && notifOpen,
    staleTime: 30_000,
  });
  const conflictQuery = useQuery({
    queryKey: ["roadsync", "conflicts-summary", epoch],
    queryFn: fetchRecordSummary,
    enabled: live,
    staleTime: 30_000,
  });
  const coordQuery = useQuery({
    queryKey: ["roadsync", "coordination-summary", epoch],
    queryFn: fetchHubSummary,
    enabled: live,
    staleTime: 30_000,
  });

  const unreadCount = previewOverride?.unreadCount ?? unreadQuery.data ?? 0;
  const conflictCount =
    previewOverride?.conflictCount ?? conflictQuery.data?.needsMyAck ?? 0;
  const coordinationCount =
    previewOverride?.coordinationCount ??
    (coordQuery.data?.needsMyResponse ?? 0) + (coordQuery.data?.escalated ?? 0);

  const notifications: readonly NotificationPreviewItem[] =
    previewOverride?.notifications ??
    (noticesQuery.data?.notices ?? []).map((item) => ({
      id: item.id,
      href: noticeHref(item) || "/notifications",
      title: item.project?.title || item.titleKey,
      type: item.type,
      createdAt: item.createdAt,
      isRead: item.isRead,
    }));

  const isRawObjectId = /^[0-9a-f]{24}$/i.test(authAgency);
  const readableAgency =
    previewOverride?.agencyDisplay ??
    (role === "SUPER_ADMIN"
      ? copy.allAgencies
      : authAgency && !isRawObjectId
        ? authAgency
        : role
          ? copy.agencyScope
          : copy.allAgencies);
  const effectiveScope = scopeLabel || readableAgency;

  const signOut = async () => {
    if (isPreview) return;
    setLoggingOut(true);
    try {
      await logoutWithAuthClient();
      queryClient.clear();
    } finally {
      router.replace("/login");
    }
  };

  return {
    isPreview,
    locale,
    setLocale,
    collapsed,
    toggleCollapse,
    role,
    displayName,
    roleLabel: roleLabel || "Staff",
    copy,
    epoch,
    hasToken,
    unreadCount,
    badgeCounts: {
      conflicts: conflictCount,
      coordination: coordinationCount,
      notifications: unreadCount,
    },
    notifications,
    effectiveScope,
    loggingOut,
    signOut,
  };
}
