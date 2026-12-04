"use client";

import { useEffect, useState } from "react";

import { RoleDashboard } from "@/components/dashboard/role-dashboard";
import { AppShell } from "@/components/shell/app-shell";
import type { AuthLocale } from "@/lib/auth/types";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import {
  ROLE_FIXTURE_KEYS,
  ROLE_KEYS,
  roleFixtureState,
  type RoleFixtureKey,
  type RoleKey,
} from "@/lib/projects/dashboard/role-fixtures";

const LOCALES: readonly AuthLocale[] = ["en", "si", "ta"];

const selectClass =
  "h-11 rounded-md border border-border bg-surface px-3 text-sm text-text";

/** Dev-only. Synthetic fixtures; never calls the real API. */
export function DashboardRolesPreview() {
  const [role, setRole] = useState<RoleKey>("AGENCY_OFFICER");
  const [state, setState] = useState<RoleFixtureKey>("normal");
  const [locale, setLocale] = useState<AuthLocale>("en");

  useEffect(() => {
    // Deferred so state is not set synchronously inside the effect body.
    void Promise.resolve().then(() => {
    const params = new URLSearchParams(window.location.search);
    const r = params.get("role") as RoleKey | null;
    if (r && ROLE_KEYS.includes(r)) setRole(r);
    const s = params.get("state") as RoleFixtureKey | null;
    if (s && ROLE_FIXTURE_KEYS.includes(s)) setState(s);
    const l = params.get("locale") as AuthLocale | null;
    if (l && LOCALES.includes(l)) setLocale(l);
    });
  }, []);

  const copy = getDashboardCopy(locale);

  return (
    <AppShell
      title="Role dashboards preview"
      section="Dev"
      hidePageHeader
      previewOverride={{
        role,
        displayName: "Demo user",
        agencyDisplay: "Demo agency",
        pathname: "/dashboard",
        locale,
        onLocaleChange: setLocale,
        unreadCount: 0,
        conflictCount: 0,
        coordinationCount: 0,
        notifications: [],
      }}
    >
      <div className="mb-6 flex flex-wrap items-end gap-4">
        <label className="space-y-1 text-sm text-text-secondary">
          <span className="block">Role</span>
          <select className={selectClass} value={role} onChange={(e) => setRole(e.target.value as RoleKey)}>
            {ROLE_KEYS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm text-text-secondary">
          <span className="block">State</span>
          <select className={selectClass} value={state} onChange={(e) => setState(e.target.value as RoleFixtureKey)}>
            {ROLE_FIXTURE_KEYS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm text-text-secondary">
          <span className="block">Language</span>
          <select className={selectClass} value={locale} onChange={(e) => setLocale(e.target.value as AuthLocale)}>
            {LOCALES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm text-text-muted">Synthetic fixtures. No API calls.</p>
      </div>
      <RoleDashboard state={roleFixtureState(role, state, locale)} copy={copy} locale={locale} />
    </AppShell>
  );
}
