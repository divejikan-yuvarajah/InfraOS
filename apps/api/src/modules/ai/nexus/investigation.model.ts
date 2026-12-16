import mongoose, { Schema } from "mongoose";
import { AI_LANGUAGES } from "@infraos/shared-types";

import { nonNegativeInteger, reference, textField } from "../../../shared/database/fields.js";

const NEXUS_AGENT_KEYS = [
  "supervisor",
  "spatial",
  "schedule",
  "finance",
  "risk",
  "evidence",
  "scenario",
  "validator",
  "synthesizer",
] as const;

const NEXUS_STATUSES = [
  "QUEUED",
  "RUNNING",
  "COMPLETED",
  "PARTIAL",
  "INSUFFICIENT_EVIDENCE",
  "FAILED",
  "CANCELLED",
] as const;

const NEXUS_EVENT_KINDS = [
  "AGENT_START",
  "TOOL_CALL",
  "RETRIEVAL",
  "GRADE",
  "AGENT_END",
  "VALIDATION",
  "ERROR",
] as const;

const NEXUS_EVENT_STATUSES = [
  "OK",
  "DENIED",
  "NOT_FOUND",
  "UNAVAILABLE",
  "ERROR",
  "SKIPPED",
] as const;

const pageContextSchema = new Schema(
  {
    type: textField(40, true),
    recordId: textField(100),
  },
  { _id: false, strict: "throw" },
);

const subjectSchema = new Schema(
  {
    kind: { type: String, enum: ["conflict", "project", "question"], required: true },
    conflictId: textField(100),
    projectId: textField(100),
    text: textField(800),
    pageContext: { type: pageContextSchema },
  },
  { _id: false, strict: "throw" },
);

const eventSchema = new Schema(
  {
    seq: { type: Number, required: true, min: 1 },
    at: { type: Date, required: true, default: Date.now },
    agent: { type: String, enum: NEXUS_AGENT_KEYS, required: true },
    kind: { type: String, enum: NEXUS_EVENT_KINDS, required: true },
    tool: textField(80),
    status: { type: String, enum: NEXUS_EVENT_STATUSES, required: true },
    labelKey: textField(120, true),
    params: { type: Schema.Types.Mixed },
    durationMs: { ...nonNegativeInteger(), default: 0 },
    factCount: nonNegativeInteger(),
  },
  { _id: false, strict: "throw" },
);

const sourceSchema = new Schema(
  {
    n: { type: Number, required: true, min: 1 },
    type: { type: String, enum: ["record", "document_chunk", "engine"], required: true },
    recordId: textField(100),
    documentId: textField(100),
    chunkId: textField(160),
    label: textField(240, true),
    link: textField(300),
    asOf: textField(60),
    tool: textField(80, true),
    agent: { type: String, enum: NEXUS_AGENT_KEYS, required: true },
  },
  { _id: false, strict: "throw" },
);

const findingSchema = new Schema(
  {
    agent: { type: String, enum: NEXUS_AGENT_KEYS, required: true },
    text: textField(1500, true),
    sourceRefs: { type: [Number], default: [] },
    severity: { type: String, enum: ["info", "low", "medium", "high", "critical"] },
    supported: { type: Boolean, required: true, default: true },
  },
  { _id: false, strict: "throw" },
);

const alternativeSchema = new Schema(
  {
    key: { type: String, enum: ["A", "B", "C"], required: true },
    label: textField(200, true),
    planKey: textField(120),
    scenarioSource: { type: String, enum: ["current", "advisor", "simulation"], required: true },
    metrics: {
      type: new Schema(
        {
          overlapDays: { type: Number, default: null },
          riskBand: { type: String, default: null },
          score: { type: Number, default: null },
          durationDays: { type: Number, default: null },
          costLkr: { type: Number, default: null },
        },
        { _id: false, strict: "throw" },
      ),
      required: true,
    },
    assumptions: { type: [textField(300)], default: [] },
    actionable: { type: Boolean, required: true },
    sourceRefs: { type: [Number], default: [] },
  },
  { _id: false, strict: "throw" },
);

const recommendationSchema = new Schema(
  {
    alternativeKey: { type: String, enum: ["A", "B", "C"], default: null },
    rationale: textField(1500, true),
    sourceRefs: { type: [Number], default: [] },
    openConstraints: { type: [textField(300)], default: [] },
  },
  { _id: false, strict: "throw" },
);

const evidenceSchema = new Schema(
  {
    level: { type: String, enum: ["VERIFIED", "PARTIAL", "NONE"], required: true },
    unverifiedFigures: { type: [String], default: [] },
    droppedClaims: { ...nonNegativeInteger(), default: 0 },
  },
  { _id: false, strict: "throw" },
);

const briefSchema = new Schema(
  {
    summary: textField(4000),
    findings: { type: [findingSchema], default: [] },
    alternatives: { type: [alternativeSchema], default: [] },
    recommendation: { type: recommendationSchema, default: null },
    evidence: { type: evidenceSchema, required: true },
    sources: { type: [sourceSchema], default: [] },
    humanDecisionRequired: { type: Boolean, required: true, default: true },
  },
  { _id: false, strict: "throw" },
);

const decisionSchema = new Schema(
  {
    action: { type: String, enum: ["accept", "reject", "defer"], required: true },
    alternativeKey: { type: String, enum: ["A", "B", "C"] },
    reasonCode: textField(120),
    at: { type: Date, required: true },
    byUserId: textField(100, true),
  },
  { _id: false, strict: "throw" },
);

const usageSchema = new Schema(
  {
    inputTokens: { ...nonNegativeInteger(), default: 0 },
    outputTokens: { ...nonNegativeInteger(), default: 0 },
  },
  { _id: false, strict: "throw" },
);

/**
 * Persisted NEXUS multi-agent investigations.
 * Private to creator (mirrors Copilot turn ownership policy).
 * Never stores raw document chunk text.
 * Expires via TTL (30 days, matching Copilot turns).
 */
const investigationSchema = new Schema(
  {
    actorId: reference("User"),
    agencyId: reference("Agency", false),
    subject: { type: subjectSchema, required: true },
    language: { type: String, enum: AI_LANGUAGES, required: true, default: "en" },
    status: { type: String, enum: NEXUS_STATUSES, required: true, default: "QUEUED" },
    events: { type: [eventSchema], default: [] },
    brief: { type: briefSchema },
    decision: { type: decisionSchema },
    usage: { type: usageSchema, default: () => ({ inputTokens: 0, outputTokens: 0 }) },
    model: textField(120),
    promptVersions: { type: Schema.Types.Mixed },
    requestId: textField(100),
    cancelRequested: { type: Boolean, default: false },
    errorCode: textField(60),
    expiresAt: { type: Date, required: true },
  },
  {
    timestamps: true,
    strict: "throw",
    collection: "nexus_investigations",
  },
);

// Approved compound index (actor's paginated history)
investigationSchema.index({ actorId: 1, createdAt: -1 });
// TTL retention matching Copilot turns (30 days)
investigationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type NexusInvestigationDocument = mongoose.InferSchemaType<typeof investigationSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const NexusInvestigation =
  (mongoose.models.NexusInvestigation as mongoose.Model<NexusInvestigationDocument> | undefined) ??
  mongoose.model<NexusInvestigationDocument>("NexusInvestigation", investigationSchema);
