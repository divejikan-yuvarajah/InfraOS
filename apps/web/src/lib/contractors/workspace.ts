import { ApiError, apiClient } from "@/lib/api/client";
import { getAuthEpoch, getMemoryAccessToken } from "@/lib/auth/state";

/** Mirrors GET /api/v1/contractors/me/workspace. Scope is enforced by the server; this file never widens it. */
export type WorkspaceProject = {
  id: string;
  projectCode: string;
  title: string;
  status: string;
  startDate: string | null;
  plannedEndDate: string | null;
  reportedProgress: number | null;
  verifiedProgress: number | null;
  verifiedAsOf: string | null;
  assignmentRole: string;
  assignmentStatus: string;
  assignmentStart: string;
  assignmentEnd: string | null;
  contractReference: string | null;
};

export type WorkspaceMilestone = {
  id: string;
  projectId: string;
  projectCode: string;
  projectTitle: string;
  title: string;
  status: string;
  plannedEnd: string;
  progress: number;
  classification: "overdue" | "due" | "upcoming";
};

export type WorkspacePayment = {
  id: string;
  paymentNo: string | null;
  projectId: string;
  projectCode: string;
  projectTitle: string;
  paymentType: string;
  status: string;
  amountMinor: number;
  currency: string;
  invoiceReference: string | null;
  date: string;
  paidAt: string | null;
  paymentReference: string | null;
};

export type WorkspaceFinance =
  | { available: false; reason: "permission_not_granted" }
  | {
      available: true;
      provisionalDisclosure: true;
      currency: "LKR";
      totalPaidMinor: number;
      totalApprovedUnpaidMinor: number;
      totalPendingMinor: number;
      countsByStatus: Record<string, number>;
      items: WorkspacePayment[];
    };

export type WorkspaceUnlinkedReason = "unlinked" | "invalid_link" | "inactive_organisation";

export type ContractorWorkspaceLinked = {
  linked: true;
  asOf: string;
  timezone: "Asia/Colombo";
  organisation: { id: string; name: string; registrationNumber: string; category: string | null; status: string; memberCount: number };
  account: { displayName: string };
  counts: { assignedProjects: number; activeAssignments: number; completedAssignments: number; projectsByStatus: Record<string, number> };
  projects: WorkspaceProject[];
  milestones: { overdue: number; dueWithin14Days: number; open: number; completed: number; byStatus: Record<string, number>; items: WorkspaceMilestone[] };
  submissions: { available: false; reason: "no_submission_register" };
  finance: WorkspaceFinance;
};

export type ContractorWorkspacePayload = ContractorWorkspaceLinked | { linked: false; reason: WorkspaceUnlinkedReason };

export async function fetchContractorWorkspace(): Promise<ContractorWorkspacePayload> {
  const atEpoch = getAuthEpoch();
  const tokenAtStart = getMemoryAccessToken();
  if (!tokenAtStart) throw new ApiError("sign-in is required", 401, { code: "AUTH_REQUIRED" });
  const payload = await apiClient<{ success: true; data: ContractorWorkspacePayload }>("/api/v1/contractors/me/workspace", { method: "GET", authenticated: true });
  if (getAuthEpoch() !== atEpoch || getMemoryAccessToken() !== tokenAtStart) throw new ApiError("session moved", 401, { code: "AUTH_REQUIRED" });
  return payload.data;
}

/* ---------- pure presentation helpers (unit tested) ---------- */

/** Reported and verified progress are never merged. The gap is only defined when both exist. */
export function progressGap(reported: number | null, verified: number | null): number | null {
  return reported === null || verified === null ? null : reported - verified;
}

export type ActionItem = { id: string; kind: "overdue" | "due" | "unverified"; title: string; context: string; dueDate: string | null };

/** Action queue built only from facts in the payload: overdue and soon-due milestones, and active projects with reported progress but no verification. */
export function buildActionQueue(w: ContractorWorkspaceLinked, limit = 8): ActionItem[] {
  const items: ActionItem[] = [];
  for (const m of w.milestones.items) {
    if (m.classification === "overdue") items.push({ id: `m-${m.id}`, kind: "overdue", title: m.title, context: `${m.projectCode} · ${m.projectTitle}`, dueDate: m.plannedEnd });
  }
  for (const m of w.milestones.items) {
    if (m.classification === "due") items.push({ id: `m-${m.id}`, kind: "due", title: m.title, context: `${m.projectCode} · ${m.projectTitle}`, dueDate: m.plannedEnd });
  }
  for (const p of w.projects) {
    if (p.assignmentStatus === "ACTIVE" && p.reportedProgress !== null && p.reportedProgress > 0 && p.verifiedProgress === null) {
      items.push({ id: `p-${p.id}`, kind: "unverified", title: `${p.projectCode}: reported ${p.reportedProgress}% awaiting field verification`, context: p.title, dueDate: null });
    }
  }
  return items.slice(0, limit);
}

export type DistributionRow = { key: string; count: number; width: number };

/** Count distribution with bar widths relative to the largest bucket. Empty input gives no rows (never decorative zeros). */
export function distribution(counts: Record<string, number>): DistributionRow[] {
  const rows = Object.entries(counts).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return rows.map(([key, count]) => ({ key, count, width: Math.round((count / max) * 100) }));
}

/** Completed share of all milestones that exist; null when there are none (no invented 0%). */
export function milestoneCompletionRate(w: ContractorWorkspaceLinked): number | null {
  const total = Object.values(w.milestones.byStatus).reduce((a, b) => a + b, 0);
  return total === 0 ? null : Math.round((w.milestones.completed / total) * 100);
}

export const prettyStatus = (s: string): string => s.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
