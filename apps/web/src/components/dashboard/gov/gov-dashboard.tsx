"use client";

import type { AuthLocale } from "@/lib/auth/types";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { useGovDashboard } from "@/lib/projects/dashboard/use-gov-dashboard";
import { RoleDashboard } from "../role-dashboard";

/** Government administrator dashboard on real data. */
export function GovDashboard({ locale }: { locale: AuthLocale }) {
  const state = useGovDashboard(locale);
  return <RoleDashboard state={state} copy={getDashboardCopy(locale)} locale={locale} variant="gov" />;
}
