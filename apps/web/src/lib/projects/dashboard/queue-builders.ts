import type { DashboardCopy } from "@/lib/projects/dashboard-messages";
import {
  dashboardStatusLabel,
  statusRows,
  type DashboardPayload,
} from "@/lib/projects/dashboard-view";
import type { RecordRow } from "@/lib/roadsync/conflict-records";

import type { RoleActivityItem, RoleQueueItem, RoleRow, RoleVariant } from "./role-model";

const CLOSED_CONFLICT = new Set(["resolved", "dismissed", "auto_closed", "withdrawn"]);

export function prettyStatus(status: string): string {
  const spaced = status.replaceAll("_", " ").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

const OBJECT_ID_HEX = /^[a-f0-9]{24}$/i;

export function scopeLine(
  copy: DashboardCopy,
  scope: DashboardPayload["scope"] | null,
  agencyId?: string,
): string {
  const safeAgency = agencyId && !OBJECT_ID_HEX.test(agencyId) ? agencyId : "";
  if (scope === "agency") return `${copy.scopeAgency}${safeAgency ? ` · ${safeAgency}` : ""}`;
  if (scope === "assigned") return copy.scopeAssigned;
  if (scope === "platform") return copy.scopePlatform;
  return "";
}

function bandVariant(band: string): RoleVariant {
  if (band === "critical" || band === "high") return "danger";
  if (band === "medium") return "warning";
  return "neutral";
}

/** Overdue then due-soon milestones, earliest planned end first. Planned is not completed. */
export function milestoneQueue(
  data: DashboardPayload,
  copy: DashboardCopy,
  kinds: readonly ("overdue" | "due")[] = ["overdue", "due"],
): RoleQueueItem[] {
  const sorted = [...(data.milestones?.items ?? [])].sort((a, b) =>
    a.plannedEnd.localeCompare(b.plannedEnd),
  );
  const out: RoleQueueItem[] = [];
  for (const kind of kinds) {
    for (const m of sorted.filter((i) => i.classification === kind)) {
      out.push({
        id: `milestone-${m.id}`,
        title: m.title,
        context: `${m.projectCode} · ${m.projectTitle}`,
        statusLabel: kind === "overdue" ? copy.kindOverdue : copy.kindDue,
        statusVariant: kind === "overdue" ? "danger" : "warning",
        dueDate: m.plannedEnd,
        href: `/projects/${m.projectId}/milestones`,
      });
    }
  }
  return out;
}

/** Open conflicts where this agency still has to acknowledge. Comes from the latest-items list only. */
export function conflictQueue(records: readonly RecordRow[], copy: DashboardCopy): RoleQueueItem[] {
  const out: RoleQueueItem[] = [];
  for (const c of records) {
    if (CLOSED_CONFLICT.has(c.status)) continue;
    if (c.myAgency?.ackStatus !== "pending") continue;
    out.push({
      id: `conflict-${c.id}`,
      title: `${c.parties.a.title} / ${c.parties.b.title}`,
      context: c.conflictNo,
      statusLabel: copy.kindConflict,
      statusVariant: bandVariant(c.severity.band),
      dueDate: c.myAgency.ackDueAt,
      href: `/roadsync/conflicts/${c.id}`,
    });
  }
  return out;
}

/** Open critical or high conflicts from the latest-items list. For roles that watch risk, not acknowledgement. */
export function severeConflictQueue(records: readonly RecordRow[], copy: DashboardCopy): RoleQueueItem[] {
  return records
    .filter((c) => !CLOSED_CONFLICT.has(c.status) && (c.severity.band === "critical" || c.severity.band === "high"))
    .map((c) => ({
      id: `conflict-${c.id}`,
      title: `${c.parties.a.title} / ${c.parties.b.title}`,
      context: c.conflictNo,
      statusLabel: copy.kindConflict,
      statusVariant: bandVariant(c.severity.band),
      dueDate: null,
      href: `/roadsync/conflicts/${c.id}`,
    }));
}

/** Non-empty project status counts as bars. */
export function projectStatusRows(data: DashboardPayload, copy: DashboardCopy): RoleRow[] {
  return statusRows(data)
    .filter((r) => r.count > 0)
    .map((r) => ({
      id: r.status,
      label: dashboardStatusLabel(r.status, copy),
      value: r.count,
      width: r.width,
      href: `/projects?status=${r.status}`,
    }));
}

export function recentProjectsActivity(data: DashboardPayload, copy: DashboardCopy): RoleActivityItem[] {
  return data.recentProjects.map((p) => ({
    id: p.id,
    title: p.title,
    context: p.projectCode,
    statusLabel: dashboardStatusLabel(p.status, copy),
    statusVariant: "neutral" as const,
    time: p.updatedAt,
    href: `/projects/${p.id}`,
  }));
}

/** Join the optional queue notes into one short line. */
export function joinNotes(...notes: (string | false | undefined)[]): string | undefined {
  const parts = notes.filter((n): n is string => Boolean(n));
  return parts.length > 0 ? parts.join(" ") : undefined;
}
