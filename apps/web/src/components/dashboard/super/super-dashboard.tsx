"use client";

import type { AuthLocale } from "@/lib/auth/types";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { useSuperDashboard } from "@/lib/projects/dashboard/use-super-dashboard";
import { RoleDashboard } from "../role-dashboard";

/** Super administrator dashboard on real data. */
export function SuperDashboard({ locale }: { locale: AuthLocale }) {
  const state = useSuperDashboard(locale);
  return <RoleDashboard state={state} copy={getDashboardCopy(locale)} locale={locale} variant="super" />;
}
