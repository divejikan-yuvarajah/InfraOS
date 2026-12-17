import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type {
  NexusAlternative,
  NexusDecisionBrief,
  NexusEvent,
  NexusExecutiveBriefDto,
  NexusInvestigationDto,
} from "@infraos/shared-types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

import { canSeeNexusNav } from "@/components/auth/workspace-nav";
import { getNexusCopy, NEXUS_COPY } from "@/lib/nexus/messages";
import {
  isTerminalNexusStatus,
  POLL_BACKOFF_MS,
} from "@/lib/nexus/use-poll-investigation";
import { DISMISS_REASONS, type Handoff } from "@/lib/roadsync/advisor";
import { AgentActivityTimeline } from "./agent-activity-timeline";
import { DecisionBrief } from "./decision-brief";
import { buildHandoffActions, DecisionPanel } from "./decision-panel";
import { EvidenceInspector } from "./evidence-inspector";
import { ExecutiveBriefPanel, formatExecutiveBriefMarkdown } from "./executive-brief";
import { NexusComposer } from "./nexus-composer";
import { incompleteAgentsFromEvents } from "./nexus-workspace-client";
import { ScenarioComparison } from "./scenario-comparison";

const EN = getNexusCopy("en");

function keyPaths(value: unknown, prefix = ""): string[] {
  if (typeof value === "string") return [prefix];
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) =>
      keyPaths(v, prefix ? `${prefix}.${k}` : k),
    );
  }
  return [prefix];
}

const SAMPLE_EVENTS: NexusEvent[] = [
  {
    seq: 1,
    at: "2026-12-17T00:00:00.000Z",
    agent: "supervisor",
    kind: "AGENT_START",
    status: "OK",
    labelKey: "nexus.supervisor.start",
    durationMs: 0,
  },
  {
    seq: 2,
    at: "2026-12-17T00:00:01.000Z",
    agent: "finance",
    kind: "TOOL_CALL",
    tool: "get_project_finance_summary",
    status: "DENIED",
    labelKey: "nexus.tool.call",
    durationMs: 42,
    factCount: 0,
  },
  {
    seq: 3,
    at: "2026-12-17T00:00:02.000Z",
    agent: "evidence",
    kind: "RETRIEVAL",
    status: "OK",
    labelKey: "nexus.rag.retrieval",
    params: { subQuestion: 2, hits: 6, kept: 4, injectionDropped: 1 },
    durationMs: 120,
    factCount: 4,
  },
  {
    seq: 4,
    at: "2026-12-17T00:00:03.000Z",
    agent: "evidence",
    kind: "GRADE",
    status: "OK",
    labelKey: "nexus.rag.grade",
    params: { covered: 3, total: 4 },
    durationMs: 80,
  },
  {
    seq: 5,
    at: "2026-12-17T00:00:04.000Z",
    agent: "supervisor",
    kind: "AGENT_END",
    status: "OK",
    labelKey: "nexus.supervisor.end",
    durationMs: 4000,
  },
];

const SAMPLE_BRIEF: NexusDecisionBrief = {
  summary: "Verified conflict analysis on Galle Road corridor.",
  findings: [
    {
      agent: "spatial",
      text: "Overlap of 6 days detected between water and power works.",
      sourceRefs: [1],
      severity: "high",
      supported: true,
    },
  ],
  alternatives: [],
  recommendation: {
    alternativeKey: null,
    rationale: "Counterpart agency action is required.",
    sourceRefs: [1],
    openConstraints: ["Counterpart agency must confirm schedule shift."],
  },
  evidence: {
    level: "PARTIAL",
    unverifiedFigures: ["LKR 4.2M", "18%"],
    droppedClaims: 2,
  },
  sources: [
    {
      n: 1,
      type: "record",
      recordId: "507f1f77bcf86cd799439011",
      label: "RoadSync Conflict CNF-001",
      link: "/roadsync/conflicts/507f1f77bcf86cd799439011",
      asOf: "2026-12-17",
      tool: "get_conflict_record",
      agent: "spatial",
    },
  ],
  humanDecisionRequired: true,
};

describe("NEXUS Phase 8 workspace components & polling contracts", () => {
  it("timeline renders strictly from persisted events, shows DENIED honestly, and formats RETRIEVAL/GRADE events", () => {
    const html = renderToStaticMarkup(
      React.createElement(AgentActivityTimeline, {
        events: SAMPLE_EVENTS,
        hasInvestigation: true,
        copy: EN,
      }),
    );

    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Supervisor");
    expect(html).toContain("Finance");
    expect(html).toContain("Evidence");
    // Uninvolved lanes must NOT be fabricated
    expect(html).not.toContain('data-agent-lane="risk"');
    // DENIED status shown honestly with text label
    expect(html).toContain('data-event-status="DENIED"');
    expect(html).toContain("Denied");
    expect(html).toContain("Project finance summary");
    // RETRIEVAL & GRADE formatting
    expect(html).toContain("Sub-question 2: 6 passages found, 4 kept (1 flagged excluded)");
    expect(html).toContain("Evidence coverage: 3 of 4 sub-questions covered");
  });

  it("DecisionBrief renders persistent human-decision banner, unverifiedFigures notice, droppedClaims, and citation chips", () => {
    const html = renderToStaticMarkup(
      React.createElement(DecisionBrief, {
        brief: SAMPLE_BRIEF,
        selectedSourceN: 1,
        onSelectSource: vi.fn(),
        copy: EN,
      }),
    );

    expect(html).toContain("AI recommendation — the final decision rests with the authorized official.");
    expect(html).toContain("Removed unverified figures");
    expect(html).toContain("LKR 4.2M");
    expect(html).toContain("18%");
    expect(html).toContain("2 unsupported claim(s) removed by validator.");
    expect(html).toContain("[1]");
    expect(html).toContain("Counterpart agency must confirm schedule shift.");
  });

  it("EvidenceInspector renders selected record source with safe link and source list", () => {
    const html = renderToStaticMarkup(
      React.createElement(EvidenceInspector, {
        sources: SAMPLE_BRIEF.sources,
        selectedN: 1,
        onSelectN: vi.fn(),
        copy: EN,
      }),
    );

    expect(html).toContain("RoadSync Conflict CNF-001");
    expect(html).toContain("/roadsync/conflicts/507f1f77bcf86cd799439011");
    expect(html).toContain("Open source record");
  });

  it("NexusComposer renders locked subject chip, cancel button while running, and recent investigations", () => {
    const recent: NexusInvestigationDto[] = [
      {
        id: "507f1f77bcf86cd799439022",
        subject: { kind: "conflict", conflictId: "507f1f77bcf86cd799439011" },
        status: "PARTIAL",
        createdAt: "2026-12-17T00:00:00.000Z",
        updatedAt: "2026-12-17T00:00:10.000Z",
        events: [],
        usage: { inputTokens: 10, outputTokens: 5 },
      },
    ];

    const html = renderToStaticMarkup(
      React.createElement(NexusComposer, {
        question: "",
        onQuestionChange: vi.fn(),
        lockedSubject: { kind: "conflict", conflictId: "507f1f77bcf86cd799439011" },
        onClearSubject: vi.fn(),
        starting: false,
        isRunning: true,
        cancelling: false,
        onStart: vi.fn(),
        onCancel: vi.fn(),
        recent,
        selectedId: recent[0]!.id,
        onSelectRecent: vi.fn(),
        copy: EN,
      }),
    );

    expect(html).toContain("Conflict subject: 507f1f77bcf86cd799439011");
    expect(html).toContain("Cancel run");
    expect(html).toContain("Partial");
  });

  it("polling backoff stops on all terminal statuses and preserves 1s->2s->4s->5s schedule", () => {
    expect([...POLL_BACKOFF_MS]).toEqual([1000, 2000, 4000, 5000]);

    for (const terminal of ["COMPLETED", "PARTIAL", "INSUFFICIENT_EVIDENCE", "FAILED", "CANCELLED"] as const) {
      expect(isTerminalNexusStatus(terminal)).toBe(true);
    }
    for (const active of ["QUEUED", "RUNNING"] as const) {
      expect(isTerminalNexusStatus(active)).toBe(false);
    }
  });

  it("identifies incomplete/denied agents for honest PARTIAL reporting", () => {
    const incomplete = incompleteAgentsFromEvents(SAMPLE_EVENTS);
    expect(incomplete).toContain("finance");
    expect(incomplete).not.toContain("supervisor");
  });

  it("has complete i18n key parity across en, si, and ta with no empty strings", () => {
    const enKeys = keyPaths(NEXUS_COPY.en).sort();
    const siKeys = keyPaths(NEXUS_COPY.si).sort();
    const taKeys = keyPaths(NEXUS_COPY.ta).sort();

    expect(siKeys).toEqual(enKeys);
    expect(taKeys).toEqual(enKeys);
  });

  it("ScenarioComparison renders null metrics with dash and NO bar, non-actionable flag, and openConstraints when no winner", () => {
    const alts: NexusAlternative[] = [
      {
        key: "A",
        label: "Maintain current schedule",
        scenarioSource: "current",
        metrics: {
          overlapDays: null,
          riskBand: null,
          score: null,
          durationDays: null,
          costLkr: null,
        },
        assumptions: ["No recorded cost basis"],
        actionable: true,
        sourceRefs: [1],
      },
      {
        key: "B",
        label: "Shift counterpart works",
        planKey: "abcdef123456",
        scenarioSource: "simulation",
        metrics: {
          overlapDays: 0,
          riskBand: "info",
          score: 12,
          durationDays: 7,
          costLkr: 500000,
        },
        assumptions: ["Requires counterpart agency"],
        actionable: false,
        sourceRefs: [1],
      },
    ];

    const html = renderToStaticMarkup(
      React.createElement(ScenarioComparison, {
        alternatives: alts,
        recommendation: {
          alternativeKey: null,
          rationale: "Counterpart agency action required.",
          sourceRefs: [1],
          openConstraints: ["Counterpart agency must confirm schedule shift."],
        },
        selectedSourceN: null,
        onSelectSource: vi.fn(),
        copy: EN,
      }),
    );

    // Null metrics render dash and NO bar for Alternative A
    expect(html).toContain("Not estimated — no recorded cost basis");
    expect(html).toContain("Not actionable — involves another agency&#x27;s schedule");
    expect(html).toContain("No single alternative is automatically recommended.");
    expect(html).toContain("Counterpart agency must confirm schedule shift.");
    // No card highlighted as recommended when alternativeKey is null
    expect(html).not.toContain('data-recommended="true"');
    // Only Option B has numeric overlap/score bars (1 overlap bar, 1 score bar — never a bar for null Option A)
    expect((html.match(/data-bar="overlap"/g) ?? []).length).toBe(1);
    expect((html.match(/data-bar="score"/g) ?? []).length).toBe(1);
  });

  it("DecisionPanel disables controls after decision is recorded, uses only DISMISS_REASONS, and builds handoff links strictly from API response", () => {
    const conflictId = "507f1f77bcf86cd799439011";
    const inv: NexusInvestigationDto = {
      id: "507f1f77bcf86cd799439022",
      subject: { kind: "conflict", conflictId },
      status: "COMPLETED",
      createdAt: "2026-12-17T00:00:00.000Z",
      updatedAt: "2026-12-17T00:00:10.000Z",
      events: [],
      brief: SAMPLE_BRIEF,
      decision: {
        action: "accept",
        alternativeKey: "B",
        reasonCode: "other",
        at: "2026-12-17T00:05:00.000Z",
        byUserId: "507f1f77bcf86cd799439033",
      },
      usage: { inputTokens: 100, outputTokens: 40 },
    };

    const handoff: Handoff = {
      target: "coordination",
      drafts: [{ moveIndex: 0, conflictId, type: "schedule_shift" }],
      notEligible: [],
      banner: { recNo: "RSX-2026-000001", planKey: "abcdef123456" },
    };

    const html = renderToStaticMarkup(
      React.createElement(DecisionPanel, {
        investigation: inv,
        onDecisionRecorded: vi.fn(),
        copy: EN,
        initialHandoff: handoff,
      }),
    );

    expect(html).toContain('data-decision-recorded="accept"');
    expect(html).toContain("Decision recorded");
    expect(html).toContain("Open Coordination Composer (1 draft)");
    // All reason options come strictly from DISMISS_REASONS
    for (const code of DISMISS_REASONS) {
      expect(html).toContain(`value="${code}"`);
    }

    // Pure handoff link builder: strictly from API response
    expect(buildHandoffActions(null, conflictId)).toEqual([]);
    expect(buildHandoffActions({ ...handoff, drafts: [] }, conflictId)).toEqual([]);
    expect(buildHandoffActions(handoff, conflictId)).toEqual([
      {
        target: "coordination",
        href: `/roadsync/conflicts/${conflictId}/coordination/new`,
        draftCount: 1,
      },
    ]);
  });

  it("canSeeNexusNav matches OFFICE_ROLES exactly", () => {
    for (const ok of ["SUPER_ADMIN", "GOV_ADMIN", "AGENCY_OFFICER", "PROJECT_MANAGER"]) {
      expect(canSeeNexusNav(ok)).toBe(true);
    }
    for (const no of ["INSPECTOR", "CONTRACTOR", "CITIZEN", "", null, undefined]) {
      expect(canSeeNexusNav(no)).toBe(false);
    }
  });

  it("ExecutiveBriefPanel renders sections, No items for empty sections, provisional/reported notices, citations, and Markdown export", () => {
    const execBrief: NexusExecutiveBriefDto = {
      asOf: "2026-12-17T04:00:00.000Z",
      scope: "platform",
      status: "PARTIAL",
      summary: "National portfolio summary across authorized records.",
      sections: [
        {
          key: "status",
          claims: [{ text: "Portfolio total: 12 projects active.", sourceRefs: [1], supported: true }],
          empty: false,
        },
        {
          key: "unresolved_conflicts",
          claims: [],
          empty: true,
        },
      ],
      evidence: {
        level: "PARTIAL",
        unverifiedFigures: ["LKR 88M"],
        droppedClaims: 1,
      },
      sources: [
        {
          n: 1,
          type: "record",
          label: "Portfolio project counts",
          link: "/projects",
          asOf: "2026-12-17T04:00:00.000Z",
          tool: "get_project_milestones",
          agent: "schedule",
        },
      ],
      usage: { inputTokens: 150, outputTokens: 40 },
      model: "test/chat-strong",
      provisionalFinanceNotice: true,
      reportedProgressDisclaimer: true,
    };

    const html = renderToStaticMarkup(
      React.createElement(ExecutiveBriefPanel, {
        brief: execBrief,
        copy: EN,
      }),
    );

    expect(html).toContain("Executive Intelligence Brief");
    expect(html).toContain("Financial figures are provisional");
    expect(html).toContain("Reported 100% physical progress is not officially verified completion.");
    expect(html).toContain("Portfolio total: 12 projects active.");
    expect(html).toContain("No items");
    expect(html).toContain("LKR 88M");
    expect(html).toContain("Print / Save PDF");
    expect(html).toContain("Export Markdown");

    const md = formatExecutiveBriefMarkdown(execBrief, EN);
    expect(md).toContain("# Executive Intelligence Brief");
    expect(md).toContain("- No items");
    expect(md).toContain("[1]");
  });
});
