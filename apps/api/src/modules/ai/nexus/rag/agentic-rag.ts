import type { AiLanguage, NexusEvent } from "@infraos/shared-types";

import { docContext, needPerm, type DCtx } from "../../../documents/document.common.js";
import { documentAccess } from "../../../documents/document-access.js";
import { DocumentChunk } from "../../../documents/models/document-chunk.model.js";
import { aiConfig } from "../../ai.config.js";
import { aiClient } from "../../ai-client.js";
import type { ExecutedFactRef } from "../../copilot/copilot-grounding.js";
import type { AuthenticatedActor } from "../../copilot/copilot.types.js";
import type { AuthenticatedActor as IdentityActor } from "../../../identity/auth/require-authenticated.js";
import { assembleContext, type ChunkLite } from "../../rag/context.js";
import { verifyAnswer } from "../../rag/grounding.js";
import { looksLikeInjection } from "../../rag/injection.js";
import { redactText } from "../../rag/redact.js";
import { rerank } from "../../rag/rerank.js";
import { resolveScope, type ScopeDoc } from "../../rag/scope.js";
import { truncate } from "../../rag/text.js";

export type AgenticRagEvent = Omit<NexusEvent, "seq" | "at"> & {
  at?: string;
};

export type AgenticRagFact = ExecutedFactRef & {
  type: "document_chunk";
  documentId: string;
  chunkId: string;
  label: string;
};

export type AgenticRagInput = {
  actor: AuthenticatedActor;
  question: string;
  subjectScope?: { projectIds?: string[]; agencyId?: string };
  language: AiLanguage;
  requestId: string;
  isCancelled: () => Promise<boolean>;
  onEvent?: (e: AgenticRagEvent) => Promise<void> | void;
  factOffset?: number;
  budgets?: {
    maxExtraRounds?: number;
    maxChunksTotal?: number;
    wallClockMs?: number;
  };
};

export type AgenticRagResult = {
  status: "OK" | "PARTIAL" | "INSUFFICIENT_EVIDENCE" | "FAILED" | "CANCELLED";
  answer?: {
    text: string;
    claims: Array<{ text: string; sourceRefs: number[] }>;
  };
  facts: AgenticRagFact[];
  subQuestions: Array<{ id: string; text: string; covered: boolean }>;
  usage: { inputTokens: number; outputTokens: number };
};

const DEFAULT_MAX_EXTRA_ROUNDS = 2;
const DEFAULT_MAX_CHUNKS_TOTAL = 24;
const DEFAULT_WALL_CLOCK_MS = 30_000;

function toIdentityActor(actor: AuthenticatedActor): IdentityActor | null {
  if (!actor.userId || !actor.roleKey) return null;
  return {
    userId: actor.userId,
    roleId: actor.roleId ?? "",
    roleKey: actor.roleKey,
    agencyId: actor.agencyId ?? "",
    credentialEpoch: actor.credentialEpoch ?? 0,
  };
}

/**
 * Evidence agent's iterative, self-grading Agentic RAG loop.
 * Enforces Express document ACL via resolveScope + allowedDocumentIds + re-authorization on hydrated chunks.
 * Never logs or emits raw chunk text in events.
 */
export async function runAgenticRag(input: AgenticRagInput): Promise<AgenticRagResult> {
  const started = Date.now();
  const maxExtraRounds = Math.min(2, Math.max(0, input.budgets?.maxExtraRounds ?? DEFAULT_MAX_EXTRA_ROUNDS));
  const maxChunksTotal = Math.max(1, Math.min(24, input.budgets?.maxChunksTotal ?? DEFAULT_MAX_CHUNKS_TOTAL));
  const wallClockMs = Math.max(1_000, input.budgets?.wallClockMs ?? DEFAULT_WALL_CLOCK_MS);
  const factOffset = input.factOffset ?? 0;

  let inputTokens = 0;
  let outputTokens = 0;

  const emit = async (e: AgenticRagEvent) => {
    await input.onEvent?.({ ...e, at: e.at ?? new Date().toISOString() });
  };

  // 1. Scope & authorization
  const authActor = toIdentityActor(input.actor);
  if (!authActor) {
    await emit({
      agent: "evidence",
      kind: "ERROR",
      status: "DENIED",
      labelKey: "nexus.rag.denied",
      durationMs: Date.now() - started,
    });
    return { status: "INSUFFICIENT_EVIDENCE", facts: [], subQuestions: [], usage: { inputTokens: 0, outputTokens: 0 } };
  }

  let d: DCtx;
  try {
    d = await docContext(authActor);
  } catch {
    return { status: "FAILED", facts: [], subQuestions: [], usage: { inputTokens: 0, outputTokens: 0 } };
  }

  try {
    needPerm(d.ctx, "document.ask");
  } catch {
    await emit({
      agent: "evidence",
      kind: "RETRIEVAL",
      status: "DENIED",
      labelKey: "nexus.rag.permission_denied",
      durationMs: Date.now() - started,
    });
    return { status: "INSUFFICIENT_EVIDENCE", facts: [], subQuestions: [], usage: { inputTokens: 0, outputTokens: 0 } };
  }

  let scopeDocs: Map<string, ScopeDoc>;
  try {
    const singleProjectId =
      input.subjectScope?.projectIds && input.subjectScope.projectIds.length === 1
        ? input.subjectScope.projectIds[0]
        : undefined;
    const resolved = await resolveScope(
      d,
      singleProjectId ? { mode: "PROJECT", projectId: singleProjectId } : { mode: "ALL" },
    );
    scopeDocs = new Map<string, ScopeDoc>();
    const projectSet = input.subjectScope?.projectIds?.length ? new Set(input.subjectScope.projectIds) : null;
    const agencyFilter = input.subjectScope?.agencyId;
    for (const [docId, doc] of resolved.docs.entries()) {
      if (projectSet && (!doc.projectId || !projectSet.has(doc.projectId))) continue;
      if (agencyFilter && doc.agencyId !== agencyFilter) continue;
      scopeDocs.set(docId, doc);
    }
  } catch {
    return { status: "INSUFFICIENT_EVIDENCE", facts: [], subQuestions: [], usage: { inputTokens: 0, outputTokens: 0 } };
  }

  const allowedDocumentIds = [...scopeDocs.keys()];
  if (allowedDocumentIds.length === 0) {
    return {
      status: "INSUFFICIENT_EVIDENCE",
      facts: [],
      subQuestions: [],
      usage: { inputTokens: 0, outputTokens: 0 },
    };
  }

  if (await input.isCancelled()) {
    return { status: "CANCELLED", facts: [], subQuestions: [], usage: { inputTokens, outputTokens } };
  }

  // 2. Decompose via ragDecompose (fallback to original question on failure)
  let subQuestions: Array<{ id: string; text: string; query: string; covered: boolean }> = [];
  const decompStart = Date.now();
  try {
    const dec = await aiClient().ragDecompose({
      language: input.language,
      question: input.question,
      contextHints: [],
      maxSubQuestions: 4,
      maxOutputTokens: 1000,
    });
    inputTokens += dec.usage.inputTokens;
    outputTokens += dec.usage.outputTokens;
    const parsed = dec.output.subQuestions.slice(0, 4);
    subQuestions = parsed.length
      ? parsed.map((sq) => ({ id: sq.id, text: sq.text, query: sq.text, covered: false }))
      : [{ id: "sq1", text: input.question.slice(0, 300), query: input.question, covered: false }];
  } catch {
    await emit({
      agent: "evidence",
      kind: "ERROR",
      status: "SKIPPED",
      labelKey: "nexus.rag.decompose_fallback",
      durationMs: Date.now() - decompStart,
    });
    subQuestions = [{ id: "sq1", text: input.question.slice(0, 300), query: input.question, covered: false }];
  }

  // 3 & 4. Iterative retrieve + self-grade loop (1 initial + <= maxExtraRounds)
  type KeptChunk = ChunkLite & { dense: number };
  const chunkPool = new Map<string, KeptChunk>();
  const cfg = aiConfig;
  let wallClockExceeded = false;
  let activeSubQuestions = [...subQuestions];

  for (let round = 0; round <= maxExtraRounds; round++) {
    if (Date.now() - started > wallClockMs) {
      wallClockExceeded = true;
      break;
    }
    if (await input.isCancelled()) {
      return {
        status: "CANCELLED",
        facts: [],
        subQuestions: subQuestions.map(({ id, text, covered }) => ({ id, text, covered })),
        usage: { inputTokens, outputTokens },
      };
    }

    const beforePoolSize = chunkPool.size;

    for (let sqIdx = 0; sqIdx < activeSubQuestions.length; sqIdx++) {
      const sq = activeSubQuestions[sqIdx]!;
      if (chunkPool.size >= maxChunksTotal) break;
      if (Date.now() - started > wallClockMs) {
        wallClockExceeded = true;
        break;
      }

      const retStart = Date.now();
      let searchRes;
      try {
        searchRes = await aiClient().search({
          query: sq.query,
          allowedDocumentIds,
          topK: cfg.rag.topK,
        });
      } catch {
        await emit({
          agent: "evidence",
          kind: "RETRIEVAL",
          status: "UNAVAILABLE",
          labelKey: "nexus.rag.search_unavailable",
          params: { subQuestionIndex: sqIdx, round },
          durationMs: Date.now() - retStart,
        });
        continue;
      }
      if (searchRes.tokens > 0) inputTokens += searchRes.tokens;

      const hitChunkIds = searchRes.hits.map((h) => h.chunkId);
      const rows = hitChunkIds.length
        ? await DocumentChunk.find({ chunkId: { $in: hitChunkIds }, status: "ACTIVE" })
            .select("+content chunkId documentId versionNo chunkIndex pageStart pageEnd section")
            .lean()
        : [];
      const byChunk = new Map(rows.map((r) => [r.chunkId, r]));

      const authorized: KeptChunk[] = [];
      for (const h of searchRes.hits) {
        const row = byChunk.get(h.chunkId);
        const doc = scopeDocs.get(h.documentId);
        const live =
          row &&
          doc &&
          String(row.documentId) === h.documentId &&
          row.versionNo === h.versionNo &&
          doc.indexedVersionNo === h.versionNo &&
          documentAccess(d.viewer, doc.facts);
        if (!live || !row || !doc) continue;
        authorized.push({
          chunkId: row.chunkId,
          documentId: h.documentId,
          versionNo: row.versionNo,
          chunkIndex: row.chunkIndex,
          pageStart: row.pageStart ?? null,
          pageEnd: row.pageEnd ?? null,
          section: row.section ?? null,
          text: (row as unknown as { content: string }).content,
          title: doc.title,
          category: doc.category,
          dense: h.score,
        });
      }

      const ranked = rerank(
        sq.query,
        authorized.map((a) => ({ ...a })),
        scopeDocs.size > 1 ? { perDocCap: cfg.rag.perDocCap } : {},
      );

      let injectionDropped = 0;
      let keptThisQuery = 0;
      for (const item of ranked) {
        if (looksLikeInjection(item.text)) {
          injectionDropped += 1;
          continue;
        }
        const redacted = cfg.chat.redactContext ? redactText(item.text).text : item.text;
        if (!chunkPool.has(item.chunkId) && chunkPool.size < maxChunksTotal) {
          chunkPool.set(item.chunkId, { ...item, text: redacted });
          keptThisQuery += 1;
        }
      }

      await emit({
        agent: "evidence",
        kind: "RETRIEVAL",
        status: "OK",
        labelKey: "nexus.rag.retrieval",
        params: {
          subQuestionIndex: sqIdx,
          hits: searchRes.hits.length,
          kept: keptThisQuery,
          injectionDropped,
        },
        durationMs: Date.now() - retStart,
        factCount: keptThisQuery,
      });
    }

    if (wallClockExceeded) break;
    if (chunkPool.size === 0) break;
    if (round > 0 && chunkPool.size === beforePoolSize) break;

    if (await input.isCancelled()) {
      return {
        status: "CANCELLED",
        facts: [],
        subQuestions: subQuestions.map(({ id, text, covered }) => ({ id, text, covered })),
        usage: { inputTokens, outputTokens },
      };
    }

    // Grade coverage via ragGrade
    const gradeStart = Date.now();
    try {
      const gradeRes = await aiClient().ragGrade({
        language: input.language,
        subQuestions: subQuestions.map((s) => ({ id: s.id, text: s.text })),
        chunks: [...chunkPool.values()].slice(0, 24).map((c) => ({
          chunkId: c.chunkId,
          documentId: c.documentId,
          text: truncate(c.text, 1200),
        })),
        maxOutputTokens: 1500,
      });
      inputTokens += gradeRes.usage.inputTokens;
      outputTokens += gradeRes.usage.outputTokens;

      const gradeById = new Map(gradeRes.output.grades.map((g) => [g.subQuestionId, g]));
      const nextActive: typeof activeSubQuestions = [];
      for (const sq of subQuestions) {
        const g = gradeById.get(sq.id);
        if (g?.covered) {
          sq.covered = true;
        } else if (g?.reformulation && g.reformulation.trim()) {
          sq.query = g.reformulation.trim();
          nextActive.push(sq);
        }
      }

      const coveredCount = subQuestions.filter((s) => s.covered).length;
      await emit({
        agent: "evidence",
        kind: "GRADE",
        status: "OK",
        labelKey: "nexus.rag.grade",
        params: { covered: coveredCount, total: subQuestions.length },
        durationMs: Date.now() - gradeStart,
      });

      if (coveredCount === subQuestions.length || nextActive.length === 0) break;
      activeSubQuestions = nextActive;
    } catch {
      await emit({
        agent: "evidence",
        kind: "GRADE",
        status: "ERROR",
        labelKey: "nexus.rag.grade_error",
        params: { covered: subQuestions.filter((s) => s.covered).length, total: subQuestions.length },
        durationMs: Date.now() - gradeStart,
      });
      break;
    }
  }

  if (chunkPool.size === 0) {
    return {
      status: wallClockExceeded ? "PARTIAL" : "INSUFFICIENT_EVIDENCE",
      facts: [],
      subQuestions: subQuestions.map(({ id, text, covered }) => ({ id, text, covered })),
      usage: { inputTokens, outputTokens },
    };
  }

  if (await input.isCancelled()) {
    return {
      status: "CANCELLED",
      facts: [],
      subQuestions: subQuestions.map(({ id, text, covered }) => ({ id, text, covered })),
      usage: { inputTokens, outputTokens },
    };
  }

  // 5. Answer via existing answer + grounding path
  const rankedFinal = rerank(input.question, [...chunkPool.values()], scopeDocs.size > 1 ? { perDocCap: cfg.rag.perDocCap } : {});
  const context = assembleContext({
    ranked: rankedFinal,
    neighbours: [],
    maxChunks: Math.min(maxChunksTotal, cfg.rag.contextChunks),
    maxChars: cfg.rag.contextMaxChars,
  });

  // Map every assembled context chunk to an ExecutedFactRef offset by factOffset
  const facts: AgenticRagFact[] = context.map((c) => {
    const n = factOffset + c.n;
    const label = `${c.title}${c.section ? ` — ${c.section}` : ""}`;
    return {
      n,
      type: "document_chunk",
      documentId: c.documentId,
      chunkId: c.chunkId,
      label,
      tool: "search_documents",
      link: `/documents/${c.documentId}`,
      fact: {
        id: c.chunkId,
        label,
        value: truncate(c.text, 400),
        ref: { type: "DocumentChunk", id: c.documentId, label },
        basis: "RECORDED",
      },
    };
  });

  if (wallClockExceeded) {
    return {
      status: "PARTIAL",
      facts,
      subQuestions: subQuestions.map(({ id, text, covered }) => ({ id, text, covered })),
      usage: { inputTokens, outputTokens },
    };
  }

  try {
    const completion = await aiClient().answer({
      language: input.language,
      question: input.question.slice(0, 600),
      sources: context.map((c) => ({
        n: c.n,
        title: truncate(c.title, 200),
        category: c.category,
        text: c.text,
      })),
      maxOutputTokens: cfg.chat.qaMaxOutputTokens,
    });
    inputTokens += completion.usage.inputTokens;
    outputTokens += completion.usage.outputTokens;

    const grounded = verifyAnswer(completion.output, context);
    const validFactNs = new Set(facts.map((f) => f.n));
    const claims = grounded.claims
      .filter((cl) => cl.supported)
      .map((cl) => ({
        text: cl.text,
        sourceRefs: cl.citationNs
          .map((localN) => factOffset + localN)
          .filter((n) => validFactNs.has(n)),
      }))
      .filter((cl) => cl.sourceRefs.length > 0);

    const status =
      grounded.status === "ANSWERED"
        ? "OK"
        : grounded.status === "PARTIAL"
          ? "PARTIAL"
          : "INSUFFICIENT_EVIDENCE";

    return {
      status,
      answer: { text: grounded.text, claims },
      facts,
      subQuestions: subQuestions.map(({ id, text, covered }) => ({ id, text, covered })),
      usage: { inputTokens, outputTokens },
    };
  } catch {
    return {
      status: facts.length > 0 ? "PARTIAL" : "FAILED",
      facts,
      subQuestions: subQuestions.map(({ id, text, covered }) => ({ id, text, covered })),
      usage: { inputTokens, outputTokens },
    };
  }
}
