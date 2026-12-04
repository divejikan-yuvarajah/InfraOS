"use client";

import { useEffect, useState } from "react";

import { PmDashboard } from "@/components/dashboard/pm/pm-dashboard";
import { AppShell } from "@/components/shell/app-shell";
import type { AuthLocale } from "@/lib/auth/types";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import {
  PM_FIXTURE_STATES,
  type PmFixtureKey,
} from "@/lib/projects/dashboard/pm-fixtures";

const STATES = Object.keys(PM_FIXTURE_STATES) as PmFixtureKey[];
const LOCALES: readonly AuthLocale[] = ["en", "si", "ta"];

const selectClass =
  "h-11 rounded-md border border-border bg-surface px-3 text-sm text-text";

/** Dev-only. Synthetic fixtures; never calls the real API. */
export function DashboardPmPreview() {
  const [state, setState] = useState<PmFixtureKey>("normal");
  const [locale, setLocale] = useState<AuthLocale>("en");

  useEffect(() => {
    // Deferred so state is not set synchronously inside the effect body.
    void Promise.resolve().then(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("state") as PmFixtureKey | null;
    if (s && STATES.includes(s)) setState(s);
    const l = params.get("locale") as AuthLocale | null;
    if (l && LOCALES.includes(l)) setLocale(l);
    });
  }, []);

  const copy = getDashboardCopy(locale);

  return (
    <AppShell
      title="PM dashboard preview"
      section="Dev"
      hidePageHeader
      previewOverride={{
        role: "PROJECT_MANAGER",
        displayName: "Demo PM",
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
          <span className="block">State</span>
          <select
            className={selectClass}
            value={state}
            onChange={(e) => setState(e.target.value as PmFixtureKey)}
          >
            {STATES.map((s) => (
              <option key={s} value={s}>
                {s}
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
        <p className="text-sm text-text-muted">Synthetic fixtures. No API calls.</p>
      </div>
      <PmDashboard
        state={PM_FIXTURE_STATES[state]}
        copy={copy}
        locale={locale}
        scopeText={copy.scopeAgency}
      />
    </AppShell>
  );
}
