"use client";

import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";

export type WorkspaceCrumb = { label: string; href?: string };

export function Breadcrumbs({
  rootLabel,
  section,
  items,
}: {
  rootLabel: string;
  section?: string;
  items?: readonly WorkspaceCrumb[];
}) {
  const rawTrail = items && items.length > 0 ? items : section ? [{ label: section }] : [];
  const trail =
    rawTrail.length > 0 && rawTrail[0]?.label.trim().toLowerCase() === rootLabel.trim().toLowerCase()
      ? rawTrail.slice(1)
      : rawTrail;

  return (
    <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-1.5 text-xs text-text-muted min-w-0">
      <Link
        href="/dashboard"
        className="font-medium text-text-secondary hover:text-text transition-colors shrink-0"
      >
        {rootLabel}
      </Link>
      {trail.map((crumb, index) => {
        const isLast = index === trail.length - 1;
        return (
          <span key={`${crumb.label}-${index}`} className="flex items-center gap-1.5 min-w-0">
            <ChevronRightIcon aria-hidden="true" className="size-3.5 shrink-0 text-text-muted" />
            {crumb.href && !isLast ? (
              <Link
                href={crumb.href}
                className="truncate max-w-[160px] text-text-secondary hover:text-text transition-colors"
              >
                {crumb.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? "page" : undefined}
                className="truncate max-w-[180px] font-medium text-text"
              >
                {crumb.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
