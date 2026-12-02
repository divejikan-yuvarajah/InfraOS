"use client";

import type { AuthLocale } from "@/lib/auth/types";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { useContractorDashboard } from "@/lib/projects/dashboard/use-contractor-dashboard";
import { RoleDashboard } from "../role-dashboard";

/** Contractor dashboard on real data. Scope is enforced by the server. */
export function ContractorDashboard({ locale }: { locale: AuthLocale }) {
  const state = useContractorDashboard(locale);
  return <RoleDashboard state={state} copy={getDashboardCopy(locale)} locale={locale} variant="contractor" />;
}
