"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  ArrowUpRightIcon,
  Building2Icon,
  CalendarIcon,
  FlagIcon,
  HashIcon,
  LayoutDashboardIcon,
  RouteIcon,
  XIcon,
} from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import type { ProjectStatus } from "@infraos/shared-types";
import { projectStatusVisual } from "@/lib/design/semantic-colors";
import type { getProjectCopy } from "@/lib/projects/messages";
import { utcDateLabel } from "@/lib/projects/overview-format";
import { canLinkTimeline } from "@/lib/projects/timeline-view";
import type { ProjectSummary } from "@/lib/projects/types";

type ProjectCopy = ReturnType<typeof getProjectCopy>;

export type ProjectQuickViewDrawerProps = {
  project: ProjectSummary | null;
  listQuery: string;
  roleKey: string;
  copy: ProjectCopy;
  statusName: (status: string) => string;
  onClose: () => void;
};

/**
 * Evidence Lens contextual inspector for ProjectTrace Portfolio Explorer.
 * Displays strictly authorized ProjectSummary fields already returned by the server list
 * without issuing speculative fetches or losing table pagination/filter state.
 */
export function ProjectQuickViewDrawer({
  project,
  listQuery,
  roleKey,
  copy,
  statusName,
  onClose,
}: ProjectQuickViewDrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!project) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const qs = listQuery ? `?list=${encodeURIComponent(listQuery)}` : "";
  const typeLabel = copy.types[project.projectType as keyof typeof copy.types] ?? project.projectType;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="evidence-lens-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        data-slot="project-evidence-lens"
        className="flex h-full w-full max-w-[420px] flex-col border-l border-border bg-surface shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded bg-surface-muted px-2 py-0.5 font-mono text-xs font-semibold text-text-secondary">
                <HashIcon aria-hidden="true" className="size-3" />
                {project.projectCode}
              </span>
              <StatusBadge
                variant={projectStatusVisual(project.status as ProjectStatus)}
                label={statusName(project.status)}
                size="sm"
              />
            </div>
            <h2
              id="evidence-lens-title"
              className="text-base font-semibold leading-snug text-text"
            >
              {project.title}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close quick view"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-text-secondary transition-colors hover:bg-surface-muted hover:text-text focus-visible:outline-2"
          >
            <XIcon aria-hidden="true" className="size-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <dl className="divide-y divide-border rounded-lg border border-border bg-background/50">
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
              <dt className="inline-flex items-center gap-1.5 text-text-secondary">
                <Building2Icon aria-hidden="true" className="size-3.5 text-text-muted" />
                <span>{copy.columnAgency}</span>
              </dt>
              <dd className="font-mono text-xs font-medium text-text">
                {project.agencyCode ?? project.agencyId}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
              <dt className="text-text-secondary">{copy.columnType}</dt>
              <dd className="font-medium text-text">{typeLabel}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
              <dt className="inline-flex items-center gap-1.5 text-text-secondary">
                <CalendarIcon aria-hidden="true" className="size-3.5 text-text-muted" />
                <span>{copy.columnStart}</span>
              </dt>
              <dd className="tabular-nums font-medium text-text">
                {utcDateLabel(project.startDate, "—")}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
              <dt className="inline-flex items-center gap-1.5 text-text-secondary">
                <CalendarIcon aria-hidden="true" className="size-3.5 text-text-muted" />
                <span>{copy.columnEnd}</span>
              </dt>
              <dd className="tabular-nums font-medium text-text">
                {utcDateLabel(project.plannedEndDate, "—")}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
              <dt className="text-text-secondary">Revision</dt>
              <dd className="font-mono text-xs text-text-secondary">v{project.revision}</dd>
            </div>
          </dl>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.05em] text-text-muted">
              Project Studio Workspaces
            </p>
            <div className="grid grid-cols-1 gap-2">
              <Link
                href={`/projects/${project.id}/overview${qs}`}
                className="flex min-h-11 items-center justify-between rounded-md border border-border bg-surface px-3.5 py-2.5 text-sm font-medium text-text transition-colors hover:bg-surface-muted"
              >
                <span className="inline-flex items-center gap-2">
                  <LayoutDashboardIcon aria-hidden="true" className="size-4 text-text-muted" />
                  <span>{copy.overview}</span>
                </span>
                <ArrowUpRightIcon aria-hidden="true" className="size-4 text-text-muted" />
              </Link>
              <Link
                href={`/projects/${project.id}/milestones${qs}`}
                className="flex min-h-11 items-center justify-between rounded-md border border-border bg-surface px-3.5 py-2.5 text-sm font-medium text-text transition-colors hover:bg-surface-muted"
              >
                <span className="inline-flex items-center gap-2">
                  <FlagIcon aria-hidden="true" className="size-4 text-text-muted" />
                  <span>{copy.milestones}</span>
                </span>
                <ArrowUpRightIcon aria-hidden="true" className="size-4 text-text-muted" />
              </Link>
              {canLinkTimeline(roleKey) ? (
                <Link
                  href={`/projects/${project.id}/timeline${qs}`}
                  className="flex min-h-11 items-center justify-between rounded-md border border-border bg-surface px-3.5 py-2.5 text-sm font-medium text-text transition-colors hover:bg-surface-muted"
                >
                  <span className="inline-flex items-center gap-2">
                    <RouteIcon aria-hidden="true" className="size-4 text-text-muted" />
                    <span>{copy.timeline}</span>
                  </span>
                  <ArrowUpRightIcon aria-hidden="true" className="size-4 text-text-muted" />
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border bg-surface-muted/40 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-10 items-center rounded-md border border-border bg-surface px-3.5 text-sm font-medium text-text-secondary hover:bg-surface-muted hover:text-text"
          >
            Close
          </button>
          <Link
            href={`/projects/${project.id}/overview${qs}`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <span>Open Studio</span>
            <ArrowUpRightIcon aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </aside>
    </div>
  );
}
