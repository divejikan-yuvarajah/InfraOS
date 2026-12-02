"use client";

import type { AuthLocale } from "@/lib/auth/types";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { useAgencyDashboard } from "@/lib/projects/dashboard/use-agency-dashboard";
import { useSessionAgencyId } from "@/lib/projects/dashboard/role-model";
import { RoleDashboard } from "../role-dashboard";

/** Agency officer dashboard on real data. Shares query keys with the shell and other views. */
export function AgencyDashboard({ locale }: { locale: AuthLocale }) {
  const agencyId = useSessionAgencyId();
  const state = useAgencyDashboard(locale, agencyId);
  return <RoleDashboard state={state} copy={getDashboardCopy(locale)} locale={locale} variant="agency" />;
}
