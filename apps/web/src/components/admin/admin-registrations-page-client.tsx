"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Filter,
  Inbox,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  User,
  UserCheck,
  UserX,
  X,
} from "lucide-react";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { GovernanceStudioNav } from "@/components/admin/governance-studio-nav";
import { fetchAgencies } from "@/lib/admin-agencies/api";
import {
  approveAdminRegistration,
  fetchAdminRegistrations,
  rejectAdminRegistration,
} from "@/lib/admin-registrations/api";
import type { AdminRegistrationRecord } from "@/lib/admin-registrations/types";
import {
  getAuthEpoch,
  getMemoryAccessToken,
  getMemorySession,
  subscribeAuth,
} from "@/lib/auth/state";
import { useWorkspaceLocale } from "@/lib/i18n/workspace-locale";

const AVAILABLE_ROLES = [
  { key: "AGENCY_OFFICER", name: "Agency Line Officer", desc: "Institutional operations & data reporting" },
  { key: "PROJECT_MANAGER", name: "Project Manager", desc: "Milestone, corridor and contractor leadership" },
  { key: "INSPECTOR", name: "Site Inspector", desc: "Field telemetry, geo-inspections and verification" },
  { key: "GOV_ADMIN", name: "Government Administrator", desc: "Cross-agency corridor coordination & governance" },
  { key: "CONTRACTOR", name: "External Contractor", desc: "Work order execution & tender milestones" },
  { key: "SUPER_ADMIN", name: "Super Administrator", desc: "Full sovereign infrastructure access & system core" },
] as const;

export function AdminRegistrationsPageClient() {
  useWorkspaceLocale();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const epoch = useSyncExternalStore(subscribeAuth, getAuthEpoch, () => 0);
  const hasToken = useSyncExternalStore(
    subscribeAuth,
    () => Boolean(getMemoryAccessToken()),
    () => false,
  );
  const actor = useSyncExternalStore(
    subscribeAuth,
    () => getMemorySession()?.user ?? null,
    () => null,
  );

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const [page, setPage] = useState(1);
  const [selectedRequest, setSelectedRequest] = useState<AdminRegistrationRecord | null>(null);

  // Approval modal state
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [targetRoleKey, setTargetRoleKey] = useState<string>("AGENCY_OFFICER");
  const [targetAgencyCode, setTargetAgencyCode] = useState<string>("");
  const [approvalNotes, setApprovalNotes] = useState<string>("Statutory institutional officer verification confirmed.");

  // Rejection modal state
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState<string>("");

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const queryKey = [
    "admin",
    "registrations",
    epoch,
    actor?.id ?? null,
    { page, q, status: statusFilter },
  ] as const;

  const listQuery = useQuery({
    queryKey,
    queryFn: () =>
      fetchAdminRegistrations({
        page,
        q: q.trim() || undefined,
        status: statusFilter,
        limit: 15,
      }),
    enabled: hasToken && Boolean(actor),
  });

  const agenciesQuery = useQuery({
    queryKey: ["admin", "agencies", epoch],
    queryFn: () => fetchAgencies({ status: "ACTIVE" }),
    enabled: hasToken && Boolean(actor),
  });

  // Automatically select request if ?id= is present in URL (e.g. from admin email button)
  const urlRequestId = searchParams.get("id") || searchParams.get("requestId");
  useEffect(() => {
    if (!urlRequestId || !listQuery.data?.items) return;
    const match = listQuery.data.items.find((item) => item.id === urlRequestId);
    if (!match) return;
    const timer = window.setTimeout(() => {
      setSelectedRequest(match);
      setTargetAgencyCode(match.organizationCode);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [urlRequestId, listQuery.data?.items]);

  const approveMutation = useMutation({
    mutationFn: async ({
      id,
      roleKey,
      agencyCode,
      notes,
    }: {
      id: string;
      roleKey: string;
      agencyCode?: string;
      notes?: string;
    }) => {
      return approveAdminRegistration(id, {
        roleKey,
        agencyCode: agencyCode || undefined,
        notes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "registrations"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      setShowApproveModal(false);
      setSelectedRequest(null);
      setFeedback({
        type: "success",
        message: "Applicant registration approved. Account is now ACTIVE and an activation email has been sent.",
      });
    },
    onError: (err: unknown) => {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to approve registration request.",
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      return rejectAdminRegistration(id, { reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "registrations"] });
      setShowRejectModal(false);
      setSelectedRequest(null);
      setFeedback({
        type: "success",
        message: "Registration request rejected. A notification email has been dispatched to the applicant.",
      });
    },
    onError: (err: unknown) => {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to reject registration request.",
      });
    },
  });

  const counts = listQuery.data?.counts ?? {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  };

  const isSuperAdmin = actor?.roleKey === "SUPER_ADMIN" || actor?.roleKey === "GOV_ADMIN";

  return (
    <StaffWorkspaceShell
      title="Registration requests"
      subtitle="Review and approve staff signup requests before granting platform access."
      wide
      breadcrumbs={[{ label: "Administration", href: "/admin/governance" }, { label: "Staff registry", href: "/admin/users" }, { label: "Registration requests" }]}
      actions={
        <>
          <button
            type="button"
            onClick={() => listQuery.refetch()}
            disabled={listQuery.isFetching}
            className="type-label inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted disabled:opacity-50"
          >
            <RefreshCw className={`size-4 ${listQuery.isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>Refresh queue</span>
          </button>
          <Link
            href="/admin/users"
            className="type-label inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-primary-foreground hover:bg-primary/90"
          >
            <User className="size-4" aria-hidden="true" />
            <span>Active staff registry</span>
          </Link>
        </>
      }
    >
      <div className="mx-auto max-w-7xl space-y-5 pb-12">
        <GovernanceStudioNav active="registrations" />
        {/* Feedback Banner */}
        {feedback ? (
          <div
            className={`flex items-start justify-between rounded-lg p-4 text-sm ${
              feedback.type === "success"
                ? "border border-status-success-border bg-status-success-bg text-status-success-fg"
                : "border border-status-danger-border bg-status-danger-bg text-status-danger-fg"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedback.type === "success" ? (
                <CheckCircle2 className="h-5 w-5 text-status-success-fg" />
              ) : (
                <AlertCircle className="h-5 w-5 text-status-danger-fg" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              onClick={() => setFeedback(null)}
              className="text-text-muted hover:text-text-secondary"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div
            onClick={() => setStatusFilter("PENDING")}
            className={`cursor-pointer rounded-xl border p-4 transition-all ${
              statusFilter === "PENDING"
                ? "border-status-warning-border bg-status-warning-bg shadow-md ring-2 ring-status-warning-border"
                : "border-border bg-surface hover:border-border-strong dark:bg-text"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-status-warning-fg">
                Pending Approval
              </span>
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-status-warning-fg opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-status-warning-fg" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-status-warning-fg">
              {counts.pending}
            </div>
            <div className="mt-1 text-xs text-text-muted">Requires administrator action</div>
          </div>

          <div
            onClick={() => setStatusFilter("APPROVED")}
            className={`cursor-pointer rounded-xl border p-4 transition-all ${
              statusFilter === "APPROVED"
                ? "border-status-success-border bg-status-success-bg shadow-md ring-2 ring-status-success-border"
                : "border-border bg-surface hover:border-border-strong dark:bg-text"
            }`}
          >
            <span className="text-xs font-semibold text-status-success-fg">
              Approved
            </span>
            <div className="mt-2 text-2xl font-extrabold text-text">
              {counts.approved}
            </div>
            <div className="mt-1 text-xs text-text-muted">Granted active access</div>
          </div>

          <div
            onClick={() => setStatusFilter("REJECTED")}
            className={`cursor-pointer rounded-xl border p-4 transition-all ${
              statusFilter === "REJECTED"
                ? "border-status-danger-border bg-status-danger-bg shadow-md ring-2 ring-status-danger-border"
                : "border-border bg-surface hover:border-border-strong dark:bg-text"
            }`}
          >
            <span className="text-xs font-semibold text-status-danger-fg">
              Declined
            </span>
            <div className="mt-2 text-2xl font-extrabold text-text">
              {counts.rejected}
            </div>
            <div className="mt-1 text-xs text-text-muted">Rejected applications</div>
          </div>

          <div
            onClick={() => setStatusFilter("ALL")}
            className={`cursor-pointer rounded-xl border p-4 transition-all ${
              statusFilter === "ALL"
                ? "border-primary bg-primary/5 shadow-md ring-2 ring-primary/20"
                : "border-border bg-surface hover:border-border-strong dark:bg-text"
            }`}
          >
            <span className="text-xs font-semibold text-text-secondary dark:text-text-muted">
              Total Logged
            </span>
            <div className="mt-2 text-2xl font-extrabold text-text">
              {counts.total}
            </div>
            <div className="mt-1 text-xs text-text-muted">All historical registrations</div>
          </div>
        </div>

        {/* Filter Controls & Search */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm dark:bg-text sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="Search by officer name, email, department or reference code..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-border-strong bg-background py-2 pr-4 pl-9 text-xs text-text transition-colors focus:border-primary focus:bg-surface focus:outline-none dark:bg-text"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-text-muted" />
            <div className="flex rounded-lg border border-border bg-surface-muted p-0.5 text-xs font-semibold dark:bg-text">
              {(["PENDING", "APPROVED", "REJECTED", "ALL"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => {
                    setStatusFilter(tab);
                    setPage(1);
                  }}
                  className={`rounded-md px-3 py-1.5 transition-all ${
                    statusFilter === tab
                      ? "bg-surface text-text shadow-sm dark:bg-text"
                      : "text-text-secondary hover:text-text dark:text-text-muted"
                  }`}
                >
                  {tab === "ALL" ? "All" : tab.charAt(0) + tab.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Requests Table */}
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm dark:bg-text">
          {listQuery.isLoading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : !listQuery.data?.items || listQuery.data.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Inbox className="h-12 w-12 text-text-secondary dark:text-text-secondary" />
              <h3 className="mt-3 text-base font-semibold text-text">
                No registration requests found
              </h3>
              <p className="mt-1 text-xs text-text-muted">
                {statusFilter === "PENDING"
                  ? "All statutory registration requests have been cleared and verified."
                  : "No requests match the selected search or filter criteria."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-background text-xs font-bold text-text-secondary dark:bg-text dark:text-text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3">Reference / Applicant</th>
                    <th scope="col" className="px-4 py-3">Institution &amp; Division</th>
                    <th scope="col" className="px-4 py-3">Designation &amp; Responsibility</th>
                    <th scope="col" className="px-4 py-3">Registered At</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {listQuery.data.items.map((item) => (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-background dark:hover:bg-text"
                    >
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-bold text-primary">
                          {item.referenceCode}
                        </div>
                        <div className="mt-0.5 font-bold text-text">
                          {item.fullName}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-text-muted">
                          <Mail className="h-3 w-3 shrink-0" />
                          <span>{item.email}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 font-semibold text-text">
                          <Building2 className="h-3.5 w-3.5 text-text-muted" />
                          <span>{item.organizationName}</span>
                          <span className="rounded bg-surface-muted px-1.5 py-0.2 text-xs font-bold text-text-secondary dark:bg-text dark:text-text-muted">
                            {item.organizationCode}
                          </span>
                        </div>
                        <div className="mt-0.5 text-text-muted">{item.department}</div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-medium text-text">
                          {item.designation}
                        </div>
                        <div className="mt-1">
                          <span className="inline-flex items-center rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold text-text-secondary dark:bg-text">
                            {item.requestedResponsibility.replace(/_/g, " ")}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-text-muted">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-text-muted" />
                          <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div className="text-xs text-text-muted">
                          {new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        {item.status === "PENDING" ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-status-warning-border bg-status-warning-fg/10 px-2.5 py-1 text-xs font-bold text-status-warning-fg">
                            <Clock className="h-3 w-3" />
                            <span>PENDING APPROVAL</span>
                          </span>
                        ) : item.status === "APPROVED" ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-status-success-border bg-status-success-bg px-2.5 py-1 text-xs font-bold text-status-success-fg">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>APPROVED</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-border-strong bg-surface-muted px-2.5 py-1 text-xs font-bold text-text-secondary dark:bg-text dark:text-text-muted">
                            <X className="h-3 w-3" />
                            <span>DECLINED</span>
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedRequest(item);
                              setTargetAgencyCode(item.organizationCode);
                            }}
                            className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-text-secondary shadow-sm transition-colors hover:bg-background dark:bg-text"
                          >
                            Review Dossier
                          </button>

                          {item.status === "PENDING" && isSuperAdmin ? (
                            <>
                              <button
                                onClick={() => {
                                  setSelectedRequest(item);
                                  setTargetAgencyCode(item.organizationCode);
                                  setShowApproveModal(true);
                                }}
                                className="inline-flex items-center gap-1 rounded-md bg-status-success-fg px-2.5 py-1 text-xs font-bold text-white shadow-sm transition-colors hover:bg-status-success-fg"
                              >
                                <UserCheck className="h-3 w-3" />
                                <span>Approve</span>
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedRequest(item);
                                  setShowRejectModal(true);
                                }}
                                className="inline-flex items-center gap-1 rounded-md bg-status-danger-bg px-2.5 py-1 text-xs font-semibold text-status-danger-fg border border-status-danger-border transition-colors hover:bg-status-danger-bg"
                              >
                                <UserX className="h-3 w-3" />
                                <span>Reject</span>
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination Controls */}
        {listQuery.data?.total && listQuery.data.total > 15 ? (
          <div className="flex items-center justify-between text-xs text-text-secondary dark:text-text-muted">
            <div>
              Showing {(page - 1) * 15 + 1} - {Math.min(page * 15, listQuery.data.total)} of{" "}
              {listQuery.data.total} requests
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded border border-border-strong px-3 py-1 font-medium disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={page * 15 >= listQuery.data.total}
                onClick={() => setPage((p) => p + 1)}
                className="rounded border border-border-strong px-3 py-1 font-medium disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}

        {/* Detailed Review Dossier Drawer / Modal */}
        {selectedRequest && !showApproveModal && !showRejectModal ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl dark:bg-text">
              <button
                onClick={() => setSelectedRequest(null)}
                className="absolute top-4 right-4 rounded-full p-1 text-text-muted hover:bg-surface-muted hover:text-text-secondary dark:hover:bg-text"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-2 text-xs font-bold text-primary">
                <Shield className="h-4 w-4" />
                <span>Statutory Clearance Dossier</span>
              </div>

              <div className="mt-1 flex items-baseline justify-between">
                <h2 className="text-xl font-bold text-text">
                  {selectedRequest.fullName}
                </h2>
                <span className="font-mono text-xs font-bold text-text-muted">
                  {selectedRequest.referenceCode}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 rounded-xl border border-border bg-background p-4 text-xs dark:bg-text">
                <div>
                  <div className="text-text-muted">Official Work Email</div>
                  <div className="font-semibold text-text">{selectedRequest.email}</div>
                </div>
                <div>
                  <div className="text-text-muted">Institution / Entity</div>
                  <div className="font-semibold text-text">
                    {selectedRequest.organizationName} ({selectedRequest.organizationCode})
                  </div>
                </div>
                <div>
                  <div className="text-text-muted">Division / Department</div>
                  <div className="font-semibold text-text">{selectedRequest.department}</div>
                </div>
                <div>
                  <div className="text-text-muted">Professional Designation</div>
                  <div className="font-semibold text-text">{selectedRequest.designation}</div>
                </div>
                <div>
                  <div className="text-text-muted">Requested Operational Access</div>
                  <div className="font-bold text-status-warning-fg">
                    {selectedRequest.requestedResponsibility.replace(/_/g, " ")}
                  </div>
                </div>
                <div>
                  <div className="text-text-muted">Application Date</div>
                  <div className="text-text">
                    {new Date(selectedRequest.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>

              {selectedRequest.rejectionReason ? (
                <div className="mt-4 rounded-lg border border-status-danger-border bg-status-danger-bg p-3 text-xs text-status-danger-fg">
                  <div className="font-bold">Rejection Note:</div>
                  <div className="mt-0.5">{selectedRequest.rejectionReason}</div>
                </div>
              ) : null}

              {selectedRequest.approvalNotes ? (
                <div className="mt-4 rounded-lg border border-status-success-border bg-status-success-bg p-3 text-xs text-status-success-fg">
                  <div className="font-bold">Administrative Approval Remarks:</div>
                  <div className="mt-0.5">{selectedRequest.approvalNotes}</div>
                </div>
              ) : null}

              <div className="mt-6 flex items-center justify-end gap-2 border-t border-border pt-4">
                <button
                  onClick={() => setSelectedRequest(null)}
                  className="rounded-lg border border-border-strong px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-background dark:hover:bg-text"
                >
                  Close
                </button>
                {selectedRequest.status === "PENDING" && isSuperAdmin ? (
                  <>
                    <button
                      onClick={() => setShowRejectModal(true)}
                      className="rounded-lg border border-status-danger-border bg-status-danger-bg px-4 py-2 text-xs font-bold text-status-danger-fg hover:bg-status-danger-bg"
                    >
                      Reject Application
                    </button>
                    <button
                      onClick={() => setShowApproveModal(true)}
                      className="rounded-lg bg-status-success-fg px-5 py-2 text-xs font-bold text-white shadow hover:bg-status-success-fg"
                    >
                      Approve &amp; Activate
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {/* Approval Modal */}
        {showApproveModal && selectedRequest ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-2xl dark:bg-text">
              <div className="flex items-center gap-2 text-xs font-bold text-status-success-fg">
                <ShieldCheck className="h-4 w-4" />
                <span>Authorize Institutional Account</span>
              </div>

              <h2 className="mt-1 text-lg font-bold text-text">
                Approve {selectedRequest.fullName}
              </h2>
              <p className="mt-0.5 text-xs text-text-muted">
                Assign authorized system role and agency binding. The user will be created with ACTIVE status and emailed immediately.
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-text-secondary">
                    System Role Assignment
                  </label>
                  <select
                    value={targetRoleKey}
                    onChange={(e) => setTargetRoleKey(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border-strong bg-surface p-2.5 text-xs text-text focus:border-primary focus:outline-none dark:bg-text"
                  >
                    {AVAILABLE_ROLES.map((r) => (
                      <option key={r.key} value={r.key}>
                        {r.name} ({r.key}) — {r.desc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text-secondary">
                    Institutional Agency Binding
                  </label>
                  <select
                    value={targetAgencyCode}
                    onChange={(e) => setTargetAgencyCode(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border-strong bg-surface p-2.5 text-xs text-text focus:border-primary focus:outline-none dark:bg-text"
                  >
                    <option value="">Auto-resolve from applicant ({selectedRequest.organizationCode})</option>
                    {agenciesQuery.data?.agencies?.map((ag) => (
                      <option key={ag.id} value={ag.code}>
                        {ag.name} ({ag.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text-secondary">
                    Approval Remarks / Gazette Citation (Optional)
                  </label>
                  <input
                    type="text"
                    value={approvalNotes}
                    onChange={(e) => setApprovalNotes(e.target.value)}
                    placeholder="e.g. Gazette #2026/04 Statutory Appointment confirmed"
                    className="mt-1 w-full rounded-lg border border-border-strong bg-surface p-2.5 text-xs text-text focus:border-primary focus:outline-none dark:bg-text"
                  />
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowApproveModal(false)}
                  disabled={approveMutation.isPending}
                  className="rounded-lg border border-border-strong px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-background dark:hover:bg-text"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={approveMutation.isPending}
                  onClick={() =>
                    approveMutation.mutate({
                      id: selectedRequest.id,
                      roleKey: targetRoleKey,
                      agencyCode: targetAgencyCode || undefined,
                      notes: approvalNotes,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-status-success-fg px-5 py-2 text-xs font-bold text-white shadow transition-colors hover:bg-status-success-fg disabled:opacity-50"
                >
                  {approveMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  <span>Authorize &amp; Activate</span>
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Rejection Modal */}
        {showRejectModal && selectedRequest ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl dark:bg-text">
              <div className="flex items-center gap-2 text-xs font-bold text-status-danger-fg">
                <ShieldAlert className="h-4 w-4" />
                <span>Decline Registration Request</span>
              </div>

              <h2 className="mt-1 text-lg font-bold text-text">
                Decline {selectedRequest.fullName}
              </h2>
              <p className="mt-0.5 text-xs text-text-muted">
                Provide a reason for rejection. This explanation will be included in the notification email sent to the applicant.
              </p>

              <div className="mt-4">
                <label className="block text-xs font-semibold text-text-secondary">
                  Reason for Rejection *
                </label>
                <textarea
                  rows={3}
                  required
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Unverified official email domain; line ministry authorization could not be established."
                  className="mt-1 w-full rounded-lg border border-border-strong bg-surface p-2.5 text-xs text-text focus:border-status-danger-border focus:outline-none dark:bg-text"
                />
              </div>

              <div className="mt-6 flex items-center justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowRejectModal(false)}
                  disabled={rejectMutation.isPending}
                  className="rounded-lg border border-border-strong px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-background dark:hover:bg-text"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={rejectMutation.isPending || rejectionReason.trim().length < 3}
                  onClick={() =>
                    rejectMutation.mutate({
                      id: selectedRequest.id,
                      reason: rejectionReason,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-destructive px-5 py-2 text-xs font-bold text-white shadow transition-colors hover:bg-destructive/90 disabled:opacity-50"
                >
                  {rejectMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserX className="h-4 w-4" />
                  )}
                  <span>Confirm Rejection</span>
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </StaffWorkspaceShell>
  );
}
