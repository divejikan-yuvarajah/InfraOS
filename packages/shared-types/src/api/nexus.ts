/**
 * Shared INFRAOS NEXUS multi-agent decision intelligence API contracts.
 *
 * `costLkr` in NexusAlternative.metrics is non-null only when an authorized
 * recorded cost fact exists; otherwise null plus an explicit assumption line.
 */

export const NEXUS_QUESTION_MAX_LENGTH = 800;

export type NexusSubject =
  | { kind: "conflict"; conflictId: string }
  | { kind: "project"; projectId: string }
  | { kind: "question"; text: string; pageContext?: { type: string; recordId?: string } };

export type NexusAgentKey =
  | "supervisor"
  | "spatial"
  | "schedule"
  | "finance"
  | "risk"
  | "evidence"
  | "scenario"
  | "validator"
  | "synthesizer";

export type NexusStatus =
  | "QUEUED"
  | "RUNNING"
  | "COMPLETED"
  | "PARTIAL"
  | "INSUFFICIENT_EVIDENCE"
  | "FAILED"
  | "CANCELLED";

export type NexusEventKind =
  | "AGENT_START"
  | "TOOL_CALL"
  | "RETRIEVAL"
  | "GRADE"
  | "AGENT_END"
  | "VALIDATION"
  | "ERROR";

export type NexusEventStatus =
  | "OK"
  | "DENIED"
  | "NOT_FOUND"
  | "UNAVAILABLE"
  | "ERROR"
  | "SKIPPED";

export type NexusEvent = {
  seq: number;
  at: string;
  agent: NexusAgentKey;
  kind: NexusEventKind;
  tool?: string;
  status: NexusEventStatus;
  labelKey: string;
  params?: Record<string, string | number>;
  durationMs: number;
  factCount?: number;
};

export type NexusSource = {
  n: number;
  type: "record" | "document_chunk" | "engine";
  recordId?: string;
  documentId?: string;
  chunkId?: string;
  label: string;
  link?: string;
  asOf?: string;
  tool: string;
  agent: NexusAgentKey;
};

export type NexusFinding = {
  agent: NexusAgentKey;
  text: string;
  sourceRefs: number[];
  severity?: "info" | "low" | "medium" | "high" | "critical";
  supported: boolean;
};

export type NexusAlternative = {
  key: "A" | "B" | "C";
  label: string;
  planKey?: string;
  scenarioSource: "current" | "advisor" | "simulation";
  metrics: {
    overlapDays: number | null;
    riskBand: string | null;
    score: number | null;
    durationDays: number | null;
    costLkr: number | null;
  };
  assumptions: string[];
  actionable: boolean;
  sourceRefs: number[];
};

export type NexusRecommendation = {
  alternativeKey: "A" | "B" | "C" | null;
  rationale: string;
  sourceRefs: number[];
  openConstraints: string[];
};

export type NexusEvidence = {
  level: "VERIFIED" | "PARTIAL" | "NONE";
  unverifiedFigures: string[];
  droppedClaims: number;
};

export type NexusDecisionBrief = {
  summary: string;
  findings: NexusFinding[];
  alternatives: NexusAlternative[];
  recommendation: NexusRecommendation | null;
  evidence: NexusEvidence;
  sources: NexusSource[];
  humanDecisionRequired: true;
};

export type NexusDecision = {
  action: "accept" | "reject" | "defer";
  alternativeKey?: "A" | "B" | "C";
  reasonCode?: string;
  at: string;
  byUserId: string;
};

export type NexusInvestigationDto = {
  id: string;
  subject: NexusSubject;
  status: NexusStatus;
  createdAt: string;
  updatedAt: string;
  events: NexusEvent[];
  brief?: NexusDecisionBrief;
  decision?: NexusDecision;
  usage: { inputTokens: number; outputTokens: number };
  errorCode?: string;
};

export const NEXUS_EXECUTIVE_SECTION_KEYS = [
  "status",
  "critical_delays",
  "unresolved_conflicts",
  "financial_exceptions",
  "upcoming_inspections",
  "priority_decisions",
  "recommended_actions",
] as const;

export type NexusExecutiveSectionKey = (typeof NEXUS_EXECUTIVE_SECTION_KEYS)[number];

export type NexusExecutiveClaim = {
  text: string;
  sourceRefs: number[];
  supported: boolean;
};

export type NexusExecutiveSection = {
  key: NexusExecutiveSectionKey;
  claims: NexusExecutiveClaim[];
  empty: boolean;
};

export type NexusExecutiveBriefDto = {
  asOf: string;
  scope: "platform" | "agency";
  status: "COMPLETED" | "PARTIAL" | "INSUFFICIENT_EVIDENCE";
  summary: string;
  sections: NexusExecutiveSection[];
  evidence: NexusEvidence;
  sources: NexusSource[];
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
  model: string;
  provisionalFinanceNotice: true;
  reportedProgressDisclaimer: true;
};
