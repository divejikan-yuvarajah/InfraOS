"use client";

import Link from "next/link";
import { HelpCircleIcon, MenuIcon, SearchIcon } from "lucide-react";

import { AiStatusChip } from "@/components/ai-admin/ai-status-chip";
import { TextSizeControl } from "@/components/common/text-size-control";
import type { AuthLocale } from "@/lib/auth/types";
import { AccountMenu } from "./account-menu";
import { ConnectionStatus } from "./connection-status";
import { Breadcrumbs, type WorkspaceCrumb } from "./breadcrumbs";
import { LocaleSwitch } from "./locale-switch";
import {
  NotificationsBell,
  type NotificationPreviewItem,
} from "./notifications-bell";
import type { ShellCopy } from "./shell-copy";
import { ViewModeToggle } from "./view-mode-toggle";

export function Topbar({
  locale,
  onLocaleChange,
  section,
  breadcrumbs,
  pathname,
  displayName,
  roleLabel,
  agencyLabel,
  unreadCount,
  notifOpen,
  onNotifOpenChange,
  notifications,
  loggingOut,
  onOpenMobileNav,
  onOpenCommandPalette,
  onSignOut,
  copy,
}: {
  locale: AuthLocale;
  onLocaleChange: (next: AuthLocale) => void;
  section?: string;
  breadcrumbs?: readonly WorkspaceCrumb[];
  pathname: string;
  displayName: string;
  roleLabel: string;
  agencyLabel?: string;
  unreadCount: number;
  notifOpen: boolean;
  onNotifOpenChange: (next: boolean) => void;
  notifications: readonly NotificationPreviewItem[];
  loggingOut: boolean;
  onOpenMobileNav: () => void;
  onOpenCommandPalette: () => void;
  onSignOut: () => void;
  copy: ShellCopy;
}) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-surface px-3 sm:px-6 z-20">
      {/* Left: Mobile drawer button + Breadcrumbs */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label={copy.openNav}
          className="inline-flex size-11 lg:hidden items-center justify-center rounded-md text-text-secondary hover:bg-surface-muted hover:text-text transition-colors shrink-0 cursor-pointer"
        >
          <MenuIcon aria-hidden="true" className="size-5" />
        </button>

        <Breadcrumbs
          rootLabel={copy.workspace}
          section={section}
          items={breadcrumbs}
        />
      </div>

      {/* Center: Command palette search trigger */}
      <div className="flex-1 min-w-0 max-w-md lg:min-w-[200px] flex justify-end sm:justify-center">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label={copy.searchPlaceholder}
          className="inline-flex size-10 sm:size-auto sm:w-full items-center justify-center sm:justify-between gap-2 rounded-md border border-border bg-background px-2.5 sm:py-1.5 text-sm text-text-muted hover:border-border-strong hover:text-text transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <SearchIcon aria-hidden="true" className="size-4 shrink-0" />
            <span className="hidden sm:inline truncate text-left">
              {copy.searchPlaceholder}
            </span>
          </span>
          <kbd className="hidden md:inline-flex items-center rounded border border-border bg-surface px-1.5 py-0.5 text-xs font-mono text-text-muted shrink-0">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right: Language switch, Notifications bell, Account menu */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="hidden xl:flex items-center">
          <ConnectionStatus copy={copy} />
        </div>

        <div className="hidden lg:flex items-center">
          <AiStatusChip />
        </div>

        <LocaleSwitch
          locale={locale}
          onChange={onLocaleChange}
          ariaLabel={copy.languageLabel}
        />

        <TextSizeControl variant="app" />

        <ViewModeToggle />

        <Link
          href="/glossary"
          aria-label="Help and glossary"
          title="Help & Glossary"
          className="inline-flex size-11 items-center justify-center rounded-md border border-border bg-background text-text-secondary hover:bg-surface-muted hover:text-text transition-colors"
        >
          <HelpCircleIcon aria-hidden="true" className="size-5" />
        </Link>

        <NotificationsBell
          unreadCount={unreadCount}
          open={notifOpen}
          onOpenChange={onNotifOpenChange}
          items={notifications}
          active={pathname.startsWith("/notifications")}
          copy={copy}
        />

        <AccountMenu
          locale={locale}
          displayName={displayName}
          roleLabel={roleLabel}
          agencyLabel={agencyLabel}
          unreadCount={unreadCount}
          loggingOut={loggingOut}
          onSignOut={onSignOut}
          copy={copy}
        />
      </div>
    </header>
  );
}
