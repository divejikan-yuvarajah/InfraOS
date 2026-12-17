import { Router, type Request } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

import { env } from "../../../config/env.js";
import { failure, success } from "../../../shared/http/envelope.js";
import { noStore } from "../../contractors/contractor.http.js";
import { requireAuthenticated } from "../../identity/auth/require-authenticated.js";
import { requirePermission } from "../../identity/authorization/require-permission.js";
import { Role } from "../../identity/models/role.model.js";
import type { AuthenticatedActor } from "../copilot/copilot.types.js";
import { generateExecutiveBrief } from "./executive-brief.js";
import {
  cancelInvestigation,
  createInvestigation,
  getInvestigation,
  listInvestigations,
  NexusError,
  recordDecision,
} from "./investigation.service.js";
import {
  cancelInvestigationBodySchema,
  executiveBriefBodySchema,
  investigationIdParamSchema,
  listInvestigationsQuerySchema,
  recordDecisionBodySchema,
  recordDecisionQuerySchema,
  startInvestigationBodySchema,
} from "./nexus.schema.js";

export const nexusRouter = Router();

const auth = [requireAuthenticated, requirePermission("nexus.investigate")];

const startLimiter = rateLimit({
  windowMs: 10 * 60_000,
  limit: env.NODE_ENV === "test" ? 5000 : 12,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => (req as { actor?: { userId: string } }).actor?.userId ?? ipKeyGenerator(req.ip ?? ""),
  handler: (req, res) => {
    noStore(res);
    res.status(429).json(failure("AI_RATE_LIMITED", "Too many NEXUS investigation requests", req.requestId));
  },
});

const readLimiter = rateLimit({
  windowMs: 60_000,
  limit: env.NODE_ENV === "test" ? 5000 : 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => (req as { actor?: { userId: string } }).actor?.userId ?? ipKeyGenerator(req.ip ?? ""),
  handler: (req, res) => {
    noStore(res);
    res.status(429).json(failure("RATE_LIMITED", "Too many requests", req.requestId));
  },
});

const writeLimiter = rateLimit({
  windowMs: 60_000,
  limit: env.NODE_ENV === "test" ? 5000 : 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => (req as { actor?: { userId: string } }).actor?.userId ?? ipKeyGenerator(req.ip ?? ""),
  handler: (req, res) => {
    noStore(res);
    res.status(429).json(failure("RATE_LIMITED", "Too many requests", req.requestId));
  },
});

async function resolveActor(req: Request): Promise<AuthenticatedActor> {
  const rawActor = req.actor!;
  let permissions: string[] = [];
  if (rawActor.roleId) {
    const role = await Role.findById(rawActor.roleId).select("permissions").lean();
    if (role && Array.isArray(role.permissions)) {
      permissions = role.permissions;
    }
  }
  return {
    userId: rawActor.userId,
    agencyId: rawActor.agencyId,
    roleId: rawActor.roleId,
    roleKey: rawActor.roleKey,
    credentialEpoch: rawActor.credentialEpoch,
    permissions,
  };
}

// POST /api/v1/nexus/investigations
nexusRouter.post("/investigations", ...auth, startLimiter, async (req, res) => {
  noStore(res);
  const parsed = startInvestigationBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json(failure("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid investigation subject", req.requestId));
    return;
  }

  try {
    const actor = await resolveActor(req);
    const { language, ...subject } = parsed.data;
    const result = await createInvestigation(actor, { subject, language }, req.requestId);
    res.status(202).json(success(result, req.requestId));
  } catch (err: unknown) {
    if (err instanceof NexusError) {
      const msg = err.details?.message ? String(err.details.message) : err.code;
      res.status(err.statusCode).json(failure(err.code, msg, req.requestId, err.details));
      return;
    }
    res.status(500).json(failure("INTERNAL_ERROR", "Failed to start NEXUS investigation", req.requestId));
  }
});

// GET /api/v1/nexus/investigations
nexusRouter.get("/investigations", ...auth, readLimiter, async (req, res) => {
  noStore(res);
  const parsed = listInvestigationsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res
      .status(400)
      .json(failure("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid query parameters", req.requestId));
    return;
  }

  try {
    const actor = await resolveActor(req);
    const result = await listInvestigations(actor, parsed.data);
    res.status(200).json(success(result, req.requestId));
  } catch (err: unknown) {
    if (err instanceof NexusError) {
      res.status(err.statusCode).json(failure(err.code, err.message, req.requestId));
      return;
    }
    res.status(500).json(failure("INTERNAL_ERROR", "Failed to list NEXUS investigations", req.requestId));
  }
});

// GET /api/v1/nexus/investigations/:id
nexusRouter.get("/investigations/:id", ...auth, readLimiter, async (req, res) => {
  noStore(res);
  const idParsed = investigationIdParamSchema.safeParse(String(req.params.id ?? ""));
  if (!idParsed.success) {
    res.status(404).json(failure("NOT_FOUND", "Investigation not found", req.requestId));
    return;
  }

  try {
    const actor = await resolveActor(req);
    const investigation = await getInvestigation(actor, idParsed.data);
    res.status(200).json(success(investigation, req.requestId));
  } catch (err: unknown) {
    if (err instanceof NexusError) {
      res.status(err.statusCode).json(failure(err.code, err.message, req.requestId));
      return;
    }
    res.status(500).json(failure("INTERNAL_ERROR", "Failed to load NEXUS investigation", req.requestId));
  }
});

// POST /api/v1/nexus/investigations/:id/cancel
nexusRouter.post("/investigations/:id/cancel", ...auth, writeLimiter, async (req, res) => {
  noStore(res);
  const idParsed = investigationIdParamSchema.safeParse(String(req.params.id ?? ""));
  if (!idParsed.success) {
    res.status(404).json(failure("NOT_FOUND", "Investigation not found", req.requestId));
    return;
  }

  const bodyToValidate = req.body && Object.keys(req.body as object).length ? req.body : undefined;
  const bodyParsed = cancelInvestigationBodySchema.safeParse(bodyToValidate);
  if (!bodyParsed.success) {
    res.status(400).json(failure("VALIDATION_ERROR", "Cancel request accepts no body fields", req.requestId));
    return;
  }

  try {
    const actor = await resolveActor(req);
    const result = await cancelInvestigation(actor, idParsed.data, req.requestId);
    res.status(200).json(success(result, req.requestId));
  } catch (err: unknown) {
    if (err instanceof NexusError) {
      res.status(err.statusCode).json(failure(err.code, err.message, req.requestId));
      return;
    }
    res.status(500).json(failure("INTERNAL_ERROR", "Failed to cancel NEXUS investigation", req.requestId));
  }
});

// POST /api/v1/nexus/investigations/:id/decision
nexusRouter.post("/investigations/:id/decision", ...auth, writeLimiter, async (req, res) => {
  noStore(res);
  const idParsed = investigationIdParamSchema.safeParse(String(req.params.id ?? ""));
  if (!idParsed.success) {
    res.status(404).json(failure("NOT_FOUND", "Investigation not found", req.requestId));
    return;
  }

  const queryParsed = recordDecisionQuerySchema.safeParse(req.query);
  if (!queryParsed.success) {
    res
      .status(400)
      .json(failure("VALIDATION_ERROR", queryParsed.error.issues[0]?.message || "Invalid query parameters", req.requestId));
    return;
  }

  const bodyParsed = recordDecisionBodySchema.safeParse(req.body);
  if (!bodyParsed.success) {
    res
      .status(400)
      .json(failure("VALIDATION_ERROR", bodyParsed.error.issues[0]?.message || "Invalid decision payload", req.requestId));
    return;
  }

  try {
    const actor = await resolveActor(req);
    const result = await recordDecision(
      actor,
      idParsed.data,
      { ...bodyParsed.data, target: queryParsed.data.target },
      req.requestId,
    );
    res.status(200).json(success(result, req.requestId));
  } catch (err: unknown) {
    if (err instanceof NexusError) {
      const msg = err.details?.message ? String(err.details.message) : err.code;
      res.status(err.statusCode).json(failure(err.code, msg, req.requestId, err.details));
      return;
    }
    res.status(500).json(failure("INTERNAL_ERROR", "Failed to record NEXUS decision", req.requestId));
  }
});

// POST /api/v1/nexus/briefs/executive (SUPER_ADMIN / GOV_ADMIN only)
nexusRouter.post(
  "/briefs/executive",
  requireAuthenticated,
  requirePermission("nexus.brief.executive"),
  startLimiter,
  async (req, res) => {
    noStore(res);
    const bodyToValidate = req.body && Object.keys(req.body as object).length ? req.body : {};
    const parsed = executiveBriefBodySchema.safeParse(bodyToValidate);
    if (!parsed.success) {
      res
        .status(400)
        .json(
          failure(
            "VALIDATION_ERROR",
            parsed.error.issues[0]?.message || "Invalid executive brief request",
            req.requestId,
          ),
        );
      return;
    }

    try {
      const actor = await resolveActor(req);
      const brief = await generateExecutiveBrief(actor, parsed.data, req.requestId);
      res.status(200).json(success(brief, req.requestId));
    } catch (err: unknown) {
      if (err instanceof NexusError) {
        const msg = err.details?.message ? String(err.details.message) : err.code;
        res.status(err.statusCode).json(failure(err.code, msg, req.requestId, err.details));
        return;
      }
      res
        .status(500)
        .json(failure("INTERNAL_ERROR", "Failed to generate executive intelligence brief", req.requestId));
    }
  },
);
