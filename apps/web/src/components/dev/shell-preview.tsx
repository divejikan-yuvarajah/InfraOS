"use client";

import { useState } from "react";

import { ROLE_LABELS } from "@/components/auth/workspace-nav";
import { AppShell } from "@/components/shell/app-shell";
import type { NotificationPreviewItem } from "@/components/shell/notifications-bell";
import type { AuthLocale } from "@/lib/auth/types";

const ROLES = Object.keys(ROLE_LABELS);
const LOCALES: readonly AuthLocale[] = ["en", "si", "ta"];
const PATHS = [
  "/dashboard",
  "/projects",
  "/roadsync/conflicts",
  "/inspections",
  "/finance",
  "/documents/ai",
  "/reports",
  "/admin/users",
];

// Synthetic demo data only. Not real notices or counts.
const SYNTHETIC_NOTIFICATIONS: readonly NotificationPreviewItem[] = [
  {
    id: "demo-1",
    href: "/notifications",
    title: "Synthetic demo notice A",
    type: "DEMO",
    createdAt: "2026-01-01T09:00:00.000Z",
    isRead: false,
  },
  {
    id: "demo-2",
    href: "/notifications",
    title: "Synthetic demo notice B",
    type: "DEMO",
    createdAt: "2026-01-01T08:00:00.000Z",
    isRead: true,
  },
];

const selectClass =
  "h-11 rounded-md border border-border bg-surface px-3 text-sm text-text";

/**
 * Dev-only shell preview (synthetic data, no API calls, sign-out disabled).
 * Resize the browser below 1024px to check the mobile drawer; 390px for overflow.
 */
export function ShellPreview() {
  const [role, setRole] = useState("AGENCY_OFFICER");
  const [locale, setLocale] = useState<AuthLocale>("en");
  const [collapsed, setCollapsed] = useState(false);
  const [pathname, setPathname] = useState("/dashboard");

  return (
    <AppShell
      title="Shell preview"
      description="Development fixture with synthetic data. Not real counts or users."
      section="Dev"
      hidePageHeader={false}
      previewOverride={{
        role,
        displayName: "Demo User",
        agencyDisplay: "Demo agency",
        pathname,
        locale,
        onLocaleChange: setLocale,
        collapsed,
        onToggleCollapse: () => setCollapsed((c) => !c),
        unreadCount: 3,
        conflictCount: 2,
        coordinationCount: 1,
        notifications: SYNTHETIC_NOTIFICATIONS,
      }}
    >
      <div className="flex flex-wrap items-end gap-4">
        <label className="space-y-1 text-sm text-text-secondary">
          <span className="block">Role</span>
          <select
            className={selectClass}
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm text-text-secondary">
          <span className="block">Active route</span>
          <select
            className={selectClass}
            value={pathname}
            onChange={(e) => setPathname(e.target.value)}
          >
            {PATHS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm text-text-secondary">
          <span className="block">Language</span>
          <select
            className={selectClass}
            value={locale}
            onChange={(e) => setLocale(e.target.value as AuthLocale)}
          >
            {LOCALES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="h-11 rounded-md border border-border bg-surface px-4 text-sm font-medium text-text hover:bg-surface-muted"
        >
          {collapsed ? "Expand sidebar" : "Collapse sidebar"}
        </button>
      </div>
    </AppShell>
  );
}
