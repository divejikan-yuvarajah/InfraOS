"use client";

import { useSyncExternalStore } from "react";

import { getMemorySession, subscribeAuth } from "@/lib/auth/state";
import type { AuthLocale } from "@/lib/auth/types";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { usePmDashboard } from "@/lib/projects/dashboard/use-pm-dashboard";

import { PmDashboard } from "./pm-dashboard";

/** Real-data PM dashboard. Shares query keys with ProjectDashboard, so it adds no extra requests. */
export function PmDashboardContainer({ locale }: { locale: AuthLocale }) {
  const copy = getDashboardCopy(locale);
  const state = usePmDashboard();
  const agencyId = useSyncExternalStore(
    subscribeAuth,
    () => getMemorySession()?.user?.agencyId ?? "",
    () => "",
  );
  const scope = state.status === "ready" ? state.model.scope : null;
  const safeAgency = agencyId && !/^[a-f0-9]{24}$/i.test(agencyId) ? agencyId : "";
  const scopeText =
    scope === "agency"
      ? `${copy.scopeAgency}${safeAgency ? ` · ${safeAgency}` : ""}`
      : scope === "assigned"
        ? copy.scopeAssigned
        : scope === "platform"
          ? copy.scopePlatform
          : "";
  return <PmDashboard state={state} copy={copy} locale={locale} scopeText={scopeText} />;
}
