import { z } from "zod";

/** zod mirrors of apps/ai-service/app/schemas.py. Shared JSON fixtures in apps/ai-service/tests/fixtures are validated by both sides. */
const objectId = z.string().regex(/^[a-f0-9]{24}$/);
const sha256 = z.string().regex(/^[a-f0-9]{64}$/);

export const MAX_CHUNKS = 1500;
export const MAX_CHUNK_CHARS = 20_000;

export const serviceError = z.object({ code: z.string().max(60), message: z.string().max(300), retryable: z.boolean(), requestId: z.string().max(100) });

export const extractChunkResponse = z.object({
  fileSha256: sha256,
  pipelineVersion: z.string().min(1).max(20),
  pageCount: z.number().int().nonnegative().nullable(),
  pages: z.array(z.object({ page: z.number().int().positive().nullable(), charCount: z.number().int().nonnegative() })).max(5000),
  chunks: z.array(z.object({
    chunkId: z.string().regex(/^[a-f0-9]{24}:\d+:\d+$/),
    chunkIndex: z.number().int().nonnegative(),
    text: z.string().min(1).max(MAX_CHUNK_CHARS),
    pageStart: z.number().int().positive().nullable(),
    pageEnd: z.number().int().positive().nullable(),
    section: z.string().max(160).nullable(),
    contentHash: sha256,
    charCount: z.number().int().nonnegative(),
    tokenEstimate: z.number().int().nonnegative(),
  })).max(MAX_CHUNKS),
  stats: z.object({
    pages: z.number().int().nonnegative(), chars: z.number().int().nonnegative(), chunks: z.number().int().nonnegative(),
    duplicatesDropped: z.number().int().nonnegative(), truncated: z.boolean(),
    scripts: z.record(z.string(), z.number().int().nonnegative()), dominantScripts: z.array(z.string().max(10)).max(5),
  }),
  warnings: z.array(z.string().max(40)).max(20),
});
export type ExtractChunkResponse = z.infer<typeof extractChunkResponse>;

export const indexRequest = z.object({
  documentId: objectId, versionNo: z.number().int().positive(), projectId: objectId.nullable(), agencyId: objectId, category: z.string().min(1).max(60),
  chunks: z.array(z.object({
    chunkId: z.string(), chunkIndex: z.number().int().nonnegative(), text: z.string().min(1).max(MAX_CHUNK_CHARS),
    pageStart: z.number().int().positive().nullable(), pageEnd: z.number().int().positive().nullable(), section: z.string().max(160).nullable(), contentHash: sha256,
  })).min(1).max(MAX_CHUNKS),
});
export type IndexRequest = z.infer<typeof indexRequest>;

export const indexResponse = z.object({
  embedded: z.number().int().nonnegative(), skipped: z.number().int().nonnegative(), tokens: z.number().int().nonnegative(),
  model: z.string().min(1).max(120), dimension: z.number().int().positive(), collection: z.string().min(1).max(200),
});
export type IndexResponse = z.infer<typeof indexResponse>;

export const dropCollectionResponse = z.object({ dropped: z.boolean() });
export const deleteResponse = z.object({ removed: z.number().int().nonnegative() });

export const searchRequest = z.object({
  query: z.string().min(1).max(1000), allowedDocumentIds: z.array(objectId).min(1).max(500), topK: z.number().int().min(1).max(50).optional(),
  filters: z.object({ category: z.string().max(60).optional(), projectId: objectId.optional() }).optional(),
});
export type SearchRequest = z.infer<typeof searchRequest>;

export const searchResponse = z.object({
  hits: z.array(z.object({
    chunkId: z.string(), documentId: objectId, versionNo: z.number().int().positive(), score: z.number(),
    pageStart: z.number().int().positive().nullable(), pageEnd: z.number().int().positive().nullable(),
  })).max(50),
  model: z.string(), dimension: z.number().int().positive(), tokens: z.number().int().nonnegative(),
});
export type SearchResponse = z.infer<typeof searchResponse>;

export const readyResponse = z.object({
  status: z.enum(["ready", "degraded"]),
  checks: z.object({ config: z.boolean(), qdrant: z.boolean(), embeddingProviderConfigured: z.boolean() }),
  embeddingModel: z.string().nullable(),
  collectionBase: z.string(),
});
export type ReadyResponse = z.infer<typeof readyResponse>;

export const capabilitiesResponse = z.object({
  pipelineVersion: z.string(), ocr: z.boolean(), unsupported: z.array(z.string()),
  supported: z.array(z.object({ format: z.string(), mimeTypes: z.array(z.string()) })),
  limits: z.object({ maxBodyBytes: z.number(), maxPages: z.number(), maxChars: z.number(), maxChunks: z.number() }),
  embedding: z.object({ model: z.string().nullable(), dimension: z.number().int().positive().nullable() }),
  collectionBase: z.string(),
  chat: z.object({ model: z.string().nullable(), strongModel: z.string().nullable(), structuredMode: z.enum(["json_schema", "json_object"]), promptVersions: z.record(z.string(), z.string()), concurrency: z.number() }).optional(),
});
export type CapabilitiesResponse = z.infer<typeof capabilitiesResponse>;

export const reindexPlanResponse = z.object({
  configuredModel: z.string().nullable(), dimension: z.number().int().positive().nullable(), targetCollection: z.string().nullable(),
  collections: z.array(z.object({ name: z.string(), points: z.number().int().nonnegative() })), targetExists: z.boolean(),
});
export type ReindexPlanResponse = z.infer<typeof reindexPlanResponse>;

// ---------------------------------------------------------------- Batch 10: LLM endpoints (mirrors apps/ai-service/app/llm/schemas.py)

export const llmSource = z.object({ n: z.number().int().positive().max(5000), title: z.string().max(200), category: z.string().max(60).optional(), text: z.string().min(1).max(20_000) });
export type LlmSource = z.infer<typeof llmSource>;
const language = z.enum(["en", "si", "ta"]);
const usage = z.object({ inputTokens: z.number().int().nonnegative(), outputTokens: z.number().int().nonnegative() });
const quoteRef = z.object({ n: z.number().int().positive(), quote: z.string().max(600) });
const llmMeta = { usage, model: z.string().max(120), promptVersion: z.string().max(40), structuredMode: z.enum(["json_schema", "json_object"]) };

export const answerRequest = z.object({ language, question: z.string().min(1).max(600), sources: z.array(llmSource).min(1).max(30), maxOutputTokens: z.number().int().min(100).max(4000) });
export type AnswerRequest = z.infer<typeof answerRequest>;
export const modelAnswer = z.object({
  status: z.enum(["ANSWERED", "PARTIAL", "INSUFFICIENT_EVIDENCE"]), answer: z.string().max(6000),
  claims: z.array(z.object({ text: z.string().max(1500), citations: z.array(z.number().int().positive()).max(10) })).max(30),
  citations: z.array(quoteRef).max(40), missing_info: z.array(z.string().max(300)).max(10),
});
export type ModelAnswer = z.infer<typeof modelAnswer>;
export const answerResponse = z.object({ output: modelAnswer, ...llmMeta });
export type AnswerResponse = z.infer<typeof answerResponse>;

const note = z.object({ text: z.string().max(1500), citations: z.array(quoteRef).max(10) });
export type LlmNote = z.infer<typeof note>;
export const mapRequest = z.object({ language, template: z.string().max(40), windowIndex: z.number().int().nonnegative(), windowCount: z.number().int().positive(), sources: z.array(llmSource).min(1).max(40), maxOutputTokens: z.number().int().min(100).max(4000) });
export const mapResponse = z.object({ output: z.object({ notes: z.array(note).max(40) }), ...llmMeta });
export type MapResponse = z.infer<typeof mapResponse>;

const sectionItem = z.object({ text: z.string().max(1500), date: z.string().max(80).nullable().optional(), citations: z.array(quoteRef).max(10) });
export const summarySection = z.object({ key: z.string().max(40), items: z.array(sectionItem).max(40) });
export type SummarySection = z.infer<typeof summarySection>;
export const reduceRequest = z.object({
  language, template: z.string().max(40), mode: z.enum(["notes", "final"]), sectionKeys: z.array(z.string().max(40)).max(20), notes: z.array(note).min(1).max(400), maxOutputTokens: z.number().int().min(100).max(4000), strong: z.boolean().optional(),
});
export const reduceResponse = z.object({ output: z.object({ notes: z.array(note).max(80).nullable().optional(), sections: z.array(summarySection).max(20).nullable().optional() }), ...llmMeta });
export type ReduceResponse = z.infer<typeof reduceResponse>;

export const extractRequest = z.object({
  language, template: z.string().max(40), fields: z.array(z.object({ key: z.string().max(60), type: z.string().max(20), repeats: z.boolean().optional() })).min(1).max(20),
  sources: z.array(llmSource).min(1).max(40), maxOutputTokens: z.number().int().min(100).max(4000), strong: z.boolean().optional(),
});
export const extractResponse = z.object({
  output: z.object({ fields: z.array(z.object({ key: z.string().max(60), status: z.enum(["FOUND", "NOT_FOUND", "AMBIGUOUS"]), values: z.array(z.object({ rawText: z.string().max(1500), citations: z.array(quoteRef).max(6) })).max(30) })).max(20) }),
  ...llmMeta,
});
export type ExtractResponse = z.infer<typeof extractResponse>;

export const riskNarrativeRequest = z.object({
  language,
  projectCode: z.string().min(1).max(50),
  overallLevel: z.string().min(1).max(30),
  overallIndex: z.number().int().min(0).max(100).optional(),
  categories: z.array(z.record(z.string(), z.unknown())).default([]),
  indicators: z.array(z.record(z.string(), z.unknown())).default([]),
  maxOutputTokens: z.number().int().min(100).max(4000).default(1500),
});
export type RiskNarrativeRequest = z.infer<typeof riskNarrativeRequest>;

export const riskNarrativeResponse = z.object({
  output: z.object({
    summary: z.string(),
    categories: z.array(
      z.object({
        category: z.string(),
        text: z.string(),
      }),
    ).default([]),
    questionsToAsk: z.array(z.string()).default([]),
  }),
  ...llmMeta,
});
export type RiskNarrativeResponse = z.infer<typeof riskNarrativeResponse>;

export const visionAnalyzeRequest = z.object({
  images: z.array(z.object({
    n: z.number().int().min(1).max(6),
    dataUrl: z.string().min(10),
  })).min(1).max(6),
  context: z.object({
    projectType: z.string().max(80),
    inspectionType: z.string().max(80),
    milestones: z.array(z.object({
      title: z.string().max(200),
      plannedStart: z.string().nullable().optional(),
      plannedEnd: z.string().nullable().optional(),
      reportedProgress: z.number().nullable().optional(),
    })).default([]),
    claimedProgress: z.number().nullable().optional(),
    previousVerifiedProgress: z.record(z.string(), z.unknown()).nullable().optional(),
    inspectionDate: z.string().max(40),
  }),
  maxOutputTokens: z.number().int().min(100).max(4000).default(2000),
});
export type VisionAnalyzeRequest = z.infer<typeof visionAnalyzeRequest>;

export const visionAnalyzeResponse = z.object({
  output: z.object({
    images: z.array(z.object({
      n: z.number().int().min(1).max(6),
      activityDescription: z.string().max(400),
      visibleWorkIndicators: z.array(z.object({
        label: z.string().max(80),
        certainty: z.enum(["CLEAR", "POSSIBLE"]),
      })).default([]),
      qualityIssues: z.array(z.enum([
        "BLURRY", "DARK", "OVEREXPOSED", "PARTIAL_VIEW",
        "NO_SCALE_REFERENCE", "OBSTRUCTED", "LOW_RESOLUTION", "OTHER",
      ])).default([]),
      notes: z.string().max(300).nullable().optional(),
    })),
    overall: z.object({
      consistencyWithReportedStage: z.enum(["CONSISTENT", "PARTIALLY_CONSISTENT", "INCONSISTENT", "INDETERMINATE"]),
      rationale: z.string().max(600),
    }),
    potentialDiscrepancies: z.array(z.object({
      statement: z.string().max(300),
      imageNs: z.array(z.number().int()),
      severity: z.enum(["LOW", "MODERATE", "HIGH"]),
    })).default([]),
    cannotBeDetermined: z.array(z.string().max(200)).default([]),
    questionsForInspector: z.array(z.string().max(200)).default([]),
  }),
  ...llmMeta,
});
export type VisionAnalyzeResponse = z.infer<typeof visionAnalyzeResponse>;

export const copilotStepRequest = z.object({
  language,
  conversation: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().max(2000),
  })).default([]),
  pageContext: z.record(z.string(), z.unknown()).nullable().optional(),
  toolCatalog: z.array(z.object({
    name: z.string().max(80),
    description: z.string().max(500),
    argsSchema: z.record(z.string(), z.unknown()).default({}),
  })).default([]),
  toolResults: z.array(z.object({
    callId: z.string().max(80),
    tool: z.string().max(80),
    facts: z.array(z.record(z.string(), z.unknown())).default([]),
    status: z.enum(["OK", "DENIED", "NOT_FOUND", "UNAVAILABLE", "ERROR"]),
  })).default([]),
  round: z.number().int().min(1).max(5),
  maxOutputTokens: z.number().int().min(100).max(4000).default(2500),
  model: z.string().min(1).max(120).optional(),
  agentInstructions: z.string().max(1500).nullable().optional(),
  promptVersion: z.string().max(40).nullable().optional(),
});
export type CopilotStepRequest = z.infer<typeof copilotStepRequest>;

export const copilotStepResponse = z.object({
  output: z.object({
    type: z.enum(["tool_calls", "final"]),
    calls: z.array(z.object({
      id: z.string().max(80),
      tool: z.string().max(80),
      args: z.record(z.string(), z.unknown()).default({}),
    })).default([]),
    answer: z.string().max(6000).nullable().optional(),
    claims: z.array(z.object({
      text: z.string().max(1500),
      sourceRefs: z.array(z.number().int()),
    })).default([]),
    missingInfo: z.array(z.string()).default([]),
  }),
  ...llmMeta,
});
export type CopilotStepResponse = z.infer<typeof copilotStepResponse>;

// ---- NEXUS: rag-decompose
export const ragDecomposeRequest = z.object({
  language,
  question: z.string().min(1).max(2000),
  contextHints: z.array(z.string().max(300)).max(5).default([]),
  maxSubQuestions: z.number().int().min(1).max(4).default(3),
  maxOutputTokens: z.number().int().min(100).max(4000).default(1000),
}).strict();
export type RagDecomposeRequest = z.infer<typeof ragDecomposeRequest>;

export const ragDecomposeResponse = z.object({
  output: z.object({
    subQuestions: z.array(z.object({
      id: z.string().min(1).max(40),
      text: z.string().min(1).max(300),
      keywords: z.array(z.string()).max(8).default([]),
      categoryHint: z.string().max(60).nullable().optional(),
    })).max(4).default([]),
  }),
  ...llmMeta,
});
export type RagDecomposeResponse = z.infer<typeof ragDecomposeResponse>;

// ---- NEXUS: rag-grade
export const ragGradeRequest = z.object({
  language,
  subQuestions: z.array(z.object({
    id: z.string().min(1).max(40),
    text: z.string().min(1).max(300),
  }).strict()).min(1).max(8),
  chunks: z.array(z.object({
    chunkId: z.string().min(1).max(80),
    documentId: z.string().min(1).max(80),
    text: z.string().min(1).max(1200),
  }).strict()).max(24).default([]),
  maxOutputTokens: z.number().int().min(100).max(4000).default(1500),
}).strict();
export type RagGradeRequest = z.infer<typeof ragGradeRequest>;

export const ragGradeResponse = z.object({
  output: z.object({
    grades: z.array(z.object({
      subQuestionId: z.string().min(1).max(40),
      covered: z.boolean(),
      supportingChunkIds: z.array(z.string()).max(24).default([]),
      missing: z.string().max(300).default(""),
      reformulation: z.string().max(300).nullable().optional(),
    })).max(8).default([]),
  }),
  ...llmMeta,
});
export type RagGradeResponse = z.infer<typeof ragGradeResponse>;

// ---- NEXUS: nexus-plan
export const nexusPlanRequest = z.object({
  language,
  question: z.string().min(1).max(2000),
  pageContext: z.record(z.string(), z.unknown()).nullable().optional(),
  availableAgents: z.array(z.string().min(1).max(40)).min(1).max(12),
  maxOutputTokens: z.number().int().min(100).max(4000).default(1000),
}).strict();
export type NexusPlanRequest = z.infer<typeof nexusPlanRequest>;

export const nexusPlanResponse = z.object({
  output: z.object({
    agents: z.array(z.object({
      key: z.string().min(1).max(40),
      subTask: z.string().min(1).max(300),
    })).max(12).default([]),
    rationale: z.string().max(300).default(""),
  }),
  ...llmMeta,
});
export type NexusPlanResponse = z.infer<typeof nexusPlanResponse>;

// ---- NEXUS: nexus-synthesize
export const nexusSynthesizeRequest = z.object({
  language,
  mode: z.enum(["decision", "executive"]),
  subjectSummary: z.string().min(1).max(1000),
  facts: z.array(z.object({
    n: z.number().int().min(1).max(5000),
    agent: z.string().min(1).max(40),
    tool: z.string().min(1).max(80),
    text: z.string().min(1).max(400),
  }).strict()).max(120).default([]),
  findingsDraft: z.array(z.record(z.string(), z.unknown())).max(40).nullable().optional(),
  alternatives: z.array(z.record(z.string(), z.unknown())).max(6).nullable().optional(),
  sectionKeys: z.array(z.string().min(1).max(60)).max(12).nullable().optional(),
  strong: z.boolean().default(true),
  maxOutputTokens: z.number().int().min(100).max(4000).default(2500),
}).strict();
export type NexusSynthesizeRequest = z.infer<typeof nexusSynthesizeRequest>;

export const nexusSynthesizeResponse = z.object({
  output: z.object({
    summary: z.string().max(3000).default(""),
    findings: z.array(z.object({
      agent: z.string().min(1).max(40),
      text: z.string().min(1).max(1500),
      sourceRefs: z.array(z.number().int()).max(20).default([]),
      severity: z.enum(["info", "low", "medium", "high", "critical"]).nullable().optional(),
    })).max(40).default([]),
    recommendation: z.object({
      alternativeKey: z.enum(["A", "B", "C"]).nullable().optional(),
      rationale: z.string().max(1500).default(""),
      sourceRefs: z.array(z.number().int()).max(20).default([]),
      openConstraints: z.array(z.string()).max(12).default([]),
    }).nullable().optional(),
    sections: z.array(z.object({
      key: z.string().min(1).max(60),
      claims: z.array(z.object({
        text: z.string().min(1).max(1500),
        sourceRefs: z.array(z.number().int()).max(20).default([]),
      })).max(20).default([]),
    })).max(12).nullable().optional(),
    missingInfo: z.array(z.string()).max(15).default([]),
  }),
  ...llmMeta,
});
export type NexusSynthesizeResponse = z.infer<typeof nexusSynthesizeResponse>;
