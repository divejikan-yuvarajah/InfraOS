"use client";

import type { AuthLocale } from "@/lib/auth/types";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { useInspectorDashboard } from "@/lib/projects/dashboard/use-inspector-dashboard";
import { RoleDashboard } from "../role-dashboard";

/** Inspector dashboard on real data. */
export function InspectorDashboard({ locale }: { locale: AuthLocale }) {
  const state = useInspectorDashboard(locale);
  return <RoleDashboard state={state} copy={getDashboardCopy(locale)} locale={locale} variant="inspector" />;
}
