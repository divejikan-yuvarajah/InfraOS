"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLinkIcon, RefreshCwIcon, ShieldAlertIcon } from "lucide-react";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { FilterBar } from "@/components/common/filter-bar";
import { IntelligenceInboxNav } from "@/components/common/intelligence-inbox-nav";
import { Pagination } from "@/components/common/pagination";
import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { useListQueryState } from "@/lib/data-table/use-list-query-state";
import {
  acknowledgeSystemAlert,
  fetchSystemAlerts,
  triggerAlertEvaluation,
} from "@/lib/alerts/api";

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "ACKNOWLEDGED", label: "Acknowledged" },
  { value: "RESOLVED", label: "Resolved" },
];

const SEVERITY_OPTIONS = [
  { value: "", label: "All severities" },
  { value: "CRITICAL", label: "Critical" },
  { value: "WARNING", label: "Warning" },
];

export default function AlertsPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { query, setQuery, resetQuery } = useListQueryState({
    page: 1,
    limit: 20,
    status: "ACTIVE",
    severity: "",
  });

  const alertsQuery = useQuery({
    queryKey: ["alerts", query.page, query.limit, query.status, query.severity],
    queryFn: () =>
      fetchSystemAlerts({
        page: query.page,
        limit: query.limit,
        status: query.status || "ACTIVE",
        severity: query.severity || undefined,
      }),
  });

  const ackMut = useMutation({
    mutationFn: (id: string) => acknowledgeSystemAlert(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["alerts"] }),
  });

  const evalMut = useMutation({
    mutationFn: () => triggerAlertEvaluation(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["alerts"] });
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const data = alertsQuery.data;
  const items = data?.items ?? [];
  const activeAlert = items.find((a) => a.id === selectedId) ?? items[0] ?? null;

  return (
    <StaffWorkspaceShell
      title="Operational Alerts"
      subtitle="Automated operational exceptions: overdue milestones, SLA breaches, critical risks, and high conflicts."
      wide
      actions={
        <button
          type="button"
          disabled={evalMut.isPending}
          onClick={() => evalMut.mutate()}
          className="type-label inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted disabled:opacity-50"
        >
          <RefreshCwIcon className={`size-4 ${evalMut.isPending ? "animate-spin" : ""}`} aria-hidden="true" />
          <span>{evalMut.isPending ? "Scanning…" : "Run Alert Scan"}</span>
        </button>
      }
    >
      <div className="mx-auto max-w-[1440px] space-y-5 pb-12" data-slot="alerts-intelligence-workspace">
        <IntelligenceInboxNav active="alerts" />

        <FilterBar
          selects={[
            {
              key: "status",
              label: "Status",
              value: query.status || "ACTIVE",
              options: STATUS_OPTIONS,
              onChange: (val) => setQuery({ status: val, page: 1 }),
            },
            {
              key: "severity",
              label: "Severity",
              value: query.severity || "",
              options: SEVERITY_OPTIONS,
              onChange: (val) => setQuery({ severity: val, page: 1 }),
            },
          ]}
          hasActiveFilters={Boolean(query.severity || (query.status && query.status !== "ACTIVE"))}
          onReset={resetQuery}
        />

        {alertsQuery.isLoading ? (
          <div className="h-44 animate-pulse rounded-lg border border-border bg-surface p-6" />
        ) : items.length === 0 ? (
          <EmptyState
            title="No alerts match the current filter"
            description="Run an alert scan or broaden the status and severity filters to inspect historical exceptions."
          />
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
            <div className="divide-y divide-border rounded-lg border border-border bg-surface xl:col-span-7">
              {items.map((alert) => {
                const isSelected = activeAlert?.id === alert.id;
                return (
                  <div
                    key={alert.id}
                    onClick={() => setSelectedId(alert.id)}
                    className={`cursor-pointer p-4 transition-colors ${
                      isSelected ? "bg-primary/5 border-l-4 border-l-primary" : "hover:bg-surface-muted/50"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge
                            variant={alert.severity === "CRITICAL" ? "danger" : "warning"}
                            label={alert.severity}
                            size="sm"
                          />
                          <span className="rounded border border-border bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-text-secondary">
                            {alert.kind}
                          </span>
                          <h3 className="text-sm font-semibold text-text">{alert.title}</h3>
                        </div>
                        <p className="text-xs text-text-secondary line-clamp-2">{alert.message}</p>
                        <p className="text-xs tabular-nums text-text-muted">
                          Last evaluated: {new Date(alert.lastEvaluatedAt).toLocaleString()}
                        </p>
                      </div>
                      <StatusBadge
                        variant={alert.status === "RESOLVED" ? "success" : alert.status === "ACKNOWLEDGED" ? "info" : "neutral"}
                        label={alert.status}
                        size="sm"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <aside
              data-slot="alert-reading-pane"
              className="rounded-lg border border-border bg-surface p-5 xl:col-span-5 space-y-4"
            >
              {activeAlert ? (
                <>
                  <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                    <div className="space-y-1">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                        Alert Evidence Pane
                      </span>
                      <h2 className="text-base font-semibold text-text">{activeAlert.title}</h2>
                    </div>
                    <ShieldAlertIcon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      variant={activeAlert.severity === "CRITICAL" ? "danger" : "warning"}
                      label={activeAlert.severity}
                      size="sm"
                    />
                    <span className="rounded border border-border bg-surface-muted px-2 py-0.5 font-mono text-xs text-text-secondary">
                      {activeAlert.kind}
                    </span>
                    <StatusBadge variant="neutral" label={activeAlert.status} size="sm" />
                  </div>
                  <p className="text-sm leading-relaxed text-text-secondary">{activeAlert.message}</p>
                  <p className="text-xs tabular-nums text-text-muted">
                    Evaluated: {new Date(activeAlert.lastEvaluatedAt).toLocaleString()}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    {activeAlert.actionUrl ? (
                      <Link
                        href={activeAlert.actionUrl}
                        className="type-label inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-text hover:bg-surface-muted"
                      >
                        <ExternalLinkIcon className="size-4" aria-hidden="true" />
                        <span>Inspect Record</span>
                      </Link>
                    ) : null}
                    {activeAlert.status === "ACTIVE" ? (
                      <button
                        type="button"
                        disabled={ackMut.isPending}
                        onClick={() => ackMut.mutate(activeAlert.id)}
                        className="type-label inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                      >
                        Acknowledge Alert
                      </button>
                    ) : null}
                  </div>
                </>
              ) : null}
            </aside>
          </div>
        )}

        {data ? (
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            onPageChange={(page) => setQuery({ page })}
          />
        ) : null}
      </div>
    </StaffWorkspaceShell>
  );
}
