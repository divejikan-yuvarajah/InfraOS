"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { getMemorySession, subscribeAuth } from "@/lib/auth/state";
import type { AuthLocale } from "@/lib/auth/types";
import { getProjectCopy } from "@/lib/projects/messages";

import { ProjectRecordTabs } from "./project-record-tabs";

function Crumbs({ crumbs }: { crumbs: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="type-caption mb-3 flex flex-wrap items-center gap-1.5 text-text-secondary">
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1;
        return (
          <span key={`${c.label}-${i}`} className="inline-flex items-center gap-1.5">
            {c.href && !last ? (
              <Link href={c.href} className="text-link hover:underline">
                {c.label}
              </Link>
            ) : (
              <span aria-current={last ? "page" : undefined}>{c.label}</span>
            )}
            {!last ? <span aria-hidden="true">/</span> : null}
          </span>
        );
      })}
    </nav>
  );
}

function useRole(): string {
  return useSyncExternalStore(subscribeAuth, () => getMemorySession()?.user.roleKey ?? "", () => "");
}

/** Section tabs for a project's sub-pages; role and copy come from the session and workspace language. */
export function ProjectRecordNav({ id, locale }: { id: string; locale: AuthLocale }) {
  return <ProjectRecordTabs id={id} roleKey={useRole()} copy={getProjectCopy(locale)} />;
}

/** Breadcrumb for top-level staff pages: Workspace / (Projects /) current page. */
export function WorkspaceContext({ locale, current, projects = false }: { locale: AuthLocale; current: string; projects?: boolean }) {
  const copy = getProjectCopy(locale);
  return (
    <Crumbs
      crumbs={[
        { label: copy.breadcrumbWorkspace, href: "/dashboard" },
        ...(projects ? [{ label: copy.breadcrumbProjects, href: "/projects" }] : []),
        { label: current },
      ]}
    />
  );
}

/** Breadcrumb for a project sub-page: Projects / Project / current page. */
export function RecordContext({ id, locale, current }: { id: string; locale: AuthLocale; current: string }) {
  const copy = getProjectCopy(locale);
  return (
    <Crumbs
      crumbs={[
        { label: copy.breadcrumbProjects, href: "/projects" },
        { label: copy.overview, href: `/projects/${id}/overview` },
        { label: current },
      ]}
    />
  );
}
