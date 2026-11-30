import type { AuthLocale } from "@/lib/auth/types";
import type { InspectionRow, MyWork, Summary } from "@/lib/inspections/types";
import { getDashboardCopy } from "@/lib/projects/dashboard-messages";
import type { DashboardPayload } from "@/lib/projects/dashboard-view";
import type { RecordRow } from "@/lib/roadsync/conflict-records";
import type { HubSummary } from "@/lib/roadsync/coordination";
import type { WorkRequestListData, WorkRequestRecord } from "@/lib/roadsync/work-requests-view";
import type { AdminGovernanceSummary } from "@/lib/admin-audit/api";
import type { AdminRegistrationListPayload } from "@/lib/admin-registrations/types";

import { PM_FIXTURE_PAYLOAD, PM_FIXTURE_SUMMARY } from "./pm-fixtures";
import { mapAgencyDashboard } from "./use-agency-dashboard";
import { mapContractorDashboard } from "./use-contractor-dashboard";
import { mapGovDashboard } from "./use-gov-dashboard";
import { mapInspectorDashboard } from "./use-inspector-dashboard";
import { mapSuperDashboard } from "./use-super-dashboard";
import type { RoleDashboardModel, RoleDashboardState } from "./role-model";

/** Synthetic fixtures for tests and /dev/dashboard-roles only. Not real projects, people, agencies or amounts. */
export type RoleKey = "AGENCY_OFFICER" | "GOV_ADMIN" | "SUPER_ADMIN" | "INSPECTOR" | "CONTRACTOR";
export const ROLE_KEYS: readonly RoleKey[] = ["AGENCY_OFFICER", "GOV_ADMIN", "SUPER_ADMIN", "INSPECTOR", "CONTRACTOR"];

export type RoleFixtureKey = "normal" | "loading" | "empty" | "error" | "forbidden" | "unavailable" | "stale";
export const ROLE_FIXTURE_KEYS: readonly RoleFixtureKey[] = ["normal", "loading", "empty", "error", "forbidden", "unavailable", "stale"];

const NOW = Date.parse("2026-01-15T04:30:00.000Z");

const CONFLICT = {
  id: "demo-c1",
  conflictNo: "C-DEMO-1",
  status: "open",
  severity: { score: 82, band: "high", primaryClass: null, classes: [], kind: "conflict", overridden: false },
  parties: { a: { title: "Demo party A" }, b: { title: "Demo party B" } },
  myAgency: { agencyId: "demo-a", roles: [], required: true, ackStatus: "pending", ackDueAt: "2026-01-18T00:00:00.000Z", overdue: false },
} as unknown as RecordRow;

const COORD: HubSummary = { needsMyResponse: 2, overdueForMe: 0, awaitingOthers: 1, negotiating: 0, escalated: 0, agreed30d: 3, capped: false };

const WORK: WorkRequestListData = {
  workRequests: [
    { id: "demo-wr1", referenceNo: "WR-DEMO-1", projectTitle: "Demo road resurfacing", status: "DRAFT", plannedStart: "2026-01-25", updatedAt: "2026-01-14T09:00:00.000Z" },
    { id: "demo-wr2", referenceNo: "WR-DEMO-2", projectTitle: "Demo culvert repair", status: "SUBMITTED", plannedStart: "2026-02-01", updatedAt: "2026-01-13T09:00:00.000Z" },
  ] as unknown as WorkRequestRecord[],
  page: 1,
  limit: 6,
  total: 4,
  counts: { byStatus: { DRAFT: 1, SUBMITTED: 2, ACTIVE: 1 }, byPriority: {} },
};

const insp = (id: string, over: Partial<InspectionRow> = {}): InspectionRow =>
  ({ id, inspectionNo: `INS-DEMO-${id}`, projectId: "demo-p1", projectCode: "DEMO-001", projectTitle: "Demo road resurfacing", inspectionDate: "2026-01-16", status: "SCHEDULED", overdue: false, ...over }) as unknown as InspectionRow;

const MY_WORK: MyWork = {
  today: [insp("t1")],
  upcoming: [insp("u1")],
  overdue: [insp("o1", { overdue: true, inspectionDate: "2026-01-10" })],
  inProgress: [insp("i1", { status: "IN_PROGRESS" })],
  revisions: [insp("r1", { status: "REQUIRES_REVIEW" })],
  recentDecisions: [insp("d1", { status: "VERIFIED", inspectionDate: "2026-01-12" })],
  asOf: "2026-01-15T04:30:00.000Z",
};

const INSP_SUMMARY: Summary = {
  counts: { upcoming7d: 3, inProgress: 1, awaitingReview: 2, revisionRequired: 1, overdue: 1, verified30d: 6 },
  turnaround: { medianHours: null, sample: 0, enough: false },
  outcomes: {},
  verificationGaps: [{ projectId: "demo-p1", projectCode: "DEMO-001", projectTitle: "Demo road resurfacing", inspectionId: "g1", claimedPercent: 90, verifiedPercent: 72, discrepancyPp: 18, asOf: null }],
  needsAction: [],
};

const REGISTRATIONS = {
  items: [{ id: "demo-r1", fullName: "Demo Applicant", organizationName: "Demo Agency", status: "PENDING" }],
  total: 1,
  page: 1,
  limit: 5,
  counts: { total: 1, pending: 1, approved: 0, rejected: 0 },
} as unknown as AdminRegistrationListPayload;

const GOVERNANCE: AdminGovernanceSummary = {
  failedLoginCount7d: 2,
  recentSensitiveActions: [{ id: "demo-a1", userId: "demo-u", action: "USER_UPDATED", resourceType: "USER", resourceId: null, summary: null, timestamp: "2026-01-14T10:00:00.000Z" }],
  recentExports: [],
};

const FINANCE: DashboardPayload["finance"] = { storedPaidCount: 3, storedPaidAmountMinor: 125000000, currency: "LKR", provenance: "stored_record_provisional_not_bank_settlement" };

const EMPTY_DATA: DashboardPayload = {
  ...PM_FIXTURE_PAYLOAD,
  counts: { ...PM_FIXTURE_PAYLOAD.counts, total: 0, active: 0, onHold: 0, delayed: 0, byStatus: { DRAFT: 0, SUBMITTED: 0, UNDER_REVIEW: 0, REJECTED: 0, APPROVED: 0, ACTIVE: 0, ON_HOLD: 0, DELAYED: 0, COMPLETED: 0, CANCELLED: 0 } },
  recentProjects: [],
  milestones: null,
  reviews: null,
};

const EMPTY_MY_WORK: MyWork = { today: [], upcoming: [], overdue: [], inProgress: [], revisions: [], recentDecisions: [], asOf: MY_WORK.asOf };

function model(role: RoleKey, variant: "normal" | "empty" | "unavailable", locale: AuthLocale): RoleDashboardModel {
  const copy = getDashboardCopy(locale);
  const full = variant === "normal";
  const base: DashboardPayload =
    variant === "empty" ? EMPTY_DATA : variant === "unavailable" ? { ...PM_FIXTURE_PAYLOAD, milestones: null, reviews: null } : PM_FIXTURE_PAYLOAD;

  switch (role) {
    case "AGENCY_OFFICER":
      return mapAgencyDashboard(
        {
          data: base,
          conflictSummary: full ? PM_FIXTURE_SUMMARY : undefined,
          conflictRecords: full ? [CONFLICT] : [],
          coordSummary: full ? COORD : undefined,
          workRequests: full ? WORK : variant === "empty" ? { ...WORK, workRequests: [], total: 0, counts: { byStatus: {}, byPriority: {} } } : undefined,
          agencyId: "DEMO",
        },
        copy,
      );
    case "GOV_ADMIN":
      return mapGovDashboard(
        { data: { ...base, scope: "platform", finance: full ? FINANCE : null }, conflictSummary: full ? PM_FIXTURE_SUMMARY : undefined, conflictRecords: full ? [CONFLICT] : [] },
        copy,
        locale,
      );
    case "SUPER_ADMIN":
      return mapSuperDashboard(
        full
          ? { data: { ...base, scope: "platform" }, registrations: REGISTRATIONS, agenciesTotal: 8, usersTotal: 41, healthy: true, governance: GOVERNANCE }
          : { data: { ...base, scope: "platform" } },
        copy,
      );
    case "INSPECTOR":
      return mapInspectorDashboard(variant === "empty" ? EMPTY_MY_WORK : MY_WORK, full ? INSP_SUMMARY : undefined, copy);
    case "CONTRACTOR":
      return mapContractorDashboard({ ...base, scope: "assigned", assignedToYou: variant === "empty" ? 0 : 3 }, copy);
  }
}

export function roleFixtureState(role: RoleKey, key: RoleFixtureKey, locale: AuthLocale): RoleDashboardState {
  switch (key) {
    case "loading":
      return { status: "loading" };
    case "error":
      return { status: "error" };
    case "forbidden":
      return { status: "forbidden" };
    case "empty":
      return { status: "ready", model: model(role, "empty", locale), updatedAt: NOW, stale: false };
    case "unavailable":
      return { status: "ready", model: model(role, "unavailable", locale), updatedAt: NOW, stale: false };
    case "stale":
      return { status: "ready", model: model(role, "normal", locale), updatedAt: NOW - 86_400_000, stale: true };
    default:
      return { status: "ready", model: model(role, "normal", locale), updatedAt: NOW, stale: false };
  }
}
