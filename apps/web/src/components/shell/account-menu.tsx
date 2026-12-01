"use client";

import Link from "next/link";
import {
  BellIcon,
  ChevronDownIcon,
  LogOutIcon,
  SlidersHorizontalIcon,
  UserCircleIcon,
} from "lucide-react";
import { DropdownMenu } from "radix-ui";

import { initialsOf } from "@/components/auth/workspace-nav";
import type { AuthLocale } from "@/lib/auth/types";
import type { ShellCopy } from "./shell-copy";
import { THEME_SWITCH_COPY, ThemeSwitch } from "./theme-switch";

export function AccountMenu({
  locale = "en",
  displayName,
  roleLabel,
  agencyLabel,
  unreadCount,
  loggingOut,
  onSignOut,
  copy,
}: {
  locale?: AuthLocale;
  displayName: string;
  roleLabel: string;
  agencyLabel?: string;
  unreadCount: number;
  loggingOut: boolean;
  onSignOut: () => void;
  copy: ShellCopy;
}) {
  const safeName = displayName || "Staff Member";

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={copy.accountMenu}
          className="inline-flex min-h-[40px] sm:min-h-[36px] items-center gap-2 rounded-md border border-transparent px-1.5 py-1 text-left hover:bg-surface-muted transition-colors cursor-pointer shrink-0"
        >
          <span className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-surface-muted text-xs font-semibold text-text shrink-0">
            {initialsOf(safeName)}
          </span>
          <span className="hidden lg:flex flex-col leading-tight max-w-[140px]">
            <span className="text-sm font-medium text-text truncate">{safeName}</span>
            <span className="text-xs text-text-muted truncate">{roleLabel || "Staff"}</span>
          </span>
          <ChevronDownIcon aria-hidden="true" className="hidden sm:block size-4 text-text-muted shrink-0" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-[230px] rounded-lg border border-border bg-surface p-1.5 text-text shadow-sm"
        >
          <div className="border-b border-border px-3 py-2.5">
            <div className="text-sm font-semibold text-text truncate">{safeName}</div>
            <div className="text-xs text-text-muted truncate mt-0.5">
              {roleLabel}
              {agencyLabel ? ` · ${agencyLabel}` : ""}
            </div>
          </div>

          <div className="py-1 space-y-0.5">
            <DropdownMenu.Item asChild>
              <Link
                href="/profile"
                className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text hover:bg-surface-muted focus:bg-surface-muted outline-none cursor-pointer"
              >
                <UserCircleIcon aria-hidden="true" className="size-4 text-text-muted" />
                <span>{copy.profile}</span>
              </Link>
            </DropdownMenu.Item>

            <DropdownMenu.Item asChild>
              <Link
                href="/settings"
                className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text hover:bg-surface-muted focus:bg-surface-muted outline-none cursor-pointer"
              >
                <SlidersHorizontalIcon aria-hidden="true" className="size-4 text-text-muted" />
                <span>{copy.settings}</span>
              </Link>
            </DropdownMenu.Item>

            <DropdownMenu.Item asChild>
              <Link
                href="/notifications"
                className="flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm text-text hover:bg-surface-muted focus:bg-surface-muted outline-none cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <BellIcon aria-hidden="true" className="size-4 text-text-muted" />
                  <span>{copy.notifications}</span>
                </span>
                {unreadCount > 0 ? (
                  <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-text tabular-nums">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                ) : null}
              </Link>
            </DropdownMenu.Item>
          </div>

          <DropdownMenu.Separator className="my-1 h-px bg-border" />

          <div
            className="px-2 py-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-1.5 px-1 text-[11px] font-medium text-text-muted">
              {(THEME_SWITCH_COPY[locale] ?? THEME_SWITCH_COPY.en).groupLabel}
            </div>
            <ThemeSwitch locale={locale} compact />
          </div>

          <DropdownMenu.Separator className="my-1 h-px bg-border" />

          <DropdownMenu.Item
            disabled={loggingOut}
            onSelect={(e) => {
              e.preventDefault();
              onSignOut();
            }}
            className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-status-danger-fg hover:bg-status-danger-bg focus:bg-status-danger-bg outline-none cursor-pointer"
          >
            <LogOutIcon aria-hidden="true" className="size-4" />
            <span>{loggingOut ? copy.signingOut : copy.signOut}</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
