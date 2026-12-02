import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const WEB_SRC = path.resolve(process.cwd(), "src");

function readSource(relPath: string): string {
  return fs.readFileSync(path.join(WEB_SRC, relPath), "utf8");
}

describe("INFRAOS V2 Phase 06 — Civic Governance & Public Service Structural Guardrails", () => {
  it("Task 24 Governance Studio mounts shared navigation and removes fabricated default gazette references", () => {
    const agencies = readSource("components/admin/admin-agencies-page-client.tsx");
    const users = readSource("components/admin/admin-users-page-client.tsx");
    const roles = readSource("components/admin/admin-roles-page-client.tsx");
    const regs = readSource("components/admin/admin-registrations-page-client.tsx");
    const gov = readSource("components/admin/admin-governance-page-client.tsx");

    expect(agencies).toContain("GovernanceStudioNav");
    expect(agencies).toContain('data-slot="agency-evidence-lens"');
    expect(agencies).not.toContain("GAZ-2026-EXT-2419/08");

    expect(users).toContain("GovernanceStudioNav");
    expect(users).toContain('data-slot="staff-evidence-lens"');
    expect(users).not.toContain("GAZ-2026-0891");

    expect(roles).toContain("GovernanceStudioNav");
    expect(roles).toContain('data-slot="access-boundary-notice"');

    expect(regs).toContain("GovernanceStudioNav");
    expect(gov).toContain("GovernanceStudioNav");
  });

  it("Task 25 Trust & Operations Centre enforces audit redaction, signal disclosure, and honest Service Health Grid", () => {
    const audit = readSource("components/admin/admin-audit-logs-page-client.tsx");
    const security = readSource("components/admin/admin-security-alerts-page-client.tsx");
    const system = readSource("components/admin/admin-system-page-client.tsx");

    expect(audit).toContain("TrustOperationsNav");
    expect(audit).toContain("redactSensitiveFields");
    expect(audit).toContain('data-slot="audit-immutability-notice"');

    expect(security).toContain("TrustOperationsNav");
    expect(security).toContain('data-slot="security-signal-disclosure"');

    expect(system).toContain("TrustOperationsNav");
    expect(system).toContain('data-slot="service-health-grid"');
    expect(system).not.toContain("ENABLED (FIDO2)");
    expect(system).not.toContain("STRICT (2-KEY)");
    expect(system).not.toContain("Policy Enforced");
  });

  it("Task 26 Intelligence Inbox provides 3-region notices, semantic alerts, grouped keyboard search, and report freshness", () => {
    const notices = readSource("components/projects/project-notices.tsx");
    const alerts = readSource("app/alerts/page.tsx");
    const search = readSource("app/search/page.tsx");
    const reports = readSource("components/reports/reports-client.tsx");

    expect(notices).toContain("IntelligenceInboxNav");
    expect(notices).toContain('data-slot="contextual-reading-pane"');

    expect(alerts).toContain("IntelligenceInboxNav");
    expect(alerts).toContain('data-slot="alert-reading-pane"');
    expect(alerts).not.toContain("bg-white");

    expect(search).toContain("IntelligenceInboxNav");
    expect(search).toContain("ArrowDown");
    expect(search).toContain("GROUP_LABELS");
    expect(search).not.toContain("bg-white");

    expect(reports).toContain("IntelligenceInboxNav");
    expect(reports).toContain('data-slot="report-freshness-bar"');
  });

  it("Task 27 Personal Workspace separates account-synced vs device-local storage scopes", () => {
    const profile = readSource("components/profile/profile-page-client.tsx");

    expect(profile).toContain('data-slot="personal-workspace-nav"');
    expect(profile).toContain('data-slot="storage-scope-account"');
    expect(profile).toContain('data-slot="storage-scope-device"');
    expect(profile).not.toContain("[ PROVISIONAL V2 ]");
    expect(profile).not.toContain("GOV VERIFIED");
  });

  it("Task 28 Civic Connect provides 3 service cards, Check Your Answers wizard, demo disclosure, and staff visibility guardrails", () => {
    const shell = readSource("components/portal/portal-shell.tsx");
    const dir = readSource("components/portal/portal-directory-client.tsx");
    const wizard = readSource("components/portal/portal-report-wizard.tsx");
    const detail = readSource("components/issues/issue-detail-client.tsx");

    expect(shell).toContain('data-slot="civic-connect-disclosure-footer"');
    expect(dir).toContain('data-slot="civic-connect-service-cards"');
    expect(wizard).toContain('data-slot="wizard-step-progress"');
    expect(wizard).toContain('data-slot="check-your-answers"');
    expect(detail).toContain('data-slot="issue-visibility-guardrail"');
  });
});
