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
} from "@/lib/contractors/workspace";
import { getWorkspaceCopy, type WorkspaceCopy } from "@/lib/contractors/workspace-messages";
import { formatLkr, formatLkrCompact } from "@/lib/finance/money";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { useContractorWorkspace } from "@/lib/projects/dashboard/use-contractor-workspace";

import { formatColomboDate } from "../data-freshness";

function Panel({
  id,
  title,
  icon,
  aside,
  children,
  className = "",
}: {
  id: string;
  title: string;
  icon: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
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

function Signal({ label, value, note, title }: { label: string; value: number | string | null; note?: string; title?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4" data-signal={label} title={title}>
      <div className="truncate text-xs font-medium text-text-secondary">{label}</div>
      <div className="mt-2 font-mono text-2xl font-bold tabular-nums tracking-tight text-text sm:text-[26px]">{value ?? "—"}</div>
      {note ? <p className="mt-1 text-xs text-text-muted">{note}</p> : null}
    </div>
  );
}

function Bars({ rows, empty }: { rows: ReturnType<typeof distribution>; empty: string }) {
  if (rows.length === 0) return <p className="text-xs text-text-muted">{empty}</p>;
  return (
    <ul className="space-y-2.5">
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

const paymentVariant = (status: string): "success" | "warning" | "info" | "danger" | "neutral" => {
  if (status === "PAID") return "success";
  if (status === "APPROVED") return "info";
  if (status === "PENDING") return "warning";
  if (status === "REJECTED" || status === "REVERSED") return "danger";
  return "neutral";
};

function FinanceSection({ w, locale, t }: { w: ContractorWorkspaceLinked; locale: AuthLocale; t: WorkspaceCopy }) {
  if (!w.finance.available) {
    return (
      <Panel id="contractor-finance" title={t.finance.title} icon={<LandmarkIcon className="size-4 text-text-muted" aria-hidden="true" />} className="lg:col-span-5">
        <p className="text-xs text-text-muted">{t.finance.unavailable}</p>
      </Panel>
    );
  }
  const f = w.finance;
  return (
    <Panel
      id="contractor-finance"
      title={t.finance.title}
      icon={<LandmarkIcon className="size-4 text-[var(--infra-orange-text)]" aria-hidden="true" />}
      aside={<StatusBadge variant="warning" size="sm" label={t.finance.provisionalBadge} />}
      className="lg:col-span-5"
    >
      <div className="mb-3 grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2">
          <div className="text-[11px] font-medium text-text-muted">{t.finance.paidTotal}</div>
          <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-text" title={formatLkr(f.totalPaidMinor, locale)}>
            {formatLkrCompact(f.totalPaidMinor, locale, t.finance.units)}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2">
          <div className="text-[11px] font-medium text-text-muted">{t.finance.approvedTotal}</div>
          <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-text" title={formatLkr(f.totalApprovedUnpaidMinor, locale)}>
            {formatLkrCompact(f.totalApprovedUnpaidMinor, locale, t.finance.units)}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2">
          <div className="text-[11px] font-medium text-text-muted">{t.finance.pendingTotal}</div>
          <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-text" title={formatLkr(f.totalPendingMinor, locale)}>
            {formatLkrCompact(f.totalPendingMinor, locale, t.finance.units)}
          </div>
        </div>
      </div>

      {f.items.length === 0 ? (
        <p className="py-2 text-xs text-text-muted">{t.finance.empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[440px] text-left text-xs">
            <thead className="text-text-muted">
              <tr>
                <th scope="col" className="py-1.5 pr-2 font-medium">{t.finance.colPayment}</th>
                <th scope="col" className="py-1.5 pr-2 font-medium">{t.finance.colProject}</th>
                <th scope="col" className="py-1.5 pr-2 font-medium">{t.finance.colStatus}</th>
                <th scope="col" className="py-1.5 text-right font-medium">{t.finance.colAmount}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {f.items.slice(0, 6).map((p) => (
                <tr key={p.id}>
                  <td className="py-2 pr-2">
                    <div className="font-mono font-semibold text-text">{p.paymentNo ?? p.invoiceReference ?? "—"}</div>
                    <div className="text-[11px] text-text-muted">{prettyStatus(p.paymentType)} · {formatColomboDate(p.date, locale)}</div>
                  </td>
                  <td className="max-w-[9rem] py-2 pr-2">
                    <div className="truncate font-medium text-text">{p.projectCode}</div>
                  </td>
                  <td className="py-2 pr-2">
                    <StatusBadge variant={paymentVariant(p.status)} size="sm" label={prettyStatus(p.status)} />
                  </td>
                  <td className="whitespace-nowrap py-2 text-right font-mono font-semibold tabular-nums text-text">
                    {formatLkr(p.amountMinor, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-[11px] text-text-muted">{t.finance.provisionalNote}</p>
    </Panel>
  );
}

function Linked({ w, locale, t }: { w: ContractorWorkspaceLinked; locale: AuthLocale; t: WorkspaceCopy }) {
  const queue = buildActionQueue(w);
  const rate = milestoneCompletionRate(w);
  const upcoming = w.milestones.items.slice(0, 10);
  const memberLabel = w.organisation.memberCount === 1 ? t.memberSingular : t.memberPlural;
  const paymentSignalValue = w.finance.available ? formatLkrCompact(w.finance.totalPaidMinor, locale, t.finance.units) : null;
  const paymentSignalNote = w.finance.available
    ? w.finance.countsByStatus.PENDING
      ? `${w.finance.countsByStatus.PENDING} ${t.signals.paymentsPendingSuffix}`
      : t.finance.provisionalBadge
    : t.signals.paymentsUnavailable;

  return (
    <div data-dashboard-role="contractor" data-dashboard-edition="delivery-commitments" data-workspace-state="linked" className="space-y-6">
      {/* Contractor Context Bar */}
      <section aria-labelledby="contractor-workspace-title" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--infra-orange-text)]">{w.organisation.registrationNumber}</span>
            <StatusBadge variant="info" size="sm" label={prettyStatus(w.organisation.status)} />
            <span className="text-xs text-text-muted">{w.organisation.memberCount} {memberLabel}</span>
          </div>
          <h1 id="contractor-workspace-title" className="break-words text-2xl font-bold leading-tight tracking-tight text-text">{w.organisation.name}</h1>
          <p className="text-sm text-text-secondary">
            {t.title} · {t.signedInAs} {w.account.displayName} · {w.counts.activeAssignments} {t.activeLabel}, {w.counts.completedAssignments} {t.completedLabel} {t.assignmentsLabel}
          </p>
        </div>
        <Link href="/projects" className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
          <HardHatIcon className="size-4" aria-hidden="true" />
          <span>{t.assignedProjectsButton}</span>
        </Link>
      </section>

      {/* Delivery Signal Strip */}
      <section aria-label={t.signals.ariaLabel} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Signal label={t.signals.assignedProjects} value={w.counts.assignedProjects} note={`${w.counts.activeAssignments} ${t.signals.activeSuffix}`} />
        <Signal label={t.signals.activeCommitments} value={w.milestones.open} note={t.signals.openMilestones} />
        <Signal label={t.signals.dueIn14Days} value={w.milestones.dueWithin14Days} note={`${w.milestones.overdue} ${t.signals.overduePlanned}`} />
        <Signal label={t.signals.outstandingSubmissions} value={null} note={t.signals.noSubmissionRegister} />
        <Signal
          label={t.signals.paymentsPaid}
          value={paymentSignalValue}
          note={paymentSignalNote}
          title={w.finance.available ? formatLkr(w.finance.totalPaidMinor, locale) : undefined}
        />
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Project Delivery Register */}
        <Panel id="contractor-register" title={t.register.title} icon={<FolderKanbanIcon className="size-4 text-[var(--infra-orange-text)]" aria-hidden="true" />} aside={<StatusBadge variant="info" size="sm" label={t.register.badge} />} className="lg:col-span-8">
          {w.projects.length === 0 ? (
            <EmptyState title={t.register.emptyTitle} description={t.register.emptyDescription} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="text-text-muted">
                  <tr>
                    <th scope="col" className="py-2 pr-3 font-medium">{t.register.colProject}</th>
                    <th scope="col" className="py-2 pr-3 font-medium">{t.register.colStatus}</th>
                    <th scope="col" className="py-2 pr-3 font-medium">{t.register.colPlanned}</th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">{t.register.colReported}</th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">{t.register.colVerified}</th>
                    <th scope="col" className="py-2 font-medium">{t.register.colAssignment}</th>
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
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums" title={gap !== null && gap > 0 ? t.register.gapTooltip.replace("{gap}", String(gap)) : undefined}>
                          {p.verifiedProgress === null ? <span className="text-text-muted">{t.register.unverified}</span> : pct(p.verifiedProgress)}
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
        <Panel id="contractor-queue" title={t.queue.title} icon={<ClipboardCheckIcon className="size-4 text-text-muted" aria-hidden="true" />} className="lg:col-span-4">
          {queue.length === 0 ? (
            <p className="py-2 text-xs text-text-muted">{t.queue.empty}</p>
          ) : (
            <ul className="divide-y divide-border">
              {queue.map((q) => (
                <li key={q.id} className="space-y-0.5 py-2.5 first:pt-1 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 break-words text-xs font-semibold text-text">{q.title}</span>
                    <StatusBadge
                      variant={q.kind === "overdue" ? "danger" : q.kind === "due" ? "warning" : "info"}
                      size="sm"
                      label={q.kind === "overdue" ? t.queue.overdue : q.kind === "due" ? t.queue.dueSoon : t.queue.verify}
                    />
                  </div>
                  <div className="truncate text-[11px] text-text-muted">{q.context}{q.dueDate ? ` · ${formatColomboDate(q.dueDate, locale)}` : ""}</div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Commitment Timeline */}
        <Panel id="contractor-timeline" title={t.timeline.title} icon={<CalendarClockIcon className="size-4 text-text-muted" aria-hidden="true" />} className="lg:col-span-7">
          {upcoming.length === 0 ? (
            <p className="text-xs text-text-muted">{t.timeline.empty}</p>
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
        <FinanceSection w={w} locale={locale} t={t} />

        {/* Supporting Analytics */}
        <Panel id="contractor-analytics-status" title={t.analytics.projectsByStatus} icon={<FolderKanbanIcon className="size-4 text-text-muted" aria-hidden="true" />} className="lg:col-span-6">
          <Bars rows={distribution(w.counts.projectsByStatus)} empty={t.analytics.noProjects} />
        </Panel>
        <Panel
          id="contractor-analytics-milestones"
          title={t.analytics.milestonesByStatus}
          icon={<CalendarClockIcon className="size-4 text-text-muted" aria-hidden="true" />}
          aside={<span className="font-mono text-xs text-text-secondary">{rate === null ? t.analytics.noMilestonesShort : t.analytics.completedPct.replace("{pct}", String(rate))}</span>}
          className="lg:col-span-6"
        >
          <Bars rows={distribution(w.milestones.byStatus)} empty={t.analytics.noMilestones} />
        </Panel>
      </div>
    </div>
  );
}

/** Contractor — Delivery & Commitments Workspace. Data comes only from the server-scoped /contractors/me/workspace endpoint. */
export function ContractorDashboard({ locale }: { locale: AuthLocale }) {
  const copy = getDashboardCopy(locale);
  const t = getWorkspaceCopy(locale);
  const state = useContractorWorkspace();

  if (state.status === "loading") return <LoadingState variant="section" label={copy.loading} />;
  if (state.status === "forbidden") return <ErrorState title={copy.forbidden} />;
  if (state.status === "error") return <ErrorState title={copy.unavailable} onRetry={state.onRetry} />;

  const { data } = state;
  if (!data.linked) {
    const c = t.unlinked[data.reason];
    return (
      <div data-dashboard-role="contractor" data-dashboard-edition="delivery-commitments" data-workspace-state={data.reason} className="space-y-5">
        <h1 className="text-2xl font-bold tracking-tight text-text">{t.title}</h1>
        <EmptyState title={c.title} description={c.description} />
      </div>
    );
  }
  return <Linked w={data} locale={locale} t={t} />;
}
