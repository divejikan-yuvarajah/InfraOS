"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { DownloadIcon, RefreshCwIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { KpiCard } from "@/components/common/kpi-card";
import { StatusBadge } from "@/components/common/status-badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { fetchAgencies } from "@/lib/admin-agencies/api";
import { ApiError } from "@/lib/api/client";
import { downloadCsv, fetchPortfolio, fetchSummary } from "@/lib/finance/api";
import { formatLkr, percentFromBp, ppFromTenths } from "@/lib/finance/money";
import { getFinanceCopy, type Copy } from "@/lib/finance/messages";
import { canHintFinance, useFinanceKeys } from "@/lib/finance/session";
import { FLAG_CODES, type PortfolioRow } from "@/lib/finance/types";
import { useUrlParams } from "@/lib/finance/url-state";
import { DATE_PRESETS, fill, flagText, presetRange } from "@/lib/finance/view";
import { useWorkspaceLocale } from "@/lib/i18n/workspace-locale";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import { dashboardStatusLabel } from "@/lib/projects/dashboard-view";
import type { AuthLocale } from "@/lib/auth/types";

import { SpendQuadrant } from "./spend-quadrant";
import { Chip, DualBar, MoneyText, PaymentChip, ExpenseChip, RecordingNote, SeverityChip } from "./finance-ui";
import type { PaymentStatus, ExpenseStatus } from "@/lib/finance/types";

const PROJECT_STATUSES = ["APPROVED", "ACTIVE", "ON_HOLD", "DELAYED", "COMPLETED"] as const;
const SORTS = ["code", "budget", "utilization", "gap"] as const;
type Common = { copy: Copy; locale: AuthLocale };

function FinKpi({ label, value, hint, active, onClick, href, ariaLabel, loading }: { label: string; value?: React.ReactNode; hint?: string; active?: boolean; onClick?: () => void; href?: string; ariaLabel?: string; loading?: boolean }) {
  const card = <KpiCard label={label} value={value} helperText={hint} loading={loading} className={active ? "border-primary" : undefined} />;
  const cls = "block w-full rounded-lg text-left focus-visible:outline-2 focus-visible:outline-ring";
  if (href) return <Link href={href} className={cls}>{card}</Link>;
  if (onClick) return <button type="button" onClick={onClick} aria-pressed={active} aria-label={ariaLabel} className={cls}>{card}</button>;
  return card;
}

function ProjectDrawer({ row, copy, locale, onClose }: Common & { row: PortfolioRow | null; onClose: () => void }) {
  return (
    <Sheet open={row !== null} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md" data-slot="finance-evidence-lens">
        <SheetHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            {row?.code ? (
              <span className="rounded bg-surface-muted px-2 py-0.5 font-mono text-xs font-semibold text-text-secondary">
                {row.code}
              </span>
            ) : null}
            <StatusBadge variant="neutral" label="Stored PAID · Provisional" size="sm" />
          </div>
          <SheetTitle className="text-base">{row?.title ?? copy.dashboard.drawer.title}</SheetTitle>
          <SheetDescription>{row?.contractor ?? copy.dashboard.drawer.title}</SheetDescription>
        </SheetHeader>
        {row ? (
          <div className="fin-drawer-body space-y-4 pt-4">
            <dl className="divide-y divide-border rounded-lg border border-border bg-background/50 text-sm">
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5"><dt className="text-text-secondary">{copy.dashboard.table.budget}</dt><dd className="tabular-nums font-semibold text-text"><MoneyText minor={row.budgetMinor} locale={locale} /></dd></div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5"><dt className="text-text-secondary">{copy.dashboard.table.committed}</dt><dd className="tabular-nums font-semibold text-text"><MoneyText minor={row.committedMinor} locale={locale} /></dd></div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5"><dt className="text-text-secondary">{copy.dashboard.table.paid}</dt><dd className="tabular-nums font-semibold text-[var(--status-success-fg)]"><MoneyText minor={row.paidMinor} locale={locale} /></dd></div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5"><dt className="text-text-secondary">{copy.kpi.pending}</dt><dd className="tabular-nums font-semibold text-[var(--status-warning-fg)]"><MoneyText minor={row.pendingMinor} locale={locale} /></dd></div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5"><dt className="text-text-secondary">{copy.dashboard.table.utilization}</dt><dd className="tabular-nums font-medium text-text">{percentFromBp(row.utilizationBp)}</dd></div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5"><dt className="text-text-secondary">{copy.intel.gap}</dt><dd className="tabular-nums font-medium text-text">{row.gapTenths === null ? copy.intel.notEnough : ppFromTenths(row.gapTenths)}</dd></div>
              {row.contractor ? <div className="flex items-center justify-between gap-3 px-3.5 py-2.5"><dt className="text-text-secondary">{copy.dashboard.table.contractor}</dt><dd className="font-medium text-text">{row.contractor}</dd></div> : null}
            </dl>
            <DualBar financialBp={row.financialBp} physicalBp={row.physicalBp} basis={row.basis} copy={copy} />
            <div className="ctr-chips">
              {row.flags.length === 0 ? <span className="ctr-small">{copy.flags.none}</span> : row.flags.map((f) => <Chip key={f.code} tone={f.severity === "HIGH" ? "critical" : f.severity === "MEDIUM" ? "pending" : "neutral"}>{flagText(copy, { code: f.code, params: {} }, locale).label} · {copy.flags.confidence[f.confidence]}</Chip>)}
            </div>
            <Link className="ctr-btn is-primary w-full justify-center" href={`/projects/${row.id}/finance`}>{copy.common.openFinance}</Link>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

export function FinanceDashboard() {
  const url = useUrlParams();
  const keys = useFinanceKeys();
  const [locale] = useWorkspaceLocale();
  const copy = getFinanceCopy(locale);
  const dash = getDashboardCopy(locale);
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<"chart" | "table">("chart");
  const [search, setSearch] = useState(url.get("q"));
  const canManage = keys.roleKey === "SUPER_ADMIN" || keys.roleKey === "GOV_ADMIN";

  const from = url.get("from"), to = url.get("to"), agency = url.get("agency");
  const summary = useQuery({ queryKey: keys.key("summary", from, to, agency), queryFn: ({ signal }) => fetchSummary({ dateFrom: from || undefined, dateTo: to || undefined, agencyId: agency || undefined }, signal), retry: false });
  const agencies = useQuery({ queryKey: keys.key("agencies"), queryFn: () => fetchAgencies({ page: 1 }), enabled: canManage, retry: false, staleTime: 60_000 });
  const status = url.get("status"), flag = url.get("flag"), basis = url.get("basis"), sort = (SORTS as readonly string[]).includes(url.get("sort")) ? url.get("sort") : "code", over = url.get("over") === "1", page = url.page;
  const request = { q: url.get("q") || undefined, agencyId: agency || undefined, status: status || undefined, flag: flag || undefined, overBudget: over || undefined, basis: basis || undefined, sort, page, limit: 20 };
  const table = useQuery({ queryKey: keys.key("portfolio", JSON.stringify(request)), queryFn: ({ signal }) => fetchPortfolio(request, signal), retry: false, placeholderData: (p) => p });
  // The quadrant plots the filtered portfolio (first 50 rows by the current sort), never invented points.
  const plot = useQuery({ queryKey: keys.key("portfolio-plot", JSON.stringify({ ...request, page: 1, limit: 50 })), queryFn: ({ signal }) => fetchPortfolio({ ...request, page: 1, limit: 50 }, signal), retry: false, placeholderData: (p) => p });
  const exp = useMutation({ mutationFn: (k: "payments" | "expenses") => downloadCsv(k, { dateFrom: from || undefined, dateTo: to || undefined, agencyId: k === "payments" ? agency || undefined : undefined }), onSuccess: (n) => toast.success(fill(copy.dashboard.exported, { n })), onError: () => toast.error(copy.dashboard.exportFailed) });
  const s = summary.data;
  const rows = table.data?.rows ?? [];
  const selectedRow = (plot.data?.rows ?? rows).find((r) => r.id === selected) ?? null;
  const pages = Math.max(1, Math.ceil((table.data?.total ?? 0) / 20));
  const statusLabel = (v: string) => dashboardStatusLabel(v, dash);
  const inboxTotal = (s?.inbox.payments ?? 0) + (s?.inbox.expenses ?? 0) + (s?.inbox.revisions ?? 0);
  const hasApprover = s ? s.inbox.payments !== null || s.inbox.expenses !== null || s.inbox.revisions !== null : false;
  const err = (e: unknown) => (e instanceof ApiError ? (e.status === 403 ? copy.common.forbidden : copy.common.unavailable) : e ? copy.common.unavailable : null);
  const preset = (p: (typeof DATE_PRESETS)[number]) => { const r = presetRange(p); url.set({ from: r.dateFrom ?? null, to: r.dateTo ?? null }); };
  const activePreset = DATE_PRESETS.find((p) => { const r = presetRange(p); return (r.dateFrom ?? "") === from && (r.dateTo ?? "") === to; });

  const headerBtn = "type-label inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted";

  return (
    <StaffWorkspaceShell
      title={copy.dashboard.title}
      subtitle={copy.subtitle}
      wide
      breadcrumbs={[{ label: copy.breadcrumbWorkspace, href: "/dashboard" }, { label: copy.title }]}
      context={s ? <StatusBadge variant="neutral" size="sm" label={s.scope === "platform" ? copy.scope.platform : copy.scope.agencies} /> : undefined}
      actions={
        <>
          <button type="button" className={headerBtn} onClick={() => { void summary.refetch(); void table.refetch(); void plot.refetch(); }}>
            <RefreshCwIcon className="size-4" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          {canHintFinance(keys.roleKey) ? (
            <Popover>
              <PopoverTrigger asChild>
                <button type="button" className={headerBtn}>
                  <DownloadIcon className="size-4" aria-hidden="true" />
                  <span>{copy.dashboard.export}</span>
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-56">
                <div className="ctr-menu" role="menu">
                  <button type="button" role="menuitem" disabled={exp.isPending} onClick={() => exp.mutate("payments")}>{copy.dashboard.exportPayments}</button>
                  <button type="button" role="menuitem" disabled={exp.isPending} onClick={() => exp.mutate("expenses")}>{copy.dashboard.exportExpenses}</button>
                </div>
              </PopoverContent>
            </Popover>
          ) : null}
          <Link className="type-label inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-primary-foreground hover:bg-primary/90" href="/finance/payments">
            {copy.kpi.paid} &amp; Payments
          </Link>
        </>
      }
    >
      <div className={hasApprover && inboxTotal > 0 ? "pb-24" : undefined}>
      <div className="ctr">
        {locale !== "en" ? <p className="ctr-small">{copy.nativeReview}</p> : null}
        <RecordingNote copy={copy} />

        <form className="rounded-lg border border-border bg-surface ctr-filters" aria-label={copy.dashboard.dateRange} onSubmit={(e) => e.preventDefault()}>
          <div className="ctr-filter-row">
            <div className="ctr-field" role="group" aria-label={copy.dashboard.dateRange} style={{ flex: "2 1 18rem" }}>
              <span className="ctr-label">{copy.dashboard.dateRange}</span>
              <div className="fin-tabs">
                {DATE_PRESETS.map((p) => <button key={p} type="button" aria-pressed={activePreset === p} onClick={() => preset(p)}>{copy.dashboard.presets[p]}</button>)}
              </div>
            </div>
            <div className="ctr-field"><label htmlFor="fd-from">{copy.dashboard.from}</label><input id="fd-from" type="date" className="ctr-input" value={from} onChange={(e) => url.set({ from: e.target.value })} /></div>
            <div className="ctr-field"><label htmlFor="fd-to">{copy.dashboard.to}</label><input id="fd-to" type="date" className="ctr-input" value={to} onChange={(e) => url.set({ to: e.target.value })} /></div>
            {canManage ? (
              <div className="ctr-field"><label htmlFor="fd-agency">{copy.dashboard.agency}</label>
                <select id="fd-agency" className="ctr-input" value={agency} onChange={(e) => url.set({ agency: e.target.value })}><option value="">{copy.common.any}</option>{(agencies.data?.agencies ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
            ) : null}
          </div>
        </form>

        {hasApprover && s ? (
          <section className="rounded-lg border border-border bg-surface ctr-panel" aria-label={copy.dashboard.inbox.title}>
            <h2>{copy.dashboard.inbox.title}</h2>
            {inboxTotal === 0 ? <p className="ctr-small">{copy.dashboard.inbox.none}</p> : (
              <div className="ctr-row">
                {s.inbox.payments ? <Link className="ctr-btn" href="/finance/payments?tab=mine">{fill(copy.dashboard.inbox.payments, { n: s.inbox.payments })} · {copy.dashboard.inbox.review}</Link> : null}
                {s.inbox.expenses ? <Link className="ctr-btn" href="/finance/expenses?tab=needs">{fill(copy.dashboard.inbox.expenses, { n: s.inbox.expenses })} · {copy.dashboard.inbox.review}</Link> : null}
                {s.inbox.revisionProjects.map((r) => <Link key={r.projectId} className="ctr-btn" href={`/projects/${r.projectId}/finance?tab=budget`}>{r.code} #{r.sequence} · {copy.dashboard.inbox.review}</Link>)}
                {s.inbox.revisions && s.inbox.revisions > s.inbox.revisionProjects.length ? <span className="ctr-small">{fill(copy.dashboard.inbox.revisions, { n: s.inbox.revisions })}</span> : null}
              </div>
            )}
            <p className="ctr-small">{copy.dashboard.inbox.own}</p>
          </section>
        ) : null}

        {summary.error ? <div role="alert" className="rounded-lg border border-border bg-surface ctr-panel"><p className="ctr-error">{err(summary.error)}</p><div><button type="button" className="ctr-btn" onClick={() => void summary.refetch()}>{copy.common.retry}</button></div></div> : null}
        <section
          data-slot="fiscal-signal-strip"
          role="group"
          aria-label={copy.title}
          className="overflow-hidden rounded-lg border border-border bg-surface"
        >
          <div className="grid grid-cols-2 divide-y divide-border lg:grid-cols-5 lg:divide-x lg:divide-y-0">
          {summary.isLoading ? (
            [0, 1, 2, 3, 4].map((i) => <FinKpi key={i} label={copy.title} loading />)
          ) : s ? (
            <>
              <FinKpi
                label={copy.kpi.budget}
                value={<MoneyText minor={s.totals.budgetMinor} locale={locale} compact copy={copy} />}
                hint={copy.kpi.budgetHint}
                active={sort === "budget"}
                onClick={() => url.set({ sort: "budget" })}
                ariaLabel={`${copy.kpi.budget}: ${s.totals.budgetMinor === null ? copy.money.unavailable : formatLkr(s.totals.budgetMinor, locale)}. ${copy.kpi.filter}`}
              />
              <FinKpi
                label={copy.kpi.committed}
                value={<MoneyText minor={s.totals.committedMinor} locale={locale} compact copy={copy} />}
                hint={`${copy.kpi.committedHint} · ${percentFromBp(s.totals.utilizationBp)}`}
                active={sort === "utilization"}
                onClick={() => url.set({ sort: "utilization" })}
                ariaLabel={`${copy.kpi.committed}: ${s.totals.committedMinor === null ? copy.money.unavailable : formatLkr(s.totals.committedMinor, locale)}. ${copy.kpi.filter}`}
              />
              <FinKpi
                label={copy.kpi.paid}
                value={<MoneyText minor={s.totals.paidMinor} locale={locale} compact copy={copy} />}
                hint={copy.kpi.paidHint}
                href="/finance/payments?tab=paid"
              />
              <FinKpi
                label={copy.kpi.pending}
                value={<MoneyText minor={s.totals.pendingMinor} locale={locale} compact copy={copy} />}
                hint={copy.kpi.pendingHint}
                href="/finance/payments?tab=pending"
              />
              <FinKpi
                label={copy.kpi.remaining}
                value={<MoneyText minor={s.totals.remainingMinor} locale={locale} compact copy={copy} />}
                hint={copy.kpi.remainingHint}
                active={over}
                onClick={() => url.set({ over: over ? null : "1" })}
                ariaLabel={`${copy.kpi.remaining}: ${s.totals.remainingMinor === null ? copy.money.unavailable : formatLkr(s.totals.remainingMinor, locale)}. ${copy.kpi.filter}`}
              />
            </>
          ) : null}
          </div>
          <div
            data-slot="provisional-paid-note"
            className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-muted/40 px-4 py-2 text-xs text-text-secondary"
          >
            <span>Stored PAID figures are provisional recorded payments, not bank-reconciled expenditure.</span>
            {s?.truncated ? <span className="font-medium text-[var(--status-warning-fg)]">{fill(copy.dashboard.table.truncated, { n: 500 })}</span> : null}
          </div>
        </section>

        <section className="rounded-lg border border-border bg-surface ctr-panel" aria-label={copy.dashboard.quadrant.title}>
          <div className="ctr-bar"><h2>{copy.dashboard.quadrant.title}</h2>
            <button type="button" className="ctr-btn" onClick={() => setView(view === "chart" ? "table" : "chart")}>{view === "chart" ? copy.dashboard.quadrant.toTable : copy.dashboard.quadrant.toChart}</button></div>
          {plot.isLoading ? <p className="ctr-small" role="status">{copy.common.loading}</p> : view === "chart" ? <SpendQuadrant rows={plot.data?.rows ?? []} copy={copy} onSelect={setSelected} selectedId={selected} /> : <p className="ctr-small">{copy.dashboard.table.title}: {plot.data?.total ?? 0}</p>}
        </section>

        <section className="rounded-lg border border-border bg-surface ctr-panel" aria-label={copy.dashboard.table.title}>
          <h2>{copy.dashboard.table.title}</h2>
          <form className="ctr-filter-row" onSubmit={(e) => { e.preventDefault(); url.set({ q: search }); }} aria-label={copy.dashboard.table.title}>
            <div className="ctr-field is-wide"><label htmlFor="pt-q">{copy.dashboard.table.search}</label><input id="pt-q" className="ctr-input" value={search} maxLength={80} onChange={(e) => setSearch(e.target.value)} onBlur={() => url.set({ q: search })} /></div>
            <div className="ctr-field"><label htmlFor="pt-st">{copy.dashboard.table.status}</label><select id="pt-st" className="ctr-input" value={status} onChange={(e) => url.set({ status: e.target.value })}><option value="">{copy.common.any}</option>{PROJECT_STATUSES.map((v) => <option key={v} value={v}>{statusLabel(v)}</option>)}</select></div>
            <div className="ctr-field"><label htmlFor="pt-fl">{copy.dashboard.table.flag}</label><select id="pt-fl" className="ctr-input" value={flag} onChange={(e) => url.set({ flag: e.target.value })}><option value="">{copy.common.any}</option>{FLAG_CODES.map((c) => <option key={c} value={c}>{copy.flags.code[c].label}</option>)}</select></div>
            <div className="ctr-field"><label htmlFor="pt-ba">{copy.dashboard.table.basis}</label><select id="pt-ba" className="ctr-input" value={basis} onChange={(e) => url.set({ basis: e.target.value })}><option value="">{copy.common.any}</option>{(["VERIFIED_INSPECTION", "REPORTED_UNVERIFIED", "NONE"] as const).map((b) => <option key={b} value={b}>{copy.basis[b]}</option>)}</select></div>
            <div className="ctr-field"><label htmlFor="pt-so">{copy.dashboard.table.sort}</label><select id="pt-so" className="ctr-input" value={sort} onChange={(e) => url.set({ sort: e.target.value })}>{SORTS.map((v) => <option key={v} value={v}>{v === "code" ? copy.dashboard.table.sortCode : v === "budget" ? copy.dashboard.table.sortBudget : v === "utilization" ? copy.dashboard.table.sortUtilization : copy.dashboard.table.sortGap}</option>)}</select></div>
            <label className="ctr-check"><input type="checkbox" checked={over} onChange={(e) => url.set({ over: e.target.checked ? "1" : null })} />{copy.dashboard.table.overBudget}</label>
            <button type="button" className="ctr-btn" onClick={() => { setSearch(""); url.set({ q: null, status: null, flag: null, basis: null, sort: null, over: null }); }}>{copy.common.clearAll}</button>
          </form>
          <p className="ctr-small" role="status" aria-live="polite">{table.data ? fill(copy.dashboard.table.count, { n: table.data.total }) : " "}</p>
          {table.isLoading ? <p className="ctr-small">{copy.common.loading}</p> : null}
          {table.error ? <div role="alert"><p className="ctr-error">{err(table.error)}</p><button type="button" className="ctr-btn" onClick={() => void table.refetch()}>{copy.common.retry}</button></div> : null}
          {table.data && rows.length === 0 ? <p className="ctr-small">{copy.dashboard.table.empty}</p> : null}
          {rows.length ? (
            <div style={{ overflowX: "auto" }}>
              <table className="fin-table is-cards" aria-label={copy.dashboard.table.title}>
                <thead><tr><th scope="col">{copy.dashboard.table.project}</th><th scope="col">{copy.dashboard.table.contractor}</th><th scope="col" className="fin-right">{copy.dashboard.table.budget}</th><th scope="col" className="fin-right">{copy.dashboard.table.committed}</th><th scope="col" className="fin-right">{copy.dashboard.table.paid}</th><th scope="col">{copy.dashboard.table.utilization}</th><th scope="col">{copy.dashboard.table.progress}</th><th scope="col">{copy.dashboard.table.flags}</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td><Link href={`/projects/${r.id}/finance`} style={{ fontWeight: 700 }}><span className="font-medium tabular-nums">{r.code}</span> {r.title}</Link><div className="ctr-small">{statusLabel(r.status)}</div></td>
                      <td>{r.contractor ?? "—"}</td>
                      <td className="fin-right"><MoneyText minor={r.budgetMinor} locale={locale} compact copy={copy} /></td><td className="fin-right"><MoneyText minor={r.committedMinor} locale={locale} compact copy={copy} /></td><td className="fin-right"><MoneyText minor={r.paidMinor} locale={locale} compact copy={copy} /></td>
                      <td><span className="fin-bar" style={{ width: "6rem" }} role="img" aria-label={percentFromBp(r.utilizationBp)}><b className="is-fin" style={{ width: `${Math.min(100, (r.utilizationBp ?? 0) / 100)}%`, background: (r.utilizationBp ?? 0) > 10000 ? "var(--status-danger-fg)" : undefined }} /></span> <span className="ctr-num ctr-small">{percentFromBp(r.utilizationBp)}</span></td>
                      <td><DualBar financialBp={r.financialBp} physicalBp={r.physicalBp} basis={r.basis} copy={copy} /></td>
                      <td><div className="ctr-chips">{r.flags.slice(0, 2).map((f) => <Chip key={f.code} tone={f.severity === "HIGH" ? "critical" : f.severity === "MEDIUM" ? "pending" : "neutral"}>{copy.flags.code[f.code].label}</Chip>)}{r.flags.length > 2 ? <span className="ctr-tag">{fill(copy.dashboard.table.moreFlags, { n: r.flags.length - 2 })}</span> : null}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {pages > 1 ? (
            <div className="ctr-row" style={{ justifyContent: "space-between" }}>
              <button type="button" className="ctr-btn" disabled={page <= 1} onClick={() => url.set({ page: String(page - 1) })}>{copy.common.previous}</button>
              <span className="ctr-small">{copy.common.page} {page} {copy.common.of} {pages}</span>
              <button type="button" className="ctr-btn" disabled={page >= pages} onClick={() => url.set({ page: String(page + 1) })}>{copy.common.next}</button>
            </div>
          ) : null}
        </section>

        <div className="ctr-cols">
          <section className="rounded-lg border border-border bg-surface ctr-panel" aria-label={copy.dashboard.topFlags.title}>
            <h2>{copy.dashboard.topFlags.title}</h2>
            {s && s.topFlags.length === 0 ? <p className="ctr-small">{copy.flags.none}</p> : null}
            {s?.topFlags.map((t) => {
              const f = flagText(copy, { code: t.flag.code, params: t.flag.params }, locale);
              return (
                <div key={`${t.projectId}-${t.flag.code}`} className="ctr-match">
                  <SeverityChip severity={t.flag.severity} copy={copy} /><Link href={`/projects/${t.projectId}/finance`} style={{ fontWeight: 700 }}>{t.code}</Link><span>{f.label}</span><Chip tone={t.flag.confidence === "CONFIRMED" ? "success" : "pending"}>{copy.flags.confidence[t.flag.confidence]}</Chip>
                  <span className="ctr-small" style={{ flexBasis: "100%" }}>{f.reason}</span>
                </div>
              );
            })}
          </section>
          <section className="rounded-lg border border-border bg-surface ctr-panel" aria-label={copy.dashboard.recent.title}>
            <h2>{copy.dashboard.recent.title}</h2>
            {s && s.recent.length === 0 ? <p className="ctr-small">{copy.dashboard.recent.empty}</p> : null}
            {s?.recent.map((r) => (
              <div key={`${r.kind}-${r.id}`} className="ctr-match">
                <span className="font-medium tabular-nums">{r.number ?? r.id.slice(-6)}</span><span>{r.projectCode}</span><MoneyText minor={r.amountMinor} locale={locale} />
                {r.kind === "payment" ? <PaymentChip status={r.status as PaymentStatus} copy={copy} /> : <ExpenseChip status={r.status as ExpenseStatus} copy={copy} />}
                <Link className="ctr-btn is-ghost" href={r.kind === "payment" ? "/finance/payments?tab=all" : "/finance/expenses?tab=all"}>{copy.common.view}</Link>
              </div>
            ))}
          </section>
        </div>
      </div>
      </div>
      {hasApprover && inboxTotal > 0 ? <div className="fin-sticky-bar"><Link className="ctr-btn is-primary" href={s?.inbox.payments ? "/finance/payments?tab=mine" : s?.inbox.expenses ? "/finance/expenses?tab=needs" : `/projects/${s?.inbox.revisionProjects[0]?.projectId ?? ""}/finance?tab=budget`}>{fill(copy.dashboard.reviewBar, { n: inboxTotal })}</Link></div> : null}
      <ProjectDrawer row={selectedRow} copy={copy} locale={locale} onClose={() => setSelected(null)} />
    </StaffWorkspaceShell>
  );
}

