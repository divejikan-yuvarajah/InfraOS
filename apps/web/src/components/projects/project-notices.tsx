"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  AlertTriangleIcon,
  ArchiveIcon,
  BadgeCheckIcon,
  CheckCheckIcon,
  CheckIcon,
  ClipboardCheckIcon,
  ExternalLinkIcon,
  HandshakeIcon,
  MailIcon,
  RefreshCwIcon,
  ServerIcon,
  SlidersHorizontalIcon,
  type LucideIcon,
} from "lucide-react";

import { Section } from "@/components/common/section";
import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import type { StatusBadgeVariant } from "@/lib/design/semantic-colors";
import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { ROLE_LABELS } from "@/components/auth/workspace-nav";
import { getAuthEpoch, getMemoryAccessToken, getMemorySession, subscribeAuth } from "@/lib/auth/state";
import type { AuthLocale } from "@/lib/auth/types";
import { useWorkspaceLocale } from "@/lib/i18n/workspace-locale";
import { classifyEditError } from "@/lib/projects/edit-outcome";
import {
  archiveNotice,
  fetchNotices,
  fetchUnreadCount,
  markAllNoticesRead,
  setNoticeRead,
} from "@/lib/projects/notice-api";
import { getNoticeCopy, noticeTitle } from "@/lib/projects/notice-messages";
import { noticeHref, type NoticeItem } from "@/lib/projects/notice-view";

type ReadTab = "all" | "unread" | "read";
type TypeFilter = "ALL" | "CONFLICTS" | "APPROVALS" | "MILESTONES";

function formatWhen(iso: string, locale: AuthLocale): string {
  try {
    return new Intl.DateTimeFormat(
      locale === "si" ? "si-LK" : locale === "ta" ? "ta-LK" : "en-LK",
      {
        dateStyle: "medium",
        timeStyle: "short",
      },
    ).format(new Date(iso));
  } catch {
    return iso;
  }
}

function classifyNoticeCategory(item: NoticeItem): {
  category: TypeFilter;
  variant: StatusBadgeVariant;
  Icon: LucideIcon;
  badgeLabel: string;
} {
  if (item.type === "CONFLICT") {
    return { category: "CONFLICTS", variant: "danger", Icon: AlertTriangleIcon, badgeLabel: "Spatial Conflict" };
  }
  if (item.type === "MILESTONE") {
    return { category: "MILESTONES", variant: "success", Icon: BadgeCheckIcon, badgeLabel: "Milestone" };
  }
  if (item.type === "APPROVAL" || item.type === "COORDINATION") {
    return {
      category: "APPROVALS",
      variant: "info",
      Icon: item.type === "COORDINATION" ? HandshakeIcon : ClipboardCheckIcon,
      badgeLabel: item.type === "COORDINATION" ? "Coordination" : "Approval / Review",
    };
  }
  return { category: "MILESTONES", variant: "neutral", Icon: ServerIcon, badgeLabel: "System" };
}

export function ProjectNotices() {
  const [locale] = useWorkspaceLocale();
  const copy = getNoticeCopy(locale);
  const qc = useQueryClient();
  const [readTab, setReadTab] = useState<ReadTab>("all");
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [markingAll, setMarkingAll] = useState(false);

  const epoch = useSyncExternalStore(subscribeAuth, getAuthEpoch, () => 0);
  const hasToken = useSyncExternalStore(
    subscribeAuth,
    () => Boolean(getMemoryAccessToken()),
    () => false,
  );
  const role = useSyncExternalStore(
    subscribeAuth,
    () => getMemorySession()?.user?.roleKey ?? "",
    () => "",
  );
  const agency = useSyncExternalStore(
    subscribeAuth,
    () => getMemorySession()?.user?.agencyId ?? "",
    () => "",
  );

  const query = useQuery({
    queryKey: ["notifications", "list", epoch, readTab, cursor ?? ""],
    queryFn: () => fetchNotices(readTab, cursor),
    enabled: hasToken,
    retry: false,
  });

  const unreadCountQuery = useQuery({
    queryKey: ["notifications", "unread-count", epoch],
    queryFn: fetchUnreadCount,
    enabled: hasToken,
    staleTime: 15_000,
  });

  const toggle = useMutation({
    mutationFn: ({ id, isRead }: { id: string; isRead: boolean }) =>
      setNoticeRead(id, isRead),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const allItems = useMemo(
    () => query.data?.notices ?? [],
    [query.data?.notices],
  );
  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      if (typeFilter !== "ALL") {
        const meta = classifyNoticeCategory(item);
        if (meta.category !== typeFilter) return false;
      }
      return true;
    });
  }, [allItems, typeFilter]);

  const unreadTotal =
    unreadCountQuery.data ?? query.data?.unreadCount ?? allItems.filter((i) => !i.isRead).length;

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await markAllNoticesRead();
      await qc.invalidateQueries({ queryKey: ["notifications"] });
      await qc.invalidateQueries({ queryKey: ["projects", "notices-popover"] });
    } finally {
      setMarkingAll(false);
    }
  };

  const archiveMut = useMutation({
    mutationFn: (id: string) => archiveNotice(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      void qc.invalidateQueries({ queryKey: ["projects", "notices-popover"] });
    },
  });

  const tabClass = (active: boolean) =>
    `type-label flex items-center gap-2 rounded px-3 py-1.5 ${
      active ? "bg-surface text-text" : "text-text-secondary hover:text-text"
    }`;
  const outlineBtn =
    "type-label inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted disabled:opacity-50";

  return (
    <StaffWorkspaceShell
      title={copy.title}
      subtitle={copy.description}
      section="Personal Workspace"
      breadcrumbs={[{ label: copy.title }]}
      scopeLabel={agency || undefined}
      actions={
        <>
          <button
            type="button"
            disabled={markingAll || unreadTotal === 0}
            onClick={() => void handleMarkAllRead()}
            className={outlineBtn}
          >
            <CheckCheckIcon className="size-4" aria-hidden="true" />
            <span>{markingAll ? "Marking…" : "Mark all as read"}</span>
          </button>
          <Link href="/settings" className={outlineBtn}>
            <SlidersHorizontalIcon className="size-4" aria-hidden="true" />
            <span>Notification Settings</span>
          </Link>
        </>
      }
    >
      <div className="mx-auto max-w-[1440px] space-y-6 pb-12">
        <div className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:items-center">
          <div
            className="flex items-center gap-1 self-start rounded-md border border-border bg-surface-muted p-1"
            role="tablist"
            aria-label={copy.title}
          >
            <button
              type="button"
              role="tab"
              aria-selected={readTab === "all"}
              onClick={() => {
                setReadTab("all");
                setCursor(undefined);
              }}
              className={tabClass(readTab === "all")}
            >
              <span>{copy.all}</span>
              <span className="tabular-nums text-text-muted">{allItems.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={readTab === "unread"}
              onClick={() => {
                setReadTab("unread");
                setCursor(undefined);
              }}
              className={tabClass(readTab === "unread")}
            >
              <span>{copy.unread}</span>
              <span className="tabular-nums text-text-muted">{unreadTotal}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={readTab === "read"}
              onClick={() => {
                setReadTab("read");
                setCursor(undefined);
              }}
              className={tabClass(readTab === "read")}
            >
              {copy.read}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "ALL", label: "All Types" },
                { id: "CONFLICTS", label: "Conflicts" },
                { id: "APPROVALS", label: "Approvals & Coordination" },
                { id: "MILESTONES", label: "Milestones & System" },
              ] as const
            ).map((f) => {
              const active = typeFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTypeFilter(f.id)}
                  className={`type-label rounded-md px-3 py-1.5 ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-surface text-text-secondary hover:bg-surface-muted"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <Section title={`Notifications (${filteredItems.length})`}>
              {!hasToken || query.isPending ? (
                <LoadingState variant="section" label={copy.loading} />
              ) : query.isError ? (
                <ErrorState
                  title={classifyEditError(query.error) === "denied" ? copy.forbidden : copy.unavailable}
                  onRetry={() => void query.refetch()}
                />
              ) : filteredItems.length === 0 ? (
                <EmptyState
                  title="You're all caught up"
                  description={copy.empty}
                  action={
                    readTab !== "all" || typeFilter !== "ALL" ? (
                      <button
                        type="button"
                        onClick={() => {
                          setReadTab("all");
                          setTypeFilter("ALL");
                          setCursor(undefined);
                        }}
                        className={outlineBtn}
                      >
                        Show All Notifications
                      </button>
                    ) : null
                  }
                />
              ) : (
                <div className="space-y-3">
                  {filteredItems.map((n) => {
                    const meta = classifyNoticeCategory(n);
                    const unread = !n.isRead;
                    const targetHref = noticeHref(n);
                    const Icon = meta.Icon;

                    return (
                      <article
                        key={n.id}
                        className={`rounded-lg border bg-surface p-4 ${
                          unread ? "border-border-strong" : "border-border"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-surface-muted text-text-secondary">
                            <Icon className="size-5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge variant={meta.variant} label={meta.badgeLabel} size="sm" />
                              {n.project ? (
                                <span className="text-sm text-text-secondary">{n.project.projectCode}</span>
                              ) : null}
                              {unread ? <StatusBadge variant="info" label={copy.unread} size="sm" /> : null}
                              <span className="text-sm tabular-nums text-text-muted sm:ml-auto">
                                {formatWhen(n.createdAt, locale)}
                              </span>
                            </div>

                            <h3 className="type-card-title text-text">{noticeTitle(copy, n.titleKey)}</h3>

                            {n.project ? (
                              <p className="text-sm text-text-secondary">
                                Project: <strong className="font-semibold text-text">{n.project.title}</strong> (
                                {n.project.projectCode})
                              </p>
                            ) : null}

                            <div className="flex flex-wrap items-center gap-2 pt-2">
                              {targetHref ? (
                                <Link
                                  href={targetHref}
                                  className="type-label inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-primary-foreground"
                                >
                                  <ExternalLinkIcon className="size-4" aria-hidden="true" />
                                  <span>
                                    {n.project ? `${copy.openProject}: ${n.project.projectCode}` : "Open Record"}
                                  </span>
                                </Link>
                              ) : null}
                              <button
                                type="button"
                                disabled={toggle.isPending}
                                onClick={() => toggle.mutate({ id: n.id, isRead: !n.isRead })}
                                className={outlineBtn}
                              >
                                {n.isRead ? (
                                  <MailIcon className="size-4" aria-hidden="true" />
                                ) : (
                                  <CheckIcon className="size-4" aria-hidden="true" />
                                )}
                                <span>{n.isRead ? copy.markUnread : copy.markRead}</span>
                              </button>
                              <button
                                type="button"
                                disabled={archiveMut.isPending}
                                onClick={() => archiveMut.mutate(n.id)}
                                className={outlineBtn}
                              >
                                <ArchiveIcon className="size-4" aria-hidden="true" />
                                <span>Archive</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </Section>

            {query.data?.nextCursor ? (
              <div className="flex items-center justify-center rounded-lg border border-border bg-surface p-4">
                <button
                  type="button"
                  onClick={() => setCursor(query.data?.nextCursor ?? undefined)}
                  className={outlineBtn}
                >
                  {copy.loadMore}
                </button>
              </div>
            ) : null}
          </div>

          <div className="space-y-4 lg:col-span-4">
            <Section title="Queue status">
              <div className="space-y-3 rounded-lg border border-border bg-surface p-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-text-secondary">{copy.unread}</span>
                  <StatusBadge
                    variant={unreadTotal === 0 ? "success" : "info"}
                    label={unreadTotal === 0 ? "Inbox zero" : `${unreadTotal} unread`}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-text-secondary">
                  <span>Scope: {agency || ROLE_LABELS[role] || "Staff"}</span>
                  <Link href="/inframap" className="type-label text-link hover:underline">
                    Open InfraMap
                  </Link>
                </div>
                <button type="button" onClick={() => void query.refetch()} className={outlineBtn}>
                  <RefreshCwIcon className="size-4" aria-hidden="true" />
                  <span>Refresh</span>
                </button>
              </div>
            </Section>
          </div>
        </div>
      </div>
    </StaffWorkspaceShell>
  );
}
