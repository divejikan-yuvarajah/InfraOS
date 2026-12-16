import type { AiLanguage } from "@infraos/shared-types";

import type { AuthenticatedActor } from "../../copilot/copilot.types.js";
import {
  runAgenticRag,
  type AgenticRagEvent,
  type AgenticRagFact,
} from "../rag/agentic-rag.js";
import type { AgentExecutedFact } from "../runtime/agent-loop.js";

export const EVIDENCE_AGENT_META = {
  key: "evidence" as const,
  promptVersion: "nexus-evidence-v1",
  requires: ["document.ask"] as const,
  budgets: {
    maxExtraRounds: 2,
    maxChunksTotal: 24,
    wallClockMs: 30_000,
  },
};

export type EvidenceAgentInput = {
  actor: AuthenticatedActor;
  question: string;
  subjectScope?: { projectIds?: string[]; agencyId?: string };
  language: AiLanguage;
  requestId: string;
  isCancelled: () => Promise<boolean>;
  onEvent?: (e: AgenticRagEvent) => Promise<void> | void;
  factOffset: number;
  wallClockMs?: number;
};

export type EvidenceAgentResult = {
  status: "ANSWERED" | "PARTIAL" | "INSUFFICIENT_EVIDENCE" | "FAILED" | "CANCELLED";
  answer?: {
    text: string;
    claims: Array<{ text: string; sourceRefs: number[]; supported: boolean }>;
  };
  executedFacts: Array<AgentExecutedFact & { documentId?: string; chunkId?: string; factType?: "document_chunk" }>;
  usage: { inputTokens: number; outputTokens: number };
  promptVersion: string;
};

export async function runEvidenceAgent(input: EvidenceAgentInput): Promise<EvidenceAgentResult> {
  const res = await runAgenticRag({
    actor: input.actor,
    question: input.question,
    subjectScope: input.subjectScope,
    language: input.language,
    requestId: input.requestId,
    isCancelled: input.isCancelled,
    onEvent: input.onEvent,
    factOffset: input.factOffset,
    budgets: {
      maxExtraRounds: EVIDENCE_AGENT_META.budgets.maxExtraRounds,
      maxChunksTotal: EVIDENCE_AGENT_META.budgets.maxChunksTotal,
      wallClockMs: input.wallClockMs ?? EVIDENCE_AGENT_META.budgets.wallClockMs,
    },
  });

  const mappedFacts: EvidenceAgentResult["executedFacts"] = res.facts.map((f: AgenticRagFact) => ({
    n: f.n,
    fact: f.fact,
    tool: f.tool,
    link: f.link,
    recordId: f.documentId,
    documentId: f.documentId,
    chunkId: f.chunkId,
    factType: "document_chunk",
  }));

  return {
    status: res.status === "OK" ? "ANSWERED" : res.status,
    answer: res.answer
      ? {
          text: res.answer.text,
          claims: res.answer.claims.map((c) => ({ ...c, supported: true })),
        }
      : undefined,
    executedFacts: mappedFacts,
    usage: res.usage,
    promptVersion: EVIDENCE_AGENT_META.promptVersion,
  };
}
