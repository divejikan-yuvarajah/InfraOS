"use client";

import Link from "next/link";
import { ChevronDownIcon } from "lucide-react";

import type { AuthLocale } from "@/lib/auth/types";
import {
  isSectionActive,
  navCurrent,
  navGroupLabel,
  navLabel,
  type WorkspaceNavBadgeKind,
  type WorkspaceNavGroup,
} from "@/components/auth/workspace-nav";
import { cn } from "cn";

export type NavBadgeCounts = {
  conflicts: number;
  coordination: number;
  notifications: number;
};

function resolveBadge(
  kind: WorkspaceNavBadgeKind | undefined,
  counts: NavBadgeCounts,
): number {
  if (!kind) return 0;
  return counts[kind] ?? 0;
}

export function SidebarNavGroup({
  group,
  pathname,
  locale,
  collapsed,
  badgeCounts,
  expandedSections,
  onToggleSection,
  onNavigate,
}: {
  group: WorkspaceNavGroup;
  pathname: string;
  locale: AuthLocale;
  collapsed: boolean;
  badgeCounts: NavBadgeCounts;
  expandedSections: Record<string, boolean>;
  onToggleSection: (href: string) => void;
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-1">
      {!collapsed ? (
        <div className="px-3 pt-2 pb-1 text-xs font-medium text-(--shell-sidebar-text-muted)">
          {navGroupLabel(group, locale)}
        </div>
      ) : null}

      <ul className="space-y-0.5">
        {group.items.map((item) => {
          const Icon = item.icon;
          const label = navLabel(item, locale);
          const itemActive = navCurrent(pathname, item.href);
          const sectionActive = isSectionActive(pathname, item);
          const hasChildren = (item.children?.length ?? 0) > 0;
          const isOpen =
            !collapsed &&
            hasChildren &&
            (expandedSections[item.href] ?? sectionActive);
          const badgeValue = resolveBadge(item.badgeKind, badgeCounts);

          return (
            <li key={item.href}>
              <div className="flex items-center gap-0.5">
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={itemActive ? "page" : undefined}
                  title={collapsed ? label : undefined}
                  className={cn(
                    "flex flex-1 min-w-0 min-h-[44px] lg:min-h-[38px] items-center rounded-md text-sm transition-colors",
                    collapsed
                      ? "justify-center px-2"
                      : "justify-between gap-2 px-3",
                    sectionActive
                      ? "bg-(--shell-sidebar-bg-active) font-semibold text-(--shell-sidebar-accent) border-l-[3px] border-(--shell-sidebar-accent) rounded-l-none"
                      : "text-(--shell-sidebar-text-muted) hover:bg-(--shell-sidebar-bg-hover) hover:text-(--shell-sidebar-text) border-l-[3px] border-transparent",
                  )}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "size-4.5 shrink-0",
                        sectionActive ? "text-(--shell-sidebar-accent)" : "text-(--shell-sidebar-text-muted)",
                      )}
                    />
                    {!collapsed ? (
                      <span className="truncate">{label}</span>
                    ) : null}
                  </span>

                  {!collapsed && badgeValue > 0 ? (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-medium tabular-nums shrink-0",
                        item.badgeKind === "conflicts"
                          ? "bg-status-danger-bg text-status-danger-fg"
                          : "bg-surface text-text-secondary border border-border",
                      )}
                    >
                      {badgeValue > 99 ? "99+" : badgeValue}
                    </span>
                  ) : null}
                </Link>

                {!collapsed && hasChildren ? (
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-label={`${label} pages`}
                    onClick={() => onToggleSection(item.href)}
                    className="inline-flex size-9 lg:size-8 shrink-0 items-center justify-center rounded-md text-(--shell-sidebar-text-muted) hover:bg-(--shell-sidebar-bg-hover) hover:text-(--shell-sidebar-text) transition-colors cursor-pointer"
                  >
                    <ChevronDownIcon
                      aria-hidden="true"
                      className={cn(
                        "size-4 transition-transform duration-150 motion-reduce:transition-none",
                        isOpen ? "rotate-0" : "-rotate-90",
                      )}
                    />
                  </button>
                ) : null}
              </div>

              {isOpen && item.children ? (
                <ul className="mt-0.5 ml-6 space-y-0.5 border-l border-(--shell-sidebar-border) pl-3">
                  {item.children.map((child) => {
                    const childActive = navCurrent(pathname, child.href);
                    const childLabel = navLabel(child, locale);
                    const childBadge = resolveBadge(child.badgeKind, badgeCounts);

                    return (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          onClick={onNavigate}
                          aria-current={childActive ? "page" : undefined}
                          className={cn(
                            "flex min-h-[40px] lg:min-h-[34px] items-center justify-between gap-2 rounded-md px-2.5 text-sm transition-colors",
                            childActive
                              ? "bg-(--shell-sidebar-bg-active) font-medium text-(--shell-sidebar-text)"
                              : "text-(--shell-sidebar-text-muted) hover:bg-(--shell-sidebar-bg-hover) hover:text-(--shell-sidebar-text)",
                          )}
                        >
                          <span className="truncate">{childLabel}</span>
                          {childBadge > 0 ? (
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-xs font-medium tabular-nums shrink-0",
                                child.badgeKind === "conflicts"
                                  ? "bg-status-danger-bg text-status-danger-fg"
                                  : "bg-surface text-text-secondary border border-border",
                              )}
                            >
                              {childBadge > 99 ? "99+" : childBadge}
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
