"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangleIcon,
  ClipboardCheckIcon,
  FlagIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  RouteIcon,
  TrendingUpIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";

import { getFinanceCopy } from "@/lib/finance/messages";
import { canHintFinance } from "@/lib/finance/session";
import { getRiskCopy } from "@/lib/risk/messages";
import { canHintRisk } from "@/lib/risk/session";
import { useWorkspaceLocale } from "@/lib/i18n/workspace-locale";
import { getInspectionCopy } from "@/lib/inspections/messages";
import { hintInspections } from "@/components/inspections/inspection-integrations";
import { canLinkTimeline } from "@/lib/projects/timeline-view";
import type { getProjectCopy } from "@/lib/projects/messages";

type Copy = ReturnType<typeof getProjectCopy>;

/**
 * Section navigation for one project record. These are the same routes the old button rows linked to;
 * Timeline and Activity keep their existing role gate (`canLinkTimeline`).
 */
export function ProjectRecordTabs({ id, roleKey, copy }: { id: string; roleKey: string; copy: Copy }) {
  const pathname = usePathname() ?? "";
  const [locale] = useWorkspaceLocale();
  const tabs: { slug: string; label: string; icon: LucideIcon }[] = [
    { slug: "overview", label: copy.overview, icon: LayoutDashboardIcon },
    { slug: "milestones", label: copy.milestones, icon: FlagIcon },
    { slug: "progress", label: copy.physicalProgress, icon: TrendingUpIcon },
    ...(canLinkTimeline(roleKey)
      ? [
          { slug: "timeline", label: copy.timeline, icon: RouteIcon },
          { slug: "activity", label: copy.activity, icon: HistoryIcon },
        ]
      : []),
    // Shown to roles that can hold inspection.read; the page itself is permission-checked on the server.
    ...(hintInspections(roleKey)
      ? [{ slug: "inspections", label: getInspectionCopy(locale).project.tab, icon: ClipboardCheckIcon }]
      : []),
    // Shown to roles that can read project finance; the finance page itself is permission-checked on the server.
    ...(canHintFinance(roleKey)
      ? [{ slug: "finance", label: getFinanceCopy(locale).nav, icon: WalletIcon }]
      : []),
    // Shown to roles that can read project risk; the risk page itself is permission-checked on the server.
    ...(canHintRisk(roleKey)
      ? [{ slug: "risk", label: getRiskCopy(locale).tab, icon: AlertTriangleIcon }]
      : []),
  ];
  return (
    <nav
      data-slot="project-context-bar"
      aria-label="Project sections"
      className="sticky top-0 z-20 mb-5 flex items-center justify-between gap-2 rounded-lg border border-border bg-surface/95 px-3 backdrop-blur-xs"
    >
      <ul className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const href = `/projects/${id}/${tab.slug}`;
          const current =
            pathname === href ||
            (tab.slug === "overview" && pathname === `/projects/${id}`);
          return (
            <li key={tab.slug}>
              <Link
                href={href}
                className={
                  current
                    ? "inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap border-b-[3px] border-primary bg-surface-muted/70 px-3 py-2.5 text-sm font-semibold text-text transition-colors"
                    : "inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap border-b-[3px] border-transparent px-3 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text"
                }
                aria-current={current ? "page" : undefined}
              >
                <tab.icon aria-hidden="true" className="size-4" />
                <span>{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link
        href="/inframap"
        className="hidden shrink-0 items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-border-strong hover:bg-surface-muted hover:text-text sm:inline-flex"
      >
        <RouteIcon aria-hidden="true" className="size-3.5 text-[var(--infra-orange-text)]" />
        <span>InfraMap</span>
      </Link>
    </nav>
  );
}
