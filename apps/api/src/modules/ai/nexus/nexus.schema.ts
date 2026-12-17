import { z } from "zod";
import { AI_LANGUAGES, NEXUS_QUESTION_MAX_LENGTH } from "@infraos/shared-types";

const objectIdString = z.string().regex(/^[a-f0-9]{24}$/i, "Must be a 24-hex ObjectId");

const pageContextSchema = z
  .object({
    type: z.string().trim().min(1).max(40),
    recordId: z.string().trim().min(1).max(100).optional(),
  })
  .strict();

export const startInvestigationBodySchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("conflict"),
      conflictId: objectIdString,
      language: z.enum(AI_LANGUAGES).optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal("project"),
      projectId: objectIdString,
      language: z.enum(AI_LANGUAGES).optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal("question"),
      text: z.string().trim().min(1).max(NEXUS_QUESTION_MAX_LENGTH),
      pageContext: pageContextSchema.optional(),
      language: z.enum(AI_LANGUAGES).optional(),
    })
    .strict(),
]);

export type StartInvestigationBody = z.infer<typeof startInvestigationBodySchema>;

export const listInvestigationsQuerySchema = z
  .object({
    page: z
      .string()
      .regex(/^\d{1,5}$/)
      .transform(Number)
      .pipe(z.number().int().min(1).max(10_000))
      .optional(),
    limit: z
      .string()
      .regex(/^\d{1,3}$/)
      .transform(Number)
      .pipe(z.number().int().min(1).max(50))
      .optional(),
  })
  .strict();

export type ListInvestigationsQuery = z.infer<typeof listInvestigationsQuerySchema>;

export const investigationIdParamSchema = objectIdString;

export const cancelInvestigationBodySchema = z.object({}).strict().optional();

export const recordDecisionBodySchema = z
  .object({
    action: z.enum(["accept", "reject", "defer"]),
    alternativeKey: z.enum(["A", "B", "C"]).optional(),
    reasonCode: z.string().trim().min(1).max(120).optional(),
  })
  .strict();

export type RecordDecisionBody = z.infer<typeof recordDecisionBodySchema>;

export const recordDecisionQuerySchema = z
  .object({
    target: z.enum(["coordination", "resolution", "simulator"]).optional(),
  })
  .strict();

export type RecordDecisionQuery = z.infer<typeof recordDecisionQuerySchema>;

export const executiveBriefBodySchema = z
  .object({
    language: z.enum(AI_LANGUAGES).optional(),
  })
  .strict();

export type ExecutiveBriefBody = z.infer<typeof executiveBriefBodySchema>;
