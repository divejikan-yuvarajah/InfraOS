"use client";

import { AgencyDashboard } from "@/components/dashboard/agency/agency-dashboard";
import { ContractorDashboard } from "@/components/dashboard/contractor/contractor-dashboard";
import { GovDashboard } from "@/components/dashboard/gov/gov-dashboard";
import { InspectorDashboard } from "@/components/dashboard/inspector/inspector-dashboard";
import { PmDashboardContainer } from "@/components/dashboard/pm/pm-dashboard-container";
import { SuperDashboard } from "@/components/dashboard/super/super-dashboard";
import type { AuthLocale } from "@/lib/auth/types";

/**
 * Compatibility wrappers. The role dashboards now live in components/dashboard/ on the shared
 * answer-first layout (Phase 3A and 3B). These exports are kept so existing imports keep working.
 */
export type RoleCommandSharedProps = {
  locale: AuthLocale;
};

export function PlatformCommandView({ locale }: RoleCommandSharedProps) {
  return <SuperDashboard locale={locale} />;
}

export function GovAdminCommandView({ locale }: RoleCommandSharedProps) {
  return <GovDashboard locale={locale} />;
}

export function AgencyOfficerCommandView({ locale }: RoleCommandSharedProps) {
  return <AgencyDashboard locale={locale} />;
}

export function ProjectManagerCommandView({ locale }: RoleCommandSharedProps) {
  return <PmDashboardContainer locale={locale} />;
}

export function InspectorCommandView({ locale }: RoleCommandSharedProps) {
  return <InspectorDashboard locale={locale} />;
}

export function ContractorCommandView({ locale }: RoleCommandSharedProps) {
  return <ContractorDashboard locale={locale} />;
}
