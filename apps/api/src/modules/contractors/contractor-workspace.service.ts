import { ProjectPayment } from "../finance/models/project-payment.model.js";
import { ProgressVerification } from "../inspections/models/progress-verification.model.js";
import type { AuthenticatedActor } from "../identity/auth/require-authenticated.js";
import { resolveContractorScope } from "../identity/authorization/contractor-scope.js";
import { User } from "../identity/models/user.model.js";
import { Milestone } from "../projects/models/milestone.model.js";
import { Project } from "../projects/models/project.model.js";
import { OPEN_MILESTONE_STATUSES, milestoneWindow } from "../projects/dashboard.policy.js";
import { contextOf, Flow, failed, need, type Result } from "./contractor.context.js";
import { ContractorAssignment } from "./models/contractor-assignment.model.js";
import { Contractor } from "./models/contractor.model.js";

const PROJECT_CAP = 50;
const MILESTONE_CAP = 15;
const PAYMENT_CAP = 20;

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

export type WorkspaceProject = {
  id: string;
  projectCode: string;
  title: string;
  status: string;
  startDate: string | null;
  plannedEndDate: string | null;
  /** Contractor/PM reported physical progress as stored on the project. Never merged with verified progress. */
  reportedProgress: number | null;
  /** Latest inspector-verified progress for this project, or null when no verification exists. */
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

export type ContractorWorkspace =
  | { linked: false; reason: "unlinked" | "invalid_link" | "inactive_organisation" }
  | {
      linked: true;
      asOf: string;
      timezone: "Asia/Colombo";
      organisation: { id: string; name: string; registrationNumber: string; category: string | null; status: string; memberCount: number };
      account: { displayName: string };
      counts: {
        assignedProjects: number;
        activeAssignments: number;
        completedAssignments: number;
        projectsByStatus: Record<string, number>;
      };
      projects: WorkspaceProject[];
      milestones: {
        overdue: number;
        dueWithin14Days: number;
        open: number;
        completed: number;
        byStatus: Record<string, number>;
        items: WorkspaceMilestone[];
      };
      /** Submissions: only reported progress exists as a data source, so no outstanding-submission count is claimed. */
      submissions: { available: false; reason: "no_submission_register" };
      /** Payments: narrowly scoped to this contractor's own ProjectPayment rows when contractor.payment.read is granted. */
      finance: WorkspaceFinance;
    };

const iso = (value: Date | null | undefined): string | null => (value instanceof Date ? value.toISOString() : null);

export async function contractorWorkspace(actor: AuthenticatedActor, now = new Date()): Promise<Result<ContractorWorkspace>> {
  try {
    const ctx = await contextOf(actor);
    // Only contractor organisation members use this workspace; every other role is denied at the API boundary.
    if (actor.roleKey !== "CONTRACTOR") throw new Flow(403, "FORBIDDEN");
    need(ctx, "contractor.read");
    need(ctx, "project.read");
    need(ctx, "milestone.read");
    need(ctx, "progress.read");

    const scope = await resolveContractorScope(actor);
    if (scope.kind === "none") {
      if (scope.reason === "unlinked" || scope.reason === "invalid_link" || scope.reason === "inactive_organisation") {
        return { ok: true, data: { linked: false, reason: scope.reason } };
      }
      throw new Flow(403, "FORBIDDEN");
    }

    const [contractor, memberCount, user, assignments] = await Promise.all([
      Contractor.findById(scope.contractorId).select("name registrationNumber category status"),
      User.countDocuments({ contractorId: scope.contractorId, status: { $in: ["ACTIVE", "PENDING"] } }),
      User.findById(actor.userId).select("firstName lastName"),
      ContractorAssignment.find({ contractorId: scope.contractorId, status: { $in: ["ACTIVE", "ENDED"] } })
        .sort({ status: 1, startDate: -1 })
        .select("projectId role status startDate endDate contractReference"),
    ]);
    if (!contractor) return { ok: true, data: { linked: false, reason: "invalid_link" } };

    const projectIds = scope.readableProjectIds;
    const canReadPayments = ctx.has("contractor.payment.read");
    const [projects, verifications, milestoneRows, paymentRows] = await Promise.all([
      Project.find({ _id: { $in: projectIds } }).select("projectCode title status startDate plannedEndDate physicalProgress"),
      ProgressVerification.find({ projectId: { $in: projectIds }, status: "ACTIVE" }).sort({ asOf: -1 }).select("projectId verifiedPercent asOf"),
      Milestone.find({ projectId: { $in: scope.activeProjectIds } }).sort({ plannedEnd: 1, _id: 1 }).select("projectId title status plannedEnd progress"),
      canReadPayments
        ? ProjectPayment.find({ contractorId: scope.contractorId, projectId: { $in: projectIds } })
            .sort({ date: -1, _id: -1 })
            .select("paymentNo projectId paymentType status amount invoiceReference date paidAt paymentReference")
            .lean()
        : Promise.resolve([]),
    ]);
    const projectById = new Map(projects.map((p) => [p._id.toString(), p]));
    const latestVerified = new Map<string, { percent: number; asOf: Date }>();
    for (const v of verifications) {
      const key = v.projectId.toString();
      if (!latestVerified.has(key)) latestVerified.set(key, { percent: v.verifiedPercent, asOf: v.asOf });
    }

    // One row per project: prefer the ACTIVE assignment over an ENDED one for the same project.
    const rowByProject = new Map<string, (typeof assignments)[number]>();
    for (const a of assignments) {
      const key = a.projectId.toString();
      const existing = rowByProject.get(key);
      if (!existing || (existing.status !== "ACTIVE" && a.status === "ACTIVE")) rowByProject.set(key, a);
    }

    const projectsByStatus: Record<string, number> = {};
    const registry: WorkspaceProject[] = [];
    for (const [key, a] of rowByProject) {
      const p = projectById.get(key);
      if (!p) continue; // an assignment pointing at a missing project is ignored, never surfaced
      projectsByStatus[p.status] = (projectsByStatus[p.status] ?? 0) + 1;
      const verified = latestVerified.get(key);
      registry.push({
        id: key,
        projectCode: p.projectCode,
        title: p.title,
        status: p.status,
        startDate: iso(p.startDate ?? null),
        plannedEndDate: iso(p.plannedEndDate ?? null),
        reportedProgress: typeof p.physicalProgress === "number" ? p.physicalProgress : null,
        verifiedProgress: verified ? verified.percent : null,
        verifiedAsOf: verified ? verified.asOf.toISOString() : null,
        assignmentRole: a.role,
        assignmentStatus: a.status,
        assignmentStart: a.startDate.toISOString(),
        assignmentEnd: iso(a.endDate ?? null),
        contractReference: a.contractReference ?? null,
      });
    }
    registry.sort((x, y) => (x.assignmentStatus === y.assignmentStatus ? x.projectCode.localeCompare(y.projectCode) : x.assignmentStatus === "ACTIVE" ? -1 : 1));

    const { dayStart, dueEnd } = milestoneWindow(now);
    const open = new Set<string>(OPEN_MILESTONE_STATUSES);
    const byStatus: Record<string, number> = {};
    let overdue = 0;
    let dueWithin14Days = 0;
    let openCount = 0;
    let completed = 0;
    const items: WorkspaceMilestone[] = [];
    for (const m of milestoneRows) {
      byStatus[m.status] = (byStatus[m.status] ?? 0) + 1;
      if (m.status === "COMPLETED") completed += 1;
      if (!open.has(m.status)) continue;
      openCount += 1;
      const isOverdue = m.plannedEnd < dayStart;
      const isDue = !isOverdue && m.plannedEnd < dueEnd;
      if (isOverdue) overdue += 1;
      if (isDue) dueWithin14Days += 1;
      const project = projectById.get(m.projectId.toString());
      if (project && items.length < MILESTONE_CAP) {
        items.push({
          id: m._id.toString(),
          projectId: m.projectId.toString(),
          projectCode: project.projectCode,
          projectTitle: project.title,
          title: m.title,
          status: m.status,
          plannedEnd: m.plannedEnd.toISOString(),
          progress: m.progress,
          classification: isOverdue ? "overdue" : isDue ? "due" : "upcoming",
        });
      }
    }

    let finance: WorkspaceFinance = { available: false, reason: "permission_not_granted" };
    if (canReadPayments) {
      let totalPaidMinor = 0;
      let totalApprovedUnpaidMinor = 0;
      let totalPendingMinor = 0;
      const countsByStatus: Record<string, number> = {};
      const paymentItems: WorkspacePayment[] = [];
      for (const p of paymentRows) {
        const proj = projectById.get(p.projectId.toString());
        if (!proj) continue;
        const minor = p.amount?.amountMinor ?? 0;
        countsByStatus[p.status] = (countsByStatus[p.status] ?? 0) + 1;
        if (p.status === "PAID") totalPaidMinor += minor;
        else if (p.status === "APPROVED") totalApprovedUnpaidMinor += minor;
        else if (p.status === "PENDING") totalPendingMinor += minor;
        if (paymentItems.length < PAYMENT_CAP) {
          paymentItems.push({
            id: p._id.toString(),
            paymentNo: p.paymentNo ?? null,
            projectId: p.projectId.toString(),
            projectCode: proj.projectCode,
            projectTitle: proj.title,
            paymentType: p.paymentType,
            status: p.status,
            amountMinor: minor,
            currency: p.amount?.currency ?? "LKR",
            invoiceReference: p.invoiceReference ?? null,
            date: p.date.toISOString(),
            paidAt: iso(p.paidAt ?? null),
            paymentReference: p.paymentReference ?? null,
          });
        }
      }
      finance = {
        available: true,
        provisionalDisclosure: true,
        currency: "LKR",
        totalPaidMinor,
        totalApprovedUnpaidMinor,
        totalPendingMinor,
        countsByStatus,
        items: paymentItems,
      };
    }

    return {
      ok: true,
      data: {
        linked: true,
        asOf: now.toISOString(),
        timezone: "Asia/Colombo",
        organisation: {
          id: contractor._id.toString(),
          name: contractor.name,
          registrationNumber: contractor.registrationNumber,
          category: contractor.category ?? null,
          status: contractor.status,
          memberCount,
        },
        account: { displayName: user ? `${user.firstName} ${user.lastName}`.trim() : "" },
        counts: {
          assignedProjects: registry.length,
          activeAssignments: scope.activeProjectIds.length,
          completedAssignments: registry.filter((p) => p.assignmentStatus === "ENDED").length,
          projectsByStatus,
        },
        projects: registry.slice(0, PROJECT_CAP),
        milestones: { overdue, dueWithin14Days, open: openCount, completed, byStatus, items },
        submissions: { available: false, reason: "no_submission_register" },
        finance,
      },
    };
  } catch (error) {
    if (error instanceof Flow) return failed(error.status, error.code, error.details);
    throw error;
  }
}

