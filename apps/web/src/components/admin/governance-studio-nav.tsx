"use client";

import Link from "next/link";
import {
  ActivityIcon,
  Building2Icon,
  FileSearchIcon,
  LandmarkIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  UserCheckIcon,
  UsersIcon,
} from "lucide-react";

type GovernanceTab =
  | "governance"
  | "agencies"
  | "users"
  | "roles"
  | "registrations";

type TrustTab = "audit-logs" | "security-alerts" | "system";

const GOVERNANCE_LINKS: Array<{
  id: GovernanceTab;
  href: string;
  label: string;
  Icon: typeof LandmarkIcon;
}> = [
  { id: "governance", href: "/admin/governance", label: "Overview", Icon: LandmarkIcon },
  { id: "agencies", href: "/admin/agencies", label: "Organizations", Icon: Building2Icon },
  { id: "users", href: "/admin/users", label: "Staff Register", Icon: UsersIcon },
  { id: "roles", href: "/admin/roles", label: "Access & Roles", Icon: ShieldCheckIcon },
  { id: "registrations", href: "/admin/registrations", label: "Registrations", Icon: UserCheckIcon },
];

const TRUST_LINKS: Array<{
  id: TrustTab;
  href: string;
  label: string;
  Icon: typeof FileSearchIcon;
}> = [
  { id: "audit-logs", href: "/admin/audit-logs", label: "Audit Chronicle", Icon: FileSearchIcon },
  { id: "security-alerts", href: "/admin/security-alerts", label: "Security Alerts", Icon: ShieldAlertIcon },
  { id: "system", href: "/admin/system", label: "Service Health", Icon: ActivityIcon },
];

export function GovernanceStudioNav({ active }: { active: GovernanceTab }) {
  return (
    <nav
      aria-label="Governance Studio navigation"
      data-slot="governance-studio-nav"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2"
    >
      <div className="flex flex-wrap items-center gap-1">
        {GOVERNANCE_LINKS.map(({ id, href, label, Icon }) => {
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
      </div>
      <Link
        href="/admin/audit-logs"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-text-secondary hover:bg-surface-hover hover:text-text"
      >
        <FileSearchIcon className="size-3.5 shrink-0" aria-hidden="true" />
        <span>Trust &amp; Operations →</span>
      </Link>
    </nav>
  );
}

export function TrustOperationsNav({ active }: { active: TrustTab }) {
  return (
    <nav
      aria-label="Trust and Operations navigation"
      data-slot="trust-operations-nav"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2"
    >
      <div className="flex flex-wrap items-center gap-1">
        {TRUST_LINKS.map(({ id, href, label, Icon }) => {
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
      </div>
      <Link
        href="/admin/governance"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-text-secondary hover:bg-surface-hover hover:text-text"
      >
        <LandmarkIcon className="size-3.5 shrink-0" aria-hidden="true" />
        <span>← Governance Studio</span>
      </Link>
    </nav>
  );
}
