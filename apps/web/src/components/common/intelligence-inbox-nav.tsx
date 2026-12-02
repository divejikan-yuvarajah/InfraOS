"use client";

import Link from "next/link";
import {
  AlertTriangleIcon,
  BarChart3Icon,
  BellIcon,
  GitBranchIcon,
  SearchIcon,
} from "lucide-react";

type InboxTab = "notifications" | "alerts" | "search" | "reports" | "insights";

const LINKS: Array<{
  id: InboxTab;
  href: string;
  label: string;
  Icon: typeof BellIcon;
}> = [
  { id: "notifications", href: "/notifications", label: "Notices Inbox", Icon: BellIcon },
  { id: "alerts", href: "/alerts", label: "Operational Alerts", Icon: AlertTriangleIcon },
  { id: "search", href: "/search", label: "Universal Search", Icon: SearchIcon },
  { id: "reports", href: "/reports", label: "Reports", Icon: BarChart3Icon },
  { id: "insights", href: "/insights/coordination", label: "Coordination Insights", Icon: GitBranchIcon },
];

export function IntelligenceInboxNav({ active }: { active: InboxTab }) {
  return (
    <nav
      aria-label="Intelligence Inbox navigation"
      data-slot="intelligence-inbox-nav"
      className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-surface px-3 py-2"
    >
      {LINKS.map(({ id, href, label, Icon }) => {
        const isCurrent = id === active;
        return (
          <Link
            key={id}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              isCurrent
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-text-secondary hover:bg-surface-muted hover:text-text"
            }`}
          >
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
