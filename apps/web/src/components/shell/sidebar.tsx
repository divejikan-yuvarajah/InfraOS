"use client";

import Link from "next/link";
import { useState } from "react";
import {
  LogOutIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
} from "lucide-react";

import { BrandMark } from "@/components/common/brand-mark";
import {
  ROLE_LABELS,
  getPrimaryNavForRole,
} from "@/components/auth/workspace-nav";
import type { AuthLocale } from "@/lib/auth/types";
import type { ShellCopy } from "./shell-copy";
import { SidebarNavGroup, type NavBadgeCounts } from "./sidebar-nav-group";
import { useViewMode } from "./view-mode-toggle";

export function Sidebar({
  pathname,
  locale,
  role,
  agencyDisplay,
  badgeCounts,
  collapsed,
  onToggleCollapse,
  onNavigate,
  onSignOut,
  loggingOut,
  copy,
}: {
  pathname: string;
  locale: AuthLocale;
  role: string;
  agencyDisplay: string;
  badgeCounts: NavBadgeCounts;
  collapsed: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  onSignOut: () => void;
  loggingOut: boolean;
  copy: ShellCopy;
}) {
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});

  const [viewMode] = useViewMode();
  const allGroups = getPrimaryNavForRole(role);
  const groups =
    viewMode === "simple"
      ? (() => {
          let remaining = 6;
          return allGroups
            .map((group) => {
              if (remaining <= 0) return null;
              const items = group.items.slice(0, remaining);
              remaining -= items.length;
              return items.length > 0 ? { ...group, items } : null;
            })
            .filter((g): g is NonNullable<typeof g> => g !== null);
        })()
      : allGroups;

  const toggleSection = (href: string) => {
    setExpandedSections((prev) => ({ ...prev, [href]: !prev[href] }));
  };

  return (
    <div className="shell-sidebar flex h-full flex-col bg-(--shell-sidebar-bg) text-(--shell-sidebar-text) border-r border-(--shell-sidebar-border) select-none">
      {/* Brand Header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-(--shell-sidebar-border) px-3.5">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0 rounded-md"
        >
          <BrandMark size={30} />
          {!collapsed ? (
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-(--shell-sidebar-text) leading-tight">
                INFRAOS
              </div>
              <div className="text-xs text-(--shell-sidebar-text-muted) truncate leading-tight">
                {copy.platformSub}
              </div>
            </div>
          ) : null}
        </Link>
      </div>

      {/* Primary Navigation */}
      <nav
        aria-label={copy.primaryNavLabel}
        className="flex-1 overflow-y-auto px-2.5 py-3 space-y-3"
      >
        {groups.map((group) => (
          <SidebarNavGroup
            key={group.id}
            group={group}
            pathname={pathname}
            locale={locale}
            collapsed={collapsed}
            badgeCounts={badgeCounts}
            expandedSections={expandedSections}
            onToggleSection={toggleSection}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      {/* Footer: Role scope, collapse toggle & sign out */}
      <div className="shrink-0 border-t border-(--shell-sidebar-border) p-2.5 space-y-1.5">
        {!collapsed ? (
          <>
            <div className="rounded-md border border-(--shell-sidebar-border) bg-(--shell-sidebar-bg-hover) px-3 py-2">
              <div className="text-xs font-semibold text-(--shell-sidebar-text) truncate">
                {ROLE_LABELS[role] ?? role ?? "Staff"}
              </div>
              <div className="text-xs text-(--shell-sidebar-text-muted) truncate mt-0.5">
                {agencyDisplay}
              </div>
            </div>

            <button
              type="button"
              disabled={loggingOut}
              aria-busy={loggingOut}
              onClick={() => {
                onNavigate?.();
                onSignOut();
              }}
              className="flex w-full min-h-[44px] lg:min-h-[38px] items-center gap-2.5 rounded-md px-3 text-sm font-medium text-(--shell-sidebar-danger) hover:bg-(--shell-sidebar-bg-hover) transition-colors disabled:opacity-50 cursor-pointer"
            >
              <LogOutIcon aria-hidden="true" className="size-4 shrink-0" />
              <span>{loggingOut ? copy.signingOut : copy.signOut}</span>
            </button>

            {onToggleCollapse ? (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="flex w-full min-h-[36px] items-center justify-between rounded-md px-3 text-xs font-medium text-(--shell-sidebar-text-muted) hover:bg-(--shell-sidebar-bg-hover) hover:text-(--shell-sidebar-text) transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <PanelLeftCloseIcon aria-hidden="true" className="size-4" />
                  <span>{copy.collapseSidebar}</span>
                </span>
                <kbd className="rounded border border-(--shell-sidebar-border) px-1.5 py-0.5 text-xs font-mono text-(--shell-sidebar-text-muted)">
                  [
                </kbd>
              </button>
            ) : null}
          </>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              disabled={loggingOut}
              aria-busy={loggingOut}
              title={loggingOut ? copy.signingOut : copy.signOut}
              aria-label={loggingOut ? copy.signingOut : copy.signOut}
              onClick={onSignOut}
              className="inline-flex size-11 items-center justify-center rounded-md text-(--shell-sidebar-danger) hover:bg-(--shell-sidebar-bg-hover) transition-colors disabled:opacity-50 cursor-pointer"
            >
              <LogOutIcon aria-hidden="true" className="size-4" />
            </button>
            {onToggleCollapse ? (
              <button
                type="button"
                onClick={onToggleCollapse}
                title={copy.expandSidebar}
                aria-label={copy.expandSidebar}
                className="inline-flex size-10 items-center justify-center rounded-md text-(--shell-sidebar-text-muted) hover:bg-(--shell-sidebar-bg-hover) hover:text-(--shell-sidebar-text) transition-colors cursor-pointer"
              >
                <PanelLeftOpenIcon aria-hidden="true" className="size-4" />
              </button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
