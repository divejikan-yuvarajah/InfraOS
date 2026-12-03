"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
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
 * Route-based section navigation for one project record.
 * Uses standard link semantics (`<a>` + `aria-current="page"`) with visible
 * scroll overflow affordances so right-hand sections (Finance, Risk) never clip silently.
 */
export function ProjectRecordTabs({ id, roleKey, copy }: { id: string; roleKey: string; copy: Copy }) {
  const pathname = usePathname() ?? "";
  const [locale] = useWorkspaceLocale();
  const listRef = useRef<HTMLUListElement | null>(null);
  const [canScrollStart, setCanScrollStart] = useState(false);
  const [canScrollEnd, setCanScrollEnd] = useState(false);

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
    ...(hintInspections(roleKey)
      ? [{ slug: "inspections", label: getInspectionCopy(locale).project.tab, icon: ClipboardCheckIcon }]
      : []),
    ...(canHintFinance(roleKey)
      ? [{ slug: "finance", label: getFinanceCopy(locale).nav, icon: WalletIcon }]
      : []),
    ...(canHintRisk(roleKey)
      ? [{ slug: "risk", label: getRiskCopy(locale).tab, icon: AlertTriangleIcon }]
      : []),
  ];

  const syncScrollState = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    setCanScrollStart(el.scrollLeft > 4);
    setCanScrollEnd(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    syncScrollState();
    const el = listRef.current;
    if (!el) return;
    const active = el.querySelector<HTMLElement>('[aria-current="page"]');
    active?.scrollIntoView({ block: "nearest", inline: "nearest" });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncScrollState) : null;
    ro?.observe(el);
    window.addEventListener("resize", syncScrollState);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", syncScrollState);
    };
  }, [pathname, syncScrollState, tabs.length]);

  const scrollBy = (delta: number) => {
    listRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <nav
      data-slot="project-context-bar"
      aria-label="Project sections"
      className="sticky top-0 z-20 mb-5 flex items-center justify-between gap-2 rounded-lg border border-border bg-surface/95 px-2 backdrop-blur-xs"
    >
      <div className="relative flex min-w-0 flex-1 items-center">
        {canScrollStart ? (
          <button
            type="button"
            aria-label="Scroll project sections left"
            onClick={() => scrollBy(-180)}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-text-secondary hover:bg-surface-muted hover:text-text cursor-pointer mr-1"
          >
            <ChevronLeftIcon aria-hidden="true" className="size-4" />
          </button>
        ) : null}

        <ul
          ref={listRef}
          onScroll={syncScrollState}
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto no-scrollbar scroll-smooth"
        >
          {tabs.map((tab) => {
            const href = `/projects/${id}/${tab.slug}`;
            const current =
              pathname === href ||
              (tab.slug === "overview" && pathname === `/projects/${id}`);
            return (
              <li key={tab.slug} className="shrink-0">
                <Link
                  href={href}
                  className={
                    current
                      ? "relative inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-sm font-semibold text-text after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-primary"
                      : "relative inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:text-text after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-transparent hover:after:border-border-strong"
                  }
                  aria-current={current ? "page" : undefined}
                >
                  <tab.icon aria-hidden="true" className="size-4 shrink-0" />
                  <span>{tab.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        {canScrollEnd ? (
          <button
            type="button"
            aria-label="Scroll project sections right"
            onClick={() => scrollBy(180)}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-text-secondary hover:bg-surface-muted hover:text-text cursor-pointer ml-1"
          >
            <ChevronRightIcon aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </div>

      <Link
        href="/inframap"
        className="hidden shrink-0 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-border-strong hover:bg-surface-muted hover:text-text sm:inline-flex"
      >
        <RouteIcon aria-hidden="true" className="size-3.5 text-[var(--infra-orange-text)]" />
        <span>InfraMap</span>
      </Link>
    </nav>
  );
}
