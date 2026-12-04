"use client";

import Link from "next/link";
import { CalendarClockIcon, ClipboardCheckIcon, FolderKanbanIcon, HardHatIcon, LandmarkIcon } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import type { AuthLocale } from "@/lib/auth/types";
import {
  buildActionQueue,
  distribution,
  milestoneCompletionRate,
  prettyStatus,
  progressGap,
  type ContractorWorkspaceLinked,
  type WorkspaceUnlinkedReason,
} from "@/lib/contractors/workspace";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { useContractorWorkspace } from "@/lib/projects/dashboard/use-contractor-workspace";

import { formatColomboDate } from "../data-freshness";

const UNLINKED_COPY: Record<WorkspaceUnlinkedReason, { title: string; description: string }> = {
  unlinked: {
    title: "Your account is not linked to a contractor organisation",
    description: "Organisation membership is assigned only by an authorised administrator. Until then no project data is shown. Contact your administrator.",
  },
  invalid_link: {
    title: "Your organisation link could not be verified",
    description: "The stored organisation reference is invalid, so access is withheld. Ask an administrator to review your account.",
  },
  inactive_organisation: {
    title: "Your contractor organisation is not active",
    description: "Access is withheld while the organisation is suspended, archived or blacklisted. Contact the lead agency.",
  },
};

function Panel({ id, title, icon, aside, children, className = "" }: { id: string; title: string; icon: React.ReactNode; aside?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={`min-w-0 rounded-xl border border-border bg-surface p-5 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {icon}
          <h2 id={id} className="truncate text-base font-semibold text-text">{title}</h2>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Signal({ label, value, note }: { label: string; value: number | string | null; note?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4" data-signal={label}>
      <div className="truncate text-xs font-medium text-text-secondary">{label}</div>
      <div className="mt-2 font-mono text-3xl font-bold tabular-nums tracking-tight text-text">{value ?? "—"}</div>
      {note ? <p className="mt-1 text-xs text-text-muted">{note}</p> : null}
    </div>
  );
}

function Bars({ rows, empty }: { rows: ReturnType<typeof distribution>; empty: string }) {
  if (rows.length === 0) return <p className="text-xs text-text-muted">{empty}</p>;
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.key} className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate text-text-secondary">{prettyStatus(r.key)}</span>
            <span className="font-mono font-semibold tabular-nums text-text">{r.count}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-[var(--chart-1)]" style={{ width: `${r.width}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const pct = (n: number | null) => (n === null ? "—" : `${n}%`);

function Linked({ w, locale }: { w: ContractorWorkspaceLinked; locale: AuthLocale }) {
  const queue = buildActionQueue(w);
  const rate = milestoneCompletionRate(w);
  const upcoming = w.milestones.items.slice(0, 10);
  return (
    <div data-dashboard-role="contractor" data-dashboard-edition="delivery-commitments" data-workspace-state="linked" className="space-y-6">
      {/* Contractor Context Bar */}
      <section aria-labelledby="contractor-workspace-title" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--infra-orange-text)]">{w.organisation.registrationNumber}</span>
            <StatusBadge variant="info" size="sm" label={prettyStatus(w.organisation.status)} />
            <span className="text-xs text-text-muted">{w.organisation.memberCount} authorised {w.organisation.memberCount === 1 ? "member" : "members"}</span>
          </div>
          <h1 id="contractor-workspace-title" className="break-words text-2xl font-bold leading-tight tracking-tight text-text">{w.organisation.name}</h1>
          <p className="text-sm text-text-secondary">
            Delivery &amp; Commitments Workspace · signed in as {w.account.displayName} · {w.counts.activeAssignments} active, {w.counts.completedAssignments} completed assignment(s)
          </p>
        </div>
        <Link href="/projects" className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
          <HardHatIcon className="size-4" aria-hidden="true" />
          <span>Assigned Projects</span>
        </Link>
      </section>

      {/* Delivery Signal Strip */}
      <section aria-label="Delivery signals" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Signal label="Assigned projects" value={w.counts.assignedProjects} note={`${w.counts.activeAssignments} active`} />
        <Signal label="Active commitments" value={w.milestones.open} note="Open milestones" />
        <Signal label="Due in 14 days" value={w.milestones.dueWithin14Days} note={`${w.milestones.overdue} overdue (planned dates)`} />
        <Signal label="Outstanding submissions" value={null} note="No submission register exists yet" />
        <Signal label="Payments" value={null} note="Not available to contractor accounts" />
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Project Delivery Register */}
        <Panel id="contractor-register" title="Project Delivery Register" icon={<FolderKanbanIcon className="size-4 text-[var(--infra-orange-text)]" aria-hidden="true" />} aside={<StatusBadge variant="info" size="sm" label="Reported ≠ Verified" />} className="lg:col-span-8">
          {w.projects.length === 0 ? (
            <EmptyState title="No assigned projects" description="Projects appear here once an authorised officer assigns your organisation." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="text-text-muted">
                  <tr>
                    <th scope="col" className="py-2 pr-3 font-medium">Project</th>
                    <th scope="col" className="py-2 pr-3 font-medium">Status</th>
                    <th scope="col" className="py-2 pr-3 font-medium">Planned</th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">Reported</th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">Verified</th>
                    <th scope="col" className="py-2 font-medium">Assignment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {w.projects.map((p) => {
                    const gap = progressGap(p.reportedProgress, p.verifiedProgress);
                    return (
                      <tr key={p.id} data-project-code={p.projectCode}>
                        <td className="max-w-[16rem] py-2.5 pr-3">
                          <Link href={`/projects/${p.id}`} className="block truncate font-semibold text-text hover:text-link">{p.title}</Link>
                          <span className="font-mono text-[11px] text-text-muted">{p.projectCode}</span>
                        </td>
                        <td className="py-2.5 pr-3"><StatusBadge variant="neutral" size="sm" label={prettyStatus(p.status)} /></td>
                        <td className="whitespace-nowrap py-2.5 pr-3 text-text-secondary">
                          {p.plannedEndDate ? formatColomboDate(p.plannedEndDate, locale) : "—"}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{pct(p.reportedProgress)}</td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums" title={gap !== null && gap > 0 ? `Reported is ${gap} points ahead of verified` : undefined}>
                          {p.verifiedProgress === null ? <span className="text-text-muted">Unverified</span> : pct(p.verifiedProgress)}
                        </td>
                        <td className="py-2.5"><StatusBadge variant={p.assignmentStatus === "ACTIVE" ? "success" : "neutral"} size="sm" label={prettyStatus(p.assignmentStatus)} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        {/* Action Queue */}
        <Panel id="contractor-queue" title="Action Queue" icon={<ClipboardCheckIcon className="size-4 text-text-muted" aria-hidden="true" />} className="lg:col-span-4">
          {queue.length === 0 ? (
            <p className="py-2 text-xs text-text-muted">No overdue or imminent commitments. Required submissions are not tracked by a register yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {queue.map((q) => (
                <li key={q.id} className="space-y-0.5 py-2.5 first:pt-1 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 break-words text-xs font-semibold text-text">{q.title}</span>
                    <StatusBadge variant={q.kind === "overdue" ? "danger" : q.kind === "due" ? "warning" : "info"} size="sm" label={q.kind === "overdue" ? "Overdue" : q.kind === "due" ? "Due soon" : "Verify"} />
                  </div>
                  <div className="truncate text-[11px] text-text-muted">{q.context}{q.dueDate ? ` · ${formatColomboDate(q.dueDate, locale)}` : ""}</div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Commitment Timeline */}
        <Panel id="contractor-timeline" title="Commitment Timeline" icon={<CalendarClockIcon className="size-4 text-text-muted" aria-hidden="true" />} className="lg:col-span-7">
          {upcoming.length === 0 ? (
            <p className="text-xs text-text-muted">No open milestones on your assigned projects.</p>
          ) : (
            <ol className="space-y-2 border-l border-border pl-4">
              {upcoming.map((m) => (
                <li key={m.id} className="relative">
                  <span className={`absolute -left-[21px] top-1.5 size-2 rounded-full ${m.classification === "overdue" ? "bg-[var(--status-danger,#b42318)]" : "bg-[var(--chart-1)]"}`} aria-hidden="true" />
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="break-words text-xs font-semibold text-text">{m.title}</div>
                      <div className="truncate text-[11px] text-text-muted">{m.projectCode} · {m.projectTitle}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-[11px] text-text-secondary">{formatColomboDate(m.plannedEnd, locale)}</div>
                      <StatusBadge variant={m.classification === "overdue" ? "danger" : m.classification === "due" ? "warning" : "neutral"} size="sm" label={prettyStatus(m.classification)} />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        {/* Financial Summary */}
        <Panel id="contractor-finance" title="Financial Summary" icon={<LandmarkIcon className="size-4 text-text-muted" aria-hidden="true" />} className="lg:col-span-5">
          <p className="text-xs text-text-muted">
            Contractor accounts are not granted financial record access, so no payment figures are shown. Nothing is estimated or forecast here.
          </p>
        </Panel>

        {/* Supporting Analytics */}
        <Panel id="contractor-analytics-status" title="Projects by status" icon={<FolderKanbanIcon className="size-4 text-text-muted" aria-hidden="true" />} className="lg:col-span-6">
          <Bars rows={distribution(w.counts.projectsByStatus)} empty="No projects to chart." />
        </Panel>
        <Panel id="contractor-analytics-milestones" title="Milestones by status" icon={<CalendarClockIcon className="size-4 text-text-muted" aria-hidden="true" />} aside={<span className="font-mono text-xs text-text-secondary">{rate === null ? "No milestones" : `${rate}% completed`}</span>} className="lg:col-span-6">
          <Bars rows={distribution(w.milestones.byStatus)} empty="No milestones to chart." />
        </Panel>
      </div>
    </div>
  );
}

/** Contractor — Delivery & Commitments Workspace. Data comes only from the server-scoped /contractors/me/workspace endpoint. */
export function ContractorDashboard({ locale }: { locale: AuthLocale }) {
  const copy = getDashboardCopy(locale);
  const state = useContractorWorkspace();

  if (state.status === "loading") return <LoadingState variant="section" label={copy.loading} />;
  if (state.status === "forbidden") return <ErrorState title={copy.forbidden} />;
  if (state.status === "error") return <ErrorState title={copy.unavailable} onRetry={state.onRetry} />;

  const { data } = state;
  if (!data.linked) {
    const c = UNLINKED_COPY[data.reason];
    return (
      <div data-dashboard-role="contractor" data-dashboard-edition="delivery-commitments" data-workspace-state={data.reason} className="space-y-5">
        <h1 className="text-2xl font-bold tracking-tight text-text">Delivery &amp; Commitments Workspace</h1>
        <EmptyState title={c.title} description={c.description} />
      </div>
    );
  }
  return <Linked w={data} locale={locale} />;
}
