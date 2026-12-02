"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { GlobalCommandPalette } from "@/components/auth/global-command-palette";
import { PageHeader } from "@/components/common/page-header";
import { RealtimeProvider } from "@/components/notifications/realtime-provider";
import type { AuthLocale } from "@/lib/auth/types";
import {
  useAuthenticatedThemeRoot,
  useWorkspaceDensity,
  useWorkspaceReducedMotion,
} from "@/lib/i18n/workspace-preferences";

import type { WorkspaceCrumb } from "./breadcrumbs";
import { MobileNavDrawer } from "./mobile-nav-drawer";
import type { NotificationPreviewItem } from "./notifications-bell";
import { PageContainer } from "./page-container";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { useShellState } from "./use-shell-state";

import "@/styles/mission-control.css";
import "@/styles/mission-control-dashboard.css";
import "@/styles/site-plan-legacy.css";

export type AppShellPreviewOverride = {
  role: string;
  displayName: string;
  agencyDisplay: string;
  pathname?: string;
  locale?: AuthLocale;
  onLocaleChange?: (next: AuthLocale) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  unreadCount?: number;
  conflictCount?: number;
  coordinationCount?: number;
  notifications?: readonly NotificationPreviewItem[];
};

export type AppShellProps = {
  title: string;
  subtitle?: ReactNode;
  description?: ReactNode;
  context?: ReactNode;
  section?: string;
  breadcrumbs?: readonly WorkspaceCrumb[];
  scopeLabel?: string;
  asOf?: string;
  actions?: ReactNode;
  wide?: boolean;
  hidePageHeader?: boolean;
  previewOverride?: AppShellPreviewOverride;
  children: ReactNode;
};

export function AppShell({
  title,
  subtitle,
  description,
  context,
  section,
  breadcrumbs,
  scopeLabel,
  asOf,
  actions,
  wide = false,
  hidePageHeader = false,
  previewOverride,
  children,
}: AppShellProps) {
  const routePathname = usePathname() ?? "/dashboard";
  const pathname = previewOverride?.pathname ?? routePathname;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [density] = useWorkspaceDensity();
  const [reducedMotion] = useWorkspaceReducedMotion();
  useAuthenticatedThemeRoot();

  const s = useShellState(previewOverride, scopeLabel, notifOpen);
  const { copy } = s;

  const intro = subtitle ?? description;
  const introText = typeof intro === "string" ? intro : undefined;
  const introNode = typeof intro === "string" ? null : intro;
  const signOut = () => void s.signOut();

  return (
    <div
      className="flex h-screen w-full overflow-hidden bg-background text-text"
      data-infra-app=""
      data-app-shell=""
      data-density={density}
      data-reduced-motion={reducedMotion ? "true" : "false"}
    >
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-text focus:border focus:border-border"
      >
        {copy.skipToContent}
      </a>

      <aside
        aria-label={copy.primaryNavLabel}
        className={`hidden lg:flex flex-col shrink-0 transition-[width] duration-[var(--motion-slow)] ease-[var(--motion-ease)] ${
          s.collapsed ? "w-16" : "w-60"
        }`}
      >
        <Sidebar
          pathname={pathname}
          locale={s.locale}
          role={s.role}
          agencyDisplay={s.effectiveScope}
          badgeCounts={s.badgeCounts}
          collapsed={s.collapsed}
          onToggleCollapse={s.toggleCollapse}
          onSignOut={signOut}
          loggingOut={s.loggingOut}
          copy={copy}
        />
      </aside>

      <MobileNavDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        pathname={pathname}
        locale={s.locale}
        role={s.role}
        agencyDisplay={s.effectiveScope}
        badgeCounts={s.badgeCounts}
        onSignOut={signOut}
        loggingOut={s.loggingOut}
        copy={copy}
      />

      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Topbar
          locale={s.locale}
          onLocaleChange={s.setLocale}
          section={section}
          breadcrumbs={breadcrumbs}
          pathname={pathname}
          displayName={s.displayName}
          roleLabel={s.roleLabel}
          agencyLabel={s.effectiveScope}
          unreadCount={s.unreadCount}
          notifOpen={notifOpen}
          onNotifOpenChange={setNotifOpen}
          notifications={s.notifications}
          loggingOut={s.loggingOut}
          onOpenMobileNav={() => setDrawerOpen(true)}
          onOpenCommandPalette={() => setCommandOpen(true)}
          onSignOut={signOut}
          copy={copy}
        />

        <main
          id="workspace-main"
          tabIndex={-1}
          className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden bg-(--shell-canvas) focus:outline-none"
        >
          {hidePageHeader ? (
            <PageContainer wide={wide}>{children}</PageContainer>
          ) : (
            <PageContainer wide={wide} className="space-y-6">
              <PageHeader
                title={title}
                description={introText}
                actions={actions}
              />
              {introNode ? (
                <div className="type-body-small text-text-secondary">{introNode}</div>
              ) : null}
              {context ? <div>{context}</div> : null}
              {asOf && !s.isPreview ? (
                <p className="type-caption text-text-muted">
                  {copy.updatedAt} {asOf}
                </p>
              ) : null}
              <div>{children}</div>
            </PageContainer>
          )}
          <p className="px-4 pb-6 text-xs text-text-muted sm:px-6 lg:px-8">
            {copy.demoNotice}
          </p>
        </main>
      </div>

      {s.isPreview ? null : <RealtimeProvider />}

      <GlobalCommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        epoch={s.epoch}
        hasToken={!s.isPreview && s.hasToken}
        scopeLabel={s.effectiveScope}
        roleLabel={s.roleLabel}
      />
    </div>
  );
}
