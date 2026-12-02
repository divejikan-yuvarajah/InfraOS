import bcrypt from "bcryptjs";
import { AuditLog } from "../../../modules/audit/models/audit-log.model.js";
import { RegistrationRequest } from "../../../modules/identity/models/registration-request.model.js";
import { Notification } from "../../../modules/notifications/models/notification.model.js";
import { SystemAlert } from "../../../modules/notifications/models/system-alert.model.js";
import type { DemoContext } from "./context.js";

/**
 * Idempotent operational-coverage demo seeder.
 * Populates pending registration requests, operational system alerts,
 * staff notifications, and append-only audit ledger records so every
 * Phase 06 Governance, Trust, and Intelligence Inbox view has realistic
 * interconnected synthetic records.
 */
export async function seedDemoOperationalCoverage(
  context: DemoContext,
): Promise<{
  registrations: number;
  alerts: number;
  notifications: number;
  auditEntries: number;
}> {
  const firstAgencyId = context.agencies.values().next().value;
  const firstProjectEntry = context.projects.entries().next().value;
  const firstProjectCode = firstProjectEntry?.[0];
  const firstProjectId = firstProjectEntry?.[1];
  const firstUserId = context.users.values().next().value;

  let registrations = 0;
  let alerts = 0;
  let notifications = 0;
  let auditEntries = 0;

  // 1. Pending staff registration requests (idempotent by referenceCode)
  const demoPwHash = await bcrypt.hash("DemoApplicant!2026", 10);
  const demoRegistrations = [
    {
      referenceCode: "REG-DEMO-2026-001",
      firstName: "Kavinda",
      lastName: "Perera",
      fullName: "Kavinda Perera",
      email: "kavinda.perera@demo-rda.invalid",
      passwordHash: demoPwHash,
      organizationCode: "DEMO_RDA",
      organizationName: "Demo Road Development Authority",
      department: "Western Corridor Operations",
      designation: "Senior Corridor Engineer",
      requestedResponsibility: "PROJECT_MANAGEMENT" as const,
      status: "PENDING" as const,
      accountStatus: "pending" as const,
      acceptedTermsAt: new Date(),
    },
    {
      referenceCode: "REG-DEMO-2026-002",
      firstName: "Nirmala",
      lastName: "Sivakumar",
      fullName: "Nirmala Sivakumar",
      email: "nirmala.sivakumar@demo-water.invalid",
      passwordHash: demoPwHash,
      organizationCode: "DEMO_WATER",
      organizationName: "Demo National Water Board",
      department: "Distribution & Trench Coordination",
      designation: "Agency Coordination Officer",
      requestedResponsibility: "AGENCY_COORDINATION" as const,
      status: "PENDING" as const,
      accountStatus: "pending" as const,
      acceptedTermsAt: new Date(),
    },
  ];

  for (const reg of demoRegistrations) {
    const exists = await RegistrationRequest.exists({ referenceCode: reg.referenceCode });
    if (!exists) {
      await RegistrationRequest.create(reg);
      registrations += 1;
    }
  }

  // 2. Operational System Alerts (idempotent by dedupeKey)
  if (firstProjectId && firstAgencyId) {
    const demoAlerts = [
      {
        dedupeKey: "demo:alert:high-conflict:corridor-a2",
        kind: "HIGH_CONFLICT" as const,
        severity: "CRITICAL" as const,
        title: "Overlapping excavation window detected on Central Corridor",
        message:
          "Road resurfacing and water main trenching windows intersect within 15m buffer. Coordinate joint trench schedule in RoadSync.",
        resourceType: "PROJECT",
        resourceId: firstProjectId,
        agencyId: firstAgencyId,
        actionUrl: "/roadsync/conflicts",
        status: "ACTIVE" as const,
      },
      {
        dedupeKey: "demo:alert:milestone-overdue:colombo-drainage",
        kind: "MILESTONE_OVERDUE" as const,
        severity: "WARNING" as const,
        title: "Drainage culvert inspection milestone past target date",
        message:
          "Scheduled field verification milestone requires updated inspector sign-off before next disbursement cycle.",
        resourceType: "PROJECT",
        resourceId: firstProjectId,
        agencyId: firstAgencyId,
        actionUrl: `/projects/${firstProjectId.toString()}/milestones`,
        status: "ACTIVE" as const,
      },
      {
        dedupeKey: "demo:alert:critical-risk:monsoon-exposure",
        kind: "CRITICAL_RISK" as const,
        severity: "CRITICAL" as const,
        title: "Elevated schedule & monsoon drainage risk score",
        message:
          "Deterministic Risk Observatory flagged schedule slippage combined with unverified progress variance.",
        resourceType: "PROJECT",
        resourceId: firstProjectId,
        agencyId: firstAgencyId,
        actionUrl: "/risk",
        status: "ACTIVE" as const,
      },
    ];

    for (const alert of demoAlerts) {
      const exists = await SystemAlert.exists({ dedupeKey: alert.dedupeKey });
      if (!exists) {
        await SystemAlert.create({ ...alert, lastEvaluatedAt: new Date() });
        alerts += 1;
      }
    }
  }

  // 3. Staff Notifications for seeded demo users (idempotent by dedupeKey)
  if (firstProjectId && firstProjectCode) {
    for (const userId of context.users.values()) {
      const uid = userId.toString();
      const notices = [
        {
          dedupeKey: `demo:notice:${uid}:conflict-01`,
          userId,
          type: "CONFLICT" as const,
          title: "RoadSync spatial conflict requires review",
          message: `Corridor overlap detected for ${firstProjectCode}. Open Conflict Lab to evaluate schedule shift.`,
          resourceType: "PROJECT" as const,
          resourceId: firstProjectId,
          severity: "CRITICAL" as const,
          actionUrl: "/roadsync/conflicts",
          isRead: false,
        },
        {
          dedupeKey: `demo:notice:${uid}:approval-01`,
          userId,
          type: "APPROVAL" as const,
          title: "Pending staff registration request awaiting governance review",
          message: "2 institutional staff onboarding requests are queued in Governance Studio.",
          resourceType: "PROJECT" as const,
          resourceId: firstProjectId,
          severity: "INFO" as const,
          actionUrl: "/admin/registrations",
          isRead: false,
        },
      ];
      for (const n of notices) {
        const exists = await Notification.exists({ dedupeKey: n.dedupeKey });
        if (!exists) {
          await Notification.create(n);
          notifications += 1;
        }
      }
    }
  }

  // 4. Append-only Audit Ledger entries (idempotent by requestId; never updates)
  if (firstUserId && firstAgencyId && firstProjectId) {
    const demoAudits = [
      {
        requestId: "demo-audit-seed-001",
        userId: firstUserId,
        agencyId: firstAgencyId,
        action: "agency.hierarchy.reviewed",
        resourceType: "AGENCY" as const,
        resourceId: firstAgencyId,
        newValue: { status: "ACTIVE", reason: "Demo governance baseline verification" },
      },
      {
        requestId: "demo-audit-seed-002",
        userId: firstUserId,
        agencyId: firstAgencyId,
        action: "project.review.queued",
        resourceType: "PROJECT" as const,
        resourceId: firstProjectId,
        newValue: { status: "ACTIVE", reason: "Demo corridor project registered in ProjectTrace" },
      },
      {
        requestId: "demo-audit-seed-003",
        userId: firstUserId,
        agencyId: firstAgencyId,
        action: "user.governance.checked",
        resourceType: "USER" as const,
        resourceId: firstUserId,
        newValue: { status: "ACTIVE", reason: "Demo governance identity baseline verified" },
      },
    ];

    for (const entry of demoAudits) {
      const exists = await AuditLog.exists({ requestId: entry.requestId });
      if (!exists) {
        await AuditLog.create(entry);
        auditEntries += 1;
      }
    }
  }

  return { registrations, alerts, notifications, auditEntries };
}
