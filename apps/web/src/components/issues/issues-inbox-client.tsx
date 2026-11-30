"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { FilterBar } from "@/components/common/filter-bar";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { Section } from "@/components/common/section";
import { StatusBadge } from "@/components/common/status-badge";
import type { StatusBadgeVariant } from "@/lib/design/semantic-colors";
import { apiClient } from "@/lib/api/client";
import { useListQueryState } from "@/lib/data-table/use-list-query-state";
import {
  createIssueRoutingRule,
  deleteIssueRoutingRule,
  fetchIssueRoutingRules,
  fetchStaffIssues,
} from "@/lib/issues/api";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "UNDER_REVIEW", label: "Under Review" },
  { value: "ASSIGNED", label: "Assigned" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "NEEDS_INFO", label: "Needs Info" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
  { value: "DUPLICATE", label: "Duplicate" },
  { value: "REJECTED", label: "Rejected" },
];

const CATEGORY_OPTIONS = [
  { value: "", label: "All categories" },
  { value: "POTHOLE", label: "Pothole" },
  { value: "ROAD_DAMAGE", label: "Road Damage" },
  { value: "WATER_LEAK", label: "Water Leak" },
  { value: "DRAINAGE", label: "Drainage" },
  { value: "STREET_LIGHT", label: "Street Light" },
  { value: "UTILITY_DAMAGE", label: "Utility Damage" },
  { value: "PUBLIC_ASSET_DAMAGE", label: "Public Asset Damage" },
  { value: "OTHER", label: "Other" },
];

function issueStatusVariant(status: string): StatusBadgeVariant {
  switch (status) {
    case "RESOLVED":
    case "CLOSED":
      return "success";
    case "NEEDS_INFO":
    case "UNDER_REVIEW":
      return "warning";
    case "REJECTED":
      return "danger";
    case "ASSIGNED":
    case "IN_PROGRESS":
      return "info";
    default:
      return "neutral";
  }
}

export function IssuesInboxClient() {
  const qc = useQueryClient();
  const { query, setQuery, resetQuery } = useListQueryState({ page: 1, limit: 20 });
  const [searchInput, setSearchInput] = useState(query.q ?? "");
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [showRules, setShowRules] = useState(false);

  const [ruleCategory, setRuleCategory] = useState("POTHOLE");
  const [ruleDistrict, setRuleDistrict] = useState("");
  const [ruleAgencyId, setRuleAgencyId] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      if ((query.q ?? "") !== searchInput) {
        setQuery({ q: searchInput || undefined, page: 1 });
      }
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput, query.q, setQuery]);

  const issuesQuery = useQuery({
    queryKey: ["issues", "inbox", query.page, query.q, query.status, query.type, unassignedOnly],
    queryFn: () =>
      fetchStaffIssues({
        page: query.page,
        limit: query.limit,
        q: query.q,
        status: query.status,
        category: query.type,
        unassigned: unassignedOnly,
      }),
  });

  const rulesQuery = useQuery({
    queryKey: ["issues", "routing-rules"],
    queryFn: fetchIssueRoutingRules,
    enabled: showRules,
  });

  const agenciesQuery = useQuery({
    queryKey: ["admin", "agencies", "lookup"],
    queryFn: () => apiClient<{ items: Array<{ id: string; code: string; name: string }> }>("/admin/agencies?limit=50", { authenticated: true }),
    enabled: showRules,
  });

  const addRuleMut = useMutation({
    mutationFn: () =>
      createIssueRoutingRule({
        category: ruleCategory,
        district: ruleDistrict.trim() || undefined,
        agencyId: ruleAgencyId,
      }),
    onSuccess: () => {
      setRuleDistrict("");
      void qc.invalidateQueries({ queryKey: ["issues", "routing-rules"] });
    },
  });

  const delRuleMut = useMutation({
    mutationFn: (id: string) => deleteIssueRoutingRule(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["issues", "routing-rules"] }),
  });

  const list = issuesQuery.data;

  return (
    <StaffWorkspaceShell title="Citizen Issues Inbox">
      <div className="space-y-5 p-4 sm:p-6">
        <PageHeader
          title="Citizen Issues Inbox"
          description="Triage, route, and update public infrastructure reports."
          actions={
            <>
              <button
                type="button"
                aria-pressed={unassignedOnly}
                onClick={() => setUnassignedOnly((v) => !v)}
                className={`type-label rounded-md border px-3 py-2 ${
                  unassignedOnly ? "border-status-selected-border bg-status-selected-bg text-status-selected-fg" : "border-border bg-surface text-text-secondary"
                }`}
              >
                {unassignedOnly ? "Showing Unassigned Triage" : "Triage Queue (Unassigned)"}
              </button>
              <button
                type="button"
                onClick={() => setShowRules((v) => !v)}
                className="type-label rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted"
              >
                {showRules ? "Hide Routing Rules" : "Routing Rules"}
              </button>
            </>
          }
        />

        {showRules ? (
          <Section title="Auto-Routing Rules" className="rounded-lg border border-border bg-surface p-4">
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label="Category" value={ruleCategory} onChange={(e) => setRuleCategory(e.target.value)} className="h-9 rounded-md border border-border bg-surface px-2 text-sm">
                {CATEGORY_OPTIONS.filter((o) => o.value).map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <input
                aria-label="District"
                value={ruleDistrict}
                onChange={(e) => setRuleDistrict(e.target.value)}
                placeholder="District (optional)"
                className="h-9 rounded-md border border-border bg-surface px-3 text-sm"
              />
              <select aria-label="Agency" value={ruleAgencyId} onChange={(e) => setRuleAgencyId(e.target.value)} className="h-9 rounded-md border border-border bg-surface px-2 text-sm">
                <option value="">Select agency…</option>
                {(agenciesQuery.data?.items ?? []).map((a) => (
                  <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
                ))}
              </select>
              <button
                type="button"
                disabled={!ruleAgencyId || addRuleMut.isPending}
                onClick={() => addRuleMut.mutate()}
                className="h-9 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground disabled:opacity-50"
              >
                Add Rule
              </button>
            </div>
            <ul className="divide-y divide-border text-sm">
              {(rulesQuery.data?.items ?? []).map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2">
                  <span>
                    <strong>{r.category}</strong> {r.district ? `· ${r.district}` : "(Any district)"} → {r.agency ? `${r.agency.code} (${r.agency.name})` : "—"}
                  </span>
                  <button type="button" onClick={() => delRuleMut.mutate(r.id)} className="text-status-danger-fg hover:underline">
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}

        <FilterBar
          q={searchInput}
          onQChange={setSearchInput}
          searchPlaceholder="Search reference, title, or district…"
          hasActiveFilters={Boolean(query.q || query.status || query.type || unassignedOnly)}
          onReset={() => {
            setSearchInput("");
            setUnassignedOnly(false);
            resetQuery();
          }}
          selects={[
            {
              key: "status",
              label: "Status",
              value: query.status ?? "",
              options: STATUS_OPTIONS,
              onChange: (v) => setQuery({ status: v || undefined, page: 1 }),
            },
            {
              key: "category",
              label: "Category",
              value: query.type ?? "",
              options: CATEGORY_OPTIONS,
              onChange: (v) => setQuery({ type: v || undefined, page: 1 }),
            },
          ]}
        />

        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-surface-muted text-left text-sm font-semibold text-text-secondary">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Category / Summary</th>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Agency</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(list?.items ?? []).map((item) => (
                <tr key={item.id} className="hover:bg-surface-muted">
                  <td className="px-4 py-3 text-sm text-text-secondary">{item.referenceNo ?? item.id.slice(-6)}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-text">{item.title || item.category}</div>
                    <div className="line-clamp-1 text-sm text-text-muted">{item.description}</div>
                  </td>
                  <td className="px-4 py-3 text-sm text-text-secondary">{item.district ?? "—"}</td>
                  <td className="px-4 py-3 text-sm text-text-secondary">{item.assignedAgency?.code ?? "Unassigned"}</td>
                  <td className="px-4 py-3 text-sm font-medium">{item.priority}</td>
                  <td className="px-4 py-3">
                    <StatusBadge variant={issueStatusVariant(item.status)} label={item.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/issues/${item.id}`} className="text-sm font-medium text-link hover:underline">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
              {list && list.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-text-muted">
                    No citizen issues match your filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        {list ? (
          <Pagination
            page={list.page}
            totalPages={list.totalPages}
            total={list.total}
            onPageChange={(nextPage) => setQuery({ page: nextPage })}
          />
        ) : null}
      </div>
    </StaffWorkspaceShell>
  );
}
