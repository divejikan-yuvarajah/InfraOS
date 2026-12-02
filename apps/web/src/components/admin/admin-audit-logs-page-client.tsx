"use client";

import { DownloadIcon, SearchIcon } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { TrustOperationsNav } from "@/components/admin/governance-studio-nav";
import { KpiCard } from "@/components/common/kpi-card";
import { Section } from "@/components/common/section";
import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { fetchAdminAuditLogs } from "@/lib/admin-audit/api";
import {
  getAuthEpoch,
  getMemoryAccessToken,
  getMemorySession,
  subscribeAuth,
} from "@/lib/auth/state";

type AuditCategory = "ROLE_MUTATION" | "AGENCY_REPARENT" | "USER_LIFECYCLE" | "SOD_VIOLATION";

type AuditRecordViewModel = {
  id: string;
  requestId: string | null;
  timestamp: string;
  actorName: string;
  actorEmail: string | null;
  actorAgency: string;
  category: AuditCategory;
  action: string;
  targetEntity: string;
  outcome: string;
  beforeJson: Record<string, unknown>;
  afterJson: Record<string, unknown>;
};

const CATEGORY_LABELS: Record<AuditCategory, string> = {
  ROLE_MUTATION: "Role changes",
  AGENCY_REPARENT: "Agency changes",
  USER_LIFECYCLE: "User lifecycle",
  SOD_VIOLATION: "Blocked attempts",
};

const control =
  "h-10 rounded-md border border-border bg-surface px-3 text-sm text-text placeholder:text-text-muted";

const SENSITIVE_KEY_RE = /(password|passwd|secret|token|authorization|cookie|apikey|api_key|privatekey|credential)/i;

function redactSensitiveFields(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((item) => redactSensitiveFields(item, depth + 1));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SENSITIVE_KEY_RE.test(k) ? "[REDACTED]" : redactSensitiveFields(v, depth + 1);
    }
    return out;
  }
  return value;
}

function outcomeVariant(outcome: string): "success" | "danger" | "warning" {
  if (outcome === "SUCCESS") return "success";
  if (outcome === "DENIED") return "danger";
  return "warning";
}

function outcomeLabel(outcome: string): string {
  if (outcome === "SUCCESS") return "Succeeded";
  if (outcome === "DENIED") return "Denied";
  return "Failed";
}

export function AdminAuditLogsPageClient() {
  const epoch = useSyncExternalStore(subscribeAuth, getAuthEpoch, () => 0);
  const hasToken = useSyncExternalStore(
    subscribeAuth,
    () => Boolean(getMemoryAccessToken()),
    () => false,
  );
  const sessionUser = useSyncExternalStore(
    subscribeAuth,
    () => getMemorySession()?.user ?? null,
    () => null,
  );

  const canQueryAdmin =
    sessionUser?.roleKey === "SUPER_ADMIN" || sessionUser?.roleKey === "GOV_ADMIN";

  const auditQ = useQuery({
    queryKey: ["admin", "audit-logs", "ledger", epoch],
    queryFn: () => fetchAdminAuditLogs(50),
    enabled: hasToken && canQueryAdmin,
    staleTime: 15_000,
    retry: false,
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [outcomeFilter, setOutcomeFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const records = useMemo<AuditRecordViewModel[]>(
    () =>
      (auditQ.data?.items ?? []).map((item) => ({
        id: item.id,
        requestId: item.requestId,
        timestamp: item.createdAt,
        actorName: item.actorName ?? (item.actorUserId ? `Principal ${item.actorUserId.slice(-6)}` : "System"),
        actorEmail: item.actorEmail,
        actorAgency: item.agencyCode ?? (item.actorAgencyId ? `Agency ${item.actorAgencyId.slice(-6)}` : "Not recorded"),
        category: item.action.includes("role")
          ? "ROLE_MUTATION"
          : item.action.includes("agency")
            ? "AGENCY_REPARENT"
            : item.outcome === "DENIED"
              ? "SOD_VIOLATION"
              : "USER_LIFECYCLE",
        action: item.action,
        targetEntity: `${item.entityType}${item.entityId ? ` · ${item.entityId}` : ""}`,
        outcome: item.outcome,
        beforeJson: redactSensitiveFields(
          item.oldValue ?? {
            entityType: item.entityType,
            entityId: item.entityId,
            requestId: item.requestId,
          },
        ) as Record<string, unknown>,
        afterJson: redactSensitiveFields(
          item.newValue ?? {
            action: item.action,
            outcome: item.outcome,
            metadata: item.metadata,
          },
        ) as Record<string, unknown>,
      })),
    [auditQ.data],
  );

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (categoryFilter !== "ALL" && rec.category !== categoryFilter) return false;
      if (outcomeFilter !== "ALL" && rec.outcome !== outcomeFilter) return false;
      if (!q) return true;
      return (
        rec.id.toLowerCase().includes(q) ||
        rec.actorName.toLowerCase().includes(q) ||
        (rec.actorEmail ?? "").toLowerCase().includes(q) ||
        rec.action.toLowerCase().includes(q) ||
        rec.targetEntity.toLowerCase().includes(q)
      );
    });
  }, [records, categoryFilter, outcomeFilter, searchQuery]);

  const activeRecord = useMemo(
    () => filteredRecords.find((r) => r.id === selectedId) ?? filteredRecords[0] ?? null,
    [filteredRecords, selectedId],
  );

  const deniedCount = records.filter((r) => r.outcome === "DENIED").length;
  const loaded = auditQ.data !== undefined;

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      records: filteredRecords,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `infraos-audit-ledger-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <StaffWorkspaceShell
      title="Audit ledger"
      subtitle="Administrative changes to staff accounts, roles, agencies and security policy."
      wide
      breadcrumbs={[{ label: "Administration", href: "/admin/governance" }, { label: "Audit ledger" }]}
      actions={
        <button
          type="button"
          onClick={handleExport}
          disabled={filteredRecords.length === 0}
          className="type-label inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          <DownloadIcon className="size-4" aria-hidden="true" />
          <span>Export filtered entries (JSON)</span>
        </button>
      }
    >
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 pb-12">
        <TrustOperationsNav active="audit-logs" />
        <div
          role="note"
          data-slot="audit-immutability-notice"
          className="rounded-lg border border-border bg-surface-muted/60 px-4 py-2.5 text-xs text-text-secondary"
        >
          <strong className="font-semibold text-text">Immutable Audit Chronicle:</strong>{" "}
          Audit entries are append-only server records and cannot be edited or deleted. Sensitive credential and token keys are automatically redacted in the Event Evidence Inspector and JSON exports.
        </div>
        <div role="group" aria-label="Audit summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <KpiCard
            label="Loaded audit entries"
            value={loaded ? records.length : undefined}
            helperText="Latest 50 entries"
            loading={auditQ.isPending && auditQ.fetchStatus !== "idle"}
            unavailable={!auditQ.isPending && !loaded}
          />
          <KpiCard
            label="Denied in loaded entries"
            value={loaded ? deniedCount : undefined}
            loading={auditQ.isPending && auditQ.fetchStatus !== "idle"}
            unavailable={!auditQ.isPending && !loaded}
          />
          <KpiCard
            label="Matching current filters"
            value={loaded ? filteredRecords.length : undefined}
            loading={auditQ.isPending && auditQ.fetchStatus !== "idle"}
            unavailable={!auditQ.isPending && !loaded}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-3">
          <div className="relative">
            <SearchIcon className="absolute left-2.5 top-3 size-4 text-text-muted" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search actor, entry ID, action or target"
              aria-label="Search audit entries"
              className={`${control} w-72 pl-9`}
            />
          </div>
          <select
            aria-label="Filter by Event Category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={control}
          >
            <option value="ALL">All categories</option>
            {(Object.keys(CATEGORY_LABELS) as AuditCategory[]).map((k) => (
              <option key={k} value={k}>
                {CATEGORY_LABELS[k]}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by Outcome"
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className={control}
          >
            <option value="ALL">All outcomes</option>
            <option value="SUCCESS">Succeeded</option>
            <option value="DENIED">Denied</option>
          </select>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter("ALL");
              setOutcomeFilter("ALL");
              setSearchQuery("");
            }}
            className="type-label rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted"
          >
            Clear filters
          </button>
        </div>

        {auditQ.isPending && auditQ.fetchStatus !== "idle" ? (
          <LoadingState variant="section" label="Loading audit entries" />
        ) : auditQ.isError ? (
          <ErrorState title="Audit entries are unavailable." onRetry={() => void auditQ.refetch()} />
        ) : !loaded ? (
          <EmptyState title="Audit entries unavailable" description="Sign in with an administrator role to view them." />
        ) : filteredRecords.length === 0 ? (
          <EmptyState title="No matching audit entries" description="Change the filters or search to see more entries." />
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <Section title={`Entries (${filteredRecords.length})`}>
                <div className="overflow-x-auto rounded-lg border border-border bg-surface">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-surface-muted text-text-secondary">
                        <th scope="col" className="px-3 py-2 font-medium">Time</th>
                        <th scope="col" className="px-3 py-2 font-medium">Actor</th>
                        <th scope="col" className="px-3 py-2 font-medium">Action</th>
                        <th scope="col" className="px-3 py-2 font-medium">Target</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Outcome</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredRecords.map((rec) => {
                        const isSelected = activeRecord?.id === rec.id;
                        return (
                          <tr
                            key={rec.id}
                            onClick={() => setSelectedId(rec.id)}
                            aria-selected={isSelected}
                            className={`cursor-pointer ${isSelected ? "bg-surface-muted" : "hover:bg-surface-muted"}`}
                          >
                            <td className="px-3 py-2 align-top tabular-nums text-text-secondary">
                              {new Date(rec.timestamp).toLocaleString()}
                            </td>
                            <td className="px-3 py-2 align-top text-text">{rec.actorName}</td>
                            <td className="px-3 py-2 align-top text-text">{rec.action}</td>
                            <td className="px-3 py-2 align-top text-text-secondary">{rec.targetEntity}</td>
                            <td className="px-3 py-2 text-right align-top">
                              <StatusBadge size="sm" variant={outcomeVariant(rec.outcome)} label={outcomeLabel(rec.outcome)} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Section>
            </div>

            {activeRecord ? (
              <div className="xl:col-span-5">
                <Section title="Entry details" description={activeRecord.id}>
                  <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 text-sm">
                    <dl className="grid grid-cols-2 gap-3">
                      <div>
                        <dt className="text-text-muted">Actor</dt>
                        <dd className="text-text">{activeRecord.actorName}</dd>
                        {activeRecord.actorEmail ? (
                          <dd className="text-text-secondary">{activeRecord.actorEmail}</dd>
                        ) : null}
                      </div>
                      <div>
                        <dt className="text-text-muted">Agency</dt>
                        <dd className="text-text">{activeRecord.actorAgency}</dd>
                      </div>
                      <div>
                        <dt className="text-text-muted">Request ID</dt>
                        <dd className="text-text">{activeRecord.requestId ?? "Not recorded"}</dd>
                      </div>
                      <div>
                        <dt className="text-text-muted">Outcome</dt>
                        <dd>
                          <StatusBadge
                            size="sm"
                            variant={outcomeVariant(activeRecord.outcome)}
                            label={outcomeLabel(activeRecord.outcome)}
                          />
                        </dd>
                      </div>
                    </dl>

                    <details open className="rounded-lg border border-border bg-surface-muted p-3">
                      <summary className="type-label cursor-pointer text-text">Before and after</summary>
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="flex flex-col gap-1">
                          <span className="text-text-secondary">Before</span>
                          <pre className="overflow-x-auto rounded-md border border-border bg-surface p-3 text-xs text-text">
                            {JSON.stringify(activeRecord.beforeJson, null, 2)}
                          </pre>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-text-secondary">After</span>
                          <pre className="overflow-x-auto rounded-md border border-border bg-surface p-3 text-xs text-text">
                            {JSON.stringify(activeRecord.afterJson, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </details>
                  </div>
                </Section>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </StaffWorkspaceShell>
  );
}
