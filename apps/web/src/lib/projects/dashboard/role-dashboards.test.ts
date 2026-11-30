import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { getDashboardCopy } from "@/lib/projects/dashboard-messages";

import { PM_FIXTURE_PAYLOAD, PM_FIXTURE_SUMMARY } from "./pm-fixtures";
import { ROLE_KEYS, roleFixtureState, type RoleKey } from "./role-fixtures";
import type { RoleDashboardModel } from "./role-model";
import { mapAgencyDashboard } from "./use-agency-dashboard";
import { mapContractorDashboard } from "./use-contractor-dashboard";
import { mapGovDashboard } from "./use-gov-dashboard";
import { mapSuperDashboard } from "./use-super-dashboard";

const copy = getDashboardCopy("en");

function ready(role: RoleKey, key: "normal" | "empty" | "unavailable"): RoleDashboardModel {
  const s = roleFixtureState(role, key, "en");
  if (s.status !== "ready") throw new Error("expected ready");
  return s.model;
}

describe.each(ROLE_KEYS)("%s dashboard model", (role) => {
  it("has at most four KPIs and every KPI, queue item and activity item links to a record", () => {
    const m = ready(role, "normal");
    expect(m.kpis.length).toBeGreaterThan(0);
    expect(m.kpis.length).toBeLessThanOrEqual(4);
    for (const k of m.kpis) expect(k.href.startsWith("/")).toBe(true);
    for (const q of m.queue) expect(q.href.startsWith("/")).toBe(true);
    for (const a of m.activity) expect(a.href.startsWith("/")).toBe(true);
  });

  it("flags the empty state only when there is nothing to show", () => {
    expect(ready(role, "normal").isEmpty).toBe(false);
    if (role !== "SUPER_ADMIN") expect(ready(role, "empty").isEmpty).toBe(true);
  });
});

describe("agency officer", () => {
  it("reads KPIs from the existing summaries and links to the lists", () => {
    const m = ready("AGENCY_OFFICER", "normal");
    expect(m.kpis.map((k) => [k.id, k.value, k.href])).toEqual([
      ["ack", 1, "/roadsync/conflicts"],
      ["coord", 2, "/roadsync/coordination"],
      ["wr", 4, "/roadsync/work-requests"],
      ["due", 2, "/projects"],
    ]);
    expect(m.queue.map((q) => q.id.split("-")[0])).toEqual(["milestone", "conflict", "wr"]);
    expect(m.queueNote).toContain(copy.latestNote);
  });

  it("shows unavailable KPIs as null and the pipeline as unavailable", () => {
    const m = ready("AGENCY_OFFICER", "unavailable");
    for (const id of ["ack", "coord", "wr", "due"]) {
      expect(m.kpis.find((k) => k.id === id)?.value).toBeNull();
    }
    expect(m.mainUnavailable).toBeTruthy();
    expect(m.queueNote).toContain(copy.attentionUnavailable);
  });

  it("does not invent work request counts when the list is missing", () => {
    const m = mapAgencyDashboard({ data: PM_FIXTURE_PAYLOAD }, copy);
    expect(m.mainRows).toEqual([]);
    expect(m.activity).toEqual([]);
  });
});

describe("government administrator", () => {
  it("shows expenditure only from stored finance and labels it provisional", () => {
    const m = ready("GOV_ADMIN", "normal");
    const paid = m.kpis.find((k) => k.id === "paid");
    expect(String(paid?.value)).toContain("1,250,000");
    expect(paid?.label).toContain(copy.provisional);
    expect(paid?.helperText).toBe(copy.paidMeaning);
  });

  it("keeps expenditure unavailable when finance is withheld or missing", () => {
    const withheld = mapGovDashboard(
      { data: { ...PM_FIXTURE_PAYLOAD, finance: null, coverage: { ...PM_FIXTURE_PAYLOAD.coverage, finance: "withheld" } } },
      copy,
      "en",
    );
    const paid = withheld.kpis.find((k) => k.id === "paid");
    expect(paid?.value).toBeNull();
    expect(paid?.unavailableReason).toBe(copy.financeUnavailable);
    const down = mapGovDashboard(
      { data: { ...PM_FIXTURE_PAYLOAD, finance: null, coverage: { ...PM_FIXTURE_PAYLOAD.coverage, finance: "unavailable" } }, conflictSummary: PM_FIXTURE_SUMMARY },
      copy,
      "en",
    );
    expect(down.kpis.find((k) => k.id === "paid")?.unavailableReason).toBe(copy.financeSourceDown);
  });
});

describe("super administrator", () => {
  it("maps registrations, agencies, staff and health", () => {
    const m = ready("SUPER_ADMIN", "normal");
    expect(m.kpis.map((k) => [k.id, k.value])).toEqual([
      ["registrations", 1],
      ["agencies", 8],
      ["staff", 41],
      ["health", copy.healthOk],
    ]);
    expect(m.mainRows.find((r) => r.id === "failed")?.value).toBe(2);
  });

  it("reports a failed health probe and missing sources honestly", () => {
    const down = mapSuperDashboard({ data: PM_FIXTURE_PAYLOAD, healthy: false }, copy);
    expect(down.kpis.find((k) => k.id === "health")?.value).toBe(copy.healthDown);
    expect(down.mainRows[0].badge?.variant).toBe("danger");
    expect(down.queueUnavailable).toBe(copy.unavailable);
    expect(down.mainRows.find((r) => r.id === "failed")?.value).toBeNull();
    for (const id of ["registrations", "agencies", "staff"]) {
      expect(down.kpis.find((k) => k.id === id)?.value).toBeNull();
    }
  });
});

describe("inspector", () => {
  it("orders the queue overdue, revision, today, in progress", () => {
    const m = ready("INSPECTOR", "normal");
    expect(m.queue.map((q) => q.statusLabel)).toEqual([
      copy.insOverdue,
      copy.kindRevision,
      copy.insDueToday,
      copy.insInProgress,
    ]);
  });

  it("shows reported and verified progress side by side, never merged", () => {
    const row = ready("INSPECTOR", "normal").mainRows[0];
    expect(String(row.value)).toContain(`${copy.reportedLabel} 90%`);
    expect(String(row.value)).toContain(`${copy.verifiedLabel} 72%`);
  });

  it("keeps the verification KPI unavailable without the summary", () => {
    const m = ready("INSPECTOR", "unavailable");
    expect(m.kpis.find((k) => k.id === "awaiting")?.value).toBeNull();
    expect(m.mainUnavailable).toBe(copy.unavailable);
  });
});

describe("contractor", () => {
  it("falls back to the real project count and says submissions are unavailable", () => {
    const m = mapContractorDashboard({ ...PM_FIXTURE_PAYLOAD, scope: "assigned", assignedToYou: null }, copy);
    expect(m.kpis.find((k) => k.id === "assigned")?.value).toBe(PM_FIXTURE_PAYLOAD.counts.total);
    expect(m.queueNote).toBe(copy.submissionsUnavailable);
  });

  it("keeps the reported-100% KPI labelled as reported, not completed", () => {
    const m = mapContractorDashboard({ ...PM_FIXTURE_PAYLOAD, scope: "assigned" }, copy);
    const k = m.kpis.find((x) => x.id === "reported");
    expect(k?.label).toBe(copy.reportedOpen);
    expect(k?.helperText).toBe(copy.physicalMeaning);
  });
});

describe("no fabricated fallbacks remain", () => {
  const root = path.resolve(__dirname, "../..", "..");
  const files = [
    "components/projects/role-command-views.tsx",
    ...fs
      .readdirSync(path.join(root, "components/dashboard"), { recursive: true })
      .map(String)
      .filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".test.ts"))
      .map((f) => `components/dashboard/${f}`),
    ...fs
      .readdirSync(path.join(root, "lib/projects/dashboard"))
      .filter((f) => /\.ts$/.test(f) && !f.endsWith(".test.ts") && !f.includes("fixtures"))
      .map((f) => `lib/projects/dashboard/${f}`),
  ];

  it("has no hard-coded LKR amounts, numeric ?? defaults or live labels in the role dashboards", () => {
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) {
      const src = fs.readFileSync(path.join(root, f), "utf8");
      expect(src, f).not.toMatch(/LKR\s?[0-9]/);
      expect(src, f).not.toMatch(/\?\?\s*[0-9]/);
      expect(src, f).not.toMatch(/kind="live"/);
      expect(src, f).not.toMatch(/material-symbols/);
    }
  });
});
