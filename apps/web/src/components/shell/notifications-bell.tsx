"use client";

import Link from "next/link";
import { ArrowRightIcon, BellIcon } from "lucide-react";
import { DropdownMenu } from "radix-ui";

import { StatusBadge } from "@/components/common/status-badge";
import type { ShellCopy } from "./shell-copy";

export type NotificationPreviewItem = {
  id: string;
  href: string;
  title: string;
  type: string;
  createdAt: string;
  isRead?: boolean;
};

export function NotificationsBell({
  unreadCount,
  open,
  onOpenChange,
  items,
  active,
  copy,
}: {
  unreadCount: number;
  open: boolean;
  onOpenChange: (next: boolean) => void;
  items: readonly NotificationPreviewItem[];
  active?: boolean;
  copy: ShellCopy;
}) {
  const triggerLabel =
    unreadCount > 0
      ? `${copy.notifications} (${unreadCount} ${copy.unreadLabel})`
      : copy.notifications;

  return (
    <DropdownMenu.Root open={open} onOpenChange={onOpenChange}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={triggerLabel}
          className={
            active || open
              ? "relative inline-flex size-10 sm:size-9 items-center justify-center rounded-md border border-border bg-surface-muted text-text transition-colors cursor-pointer shrink-0"
              : "relative inline-flex size-10 sm:size-9 items-center justify-center rounded-md border border-transparent text-text-secondary hover:bg-surface-muted hover:text-text transition-colors cursor-pointer shrink-0"
          }
        >
          <BellIcon aria-hidden="true" className="size-4.5" />
          {unreadCount > 0 ? (
            <span className="absolute -top-0.5 -right-0.5 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground tabular-nums">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          ) : null}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-[340px] max-w-[92vw] overflow-hidden rounded-lg border border-border bg-surface text-text shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="text-sm font-semibold text-text">
              {copy.notifications}
            </span>
            {unreadCount > 0 ? (
              <StatusBadge
                variant="info"
                size="sm"
                label={`${unreadCount} ${copy.unreadLabel}`}
              />
            ) : null}
          </div>

          <div className="max-h-[280px] overflow-y-auto divide-y divide-border">
            {items.length > 0 ? (
              items.slice(0, 4).map((item) => {
                const isUrgent =
                  item.type === "CONFLICT" || item.type === "COORDINATION";
                return (
                  <DropdownMenu.Item key={item.id} asChild>
                    <Link
                      href={item.href}
                      className="flex flex-col gap-1 px-4 py-3 hover:bg-surface-muted focus:bg-surface-muted outline-none transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-text truncate">
                          {item.title}
                        </span>
                        <StatusBadge
                          variant={isUrgent ? "danger" : "neutral"}
                          size="sm"
                          label={item.type.replaceAll("_", " ").toLowerCase()}
                        />
                      </div>
                      <span className="type-caption">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </Link>
                  </DropdownMenu.Item>
                );
              })
            ) : (
              <div className="px-4 py-6 text-center text-sm text-text-muted">
                {copy.allClear}
              </div>
            )}
          </div>

          <div className="border-t border-border bg-surface-muted/60 px-4 py-2.5">
            <DropdownMenu.Item asChild>
              <Link
                href="/notifications"
                className="inline-flex w-full items-center justify-between text-sm font-medium text-link hover:underline outline-none"
              >
                <span>{copy.openNotifications}</span>
                <ArrowRightIcon aria-hidden="true" className="size-4" />
              </Link>
            </DropdownMenu.Item>
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
