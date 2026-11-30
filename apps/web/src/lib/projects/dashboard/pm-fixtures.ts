import type { DashboardPayload } from "@/lib/projects/dashboard-view";
import type { RecordSummary } from "@/lib/roadsync/conflict-records";

import { mapPmDashboard, type PmDashboardState } from "./use-pm-dashboard";

/** Synthetic fixtures for tests and /dev/dashboard-pm only. Not real projects, people or counts. */
export const PM_FIXTURE_PAYLOAD: DashboardPayload = {
  asOf: "2026-01-15T04:30:00.000Z",
  timezone: "Asia/Colombo",
  scope: "agency",
  coverage: { projects: "complete", milestones: "complete", reviews: "complete", finance: "withheld" },
  counts: {
    total: 12,
    byStatus: {
      DRAFT: 1,
      SUBMITTED: 1,
      UNDER_REVIEW: 2,
      REJECTED: 0,
      APPROVED: 1,
      ACTIVE: 4,
      ON_HOLD: 1,
      DELAYED: 2,
      COMPLETED: 0,
      CANCELLED: 0,
    },
    active: 4,
    onHold: 1,
    delayed: 2,
  },
  recentProjects: [
    { id: "demo-p1", projectCode: "DEMO-001", title: "Demo road resurfacing", status: "ACTIVE", updatedAt: "2026-01-14T09:00:00.000Z" },
    { id: "demo-p2", projectCode: "DEMO-002", title: "Demo culvert repair", status: "DELAYED", updatedAt: "2026-01-13T11:30:00.000Z" },
  ],
  physical: { reportedAt100StillNotCompleted: 1, completedByStatus: 0, meaning: "physical_progress_does_not_set_status" },
  milestones: {
    overdue: 1,
    dueWithin14Days: 2,
    meaning: "planned_not_completed",
    items: [
      { id: "demo-m1", projectId: "demo-p2", projectCode: "DEMO-002", projectTitle: "Demo culvert repair", title: "Drainage inspection", status: "PLANNED", plannedEnd: "2026-01-10", classification: "overdue", meaning: "planned_not_completed" },
      { id: "demo-m2", projectId: "demo-p1", projectCode: "DEMO-001", projectTitle: "Demo road resurfacing", title: "Base layer sign-off", status: "PLANNED", plannedEnd: "2026-01-20", classification: "due", meaning: "planned_not_completed" },
    ],
  },
  reviews: {
    pending: 1,
    items: [{ id: "demo-p3", projectCode: "DEMO-003", title: "Demo bridge widening", status: "UNDER_REVIEW", updatedAt: "2026-01-12T08:00:00.000Z" }],
  },
  finance: null,
  assignedToYou: null,
  availableWidgets: [],
};

export const PM_FIXTURE_SUMMARY: RecordSummary = {
  needsMyAck: 1,
  overdue: 0,
  byBand: { info: 0, low: 1, medium: 1, high: 1, critical: 0 },
  byStatus: { open: 3 },
  startingIn14d: 1,
  opportunities: 0,
  watching: 0,
  criticalHigh: 1,
  capped: false,
};

const READY_MODEL = mapPmDashboard({ data: PM_FIXTURE_PAYLOAD, conflictSummary: PM_FIXTURE_SUMMARY });

export type PmFixtureKey = "normal" | "loading" | "empty" | "error" | "forbidden" | "unavailable" | "stale";

export const PM_FIXTURE_STATES: Record<PmFixtureKey, PmDashboardState> = {
  normal: { status: "ready", model: READY_MODEL, updatedAt: Date.parse("2026-01-15T04:30:00.000Z"), stale: false },
  loading: { status: "loading" },
  empty: {
    status: "ready",
    model: mapPmDashboard({
      data: {
        ...PM_FIXTURE_PAYLOAD,
        counts: { ...PM_FIXTURE_PAYLOAD.counts, total: 0, active: 0, onHold: 0, delayed: 0, byStatus: { ...PM_FIXTURE_PAYLOAD.counts.byStatus, DRAFT: 0, SUBMITTED: 0, UNDER_REVIEW: 0, APPROVED: 0, ACTIVE: 0, ON_HOLD: 0, DELAYED: 0 } },
        recentProjects: [],
        milestones: null,
        reviews: null,
      },
    }),
    updatedAt: Date.parse("2026-01-15T04:30:00.000Z"),
    stale: false,
  },
  error: { status: "error" },
  forbidden: { status: "forbidden" },
  unavailable: {
    status: "ready",
    model: mapPmDashboard({
      data: { ...PM_FIXTURE_PAYLOAD, coverage: { ...PM_FIXTURE_PAYLOAD.coverage, milestones: "unavailable", reviews: "unavailable" }, milestones: null, reviews: null },
    }),
    updatedAt: Date.parse("2026-01-15T04:30:00.000Z"),
    stale: false,
  },
  stale: { status: "ready", model: READY_MODEL, updatedAt: Date.parse("2026-01-14T04:30:00.000Z"), stale: true },
};
