import type {
  NexusAgentKey,
  NexusAlternative,
  NexusEvidence,
  NexusFinding,
  NexusRecommendation,
} from "@infraos/shared-types";

import { extractIdsFromText } from "../copilot/id-provenance.js";
import { extractFigures, figureAppearsIn } from "../rag/grounding.js";

const FRAUD_DENYLIST =
  /\b(fraud|fraudulent|corrupt|corruption|bribe|bribery|theft|stolen|stole|criminal|embezzle|embezzlement|guilty|cheat|cheating|scam)\b/i;

export type ValidatableFact = {
  n: number;
  text: string;
  deniedOrError?: boolean;
};

export type CandidateFinding = {
  agent: NexusAgentKey;
  text: string;
  sourceRefs: number[];
  severity?: "info" | "low" | "medium" | "high" | "critical";
};

export type ValidatorInput = {
  findings: CandidateFinding[];
  recommendation: NexusRecommendation | null;
  alternatives: NexusAlternative[];
  validPlanKeys?: ReadonlySet<string>;
  facts: Map<number, ValidatableFact>;
  provenancePool: Set<string>;
};

export type ValidatorResult = {
  findings: NexusFinding[];
  recommendation: NexusRecommendation | null;
  droppedClaims: number;
  unverifiedFigures: string[];
  level: NexusEvidence["level"];
};

function sanitizeText(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/!?\[[^\]]*\]\(https?:\/\/[^)]+\)/gi, "")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function hasUnprovenancedId(text: string, pool: Set<string>): boolean {
  const ids = extractIdsFromText(text);
  for (const id of ids) {
    if (!pool.has(id) && !pool.has(id.toLowerCase())) {
      return true;
    }
  }
  return false;
}

/**
 * Deterministic NEXUS brief validator:
 * - Every finding must have >= 1 sourceRef present in the executed fact pool and not from a DENIED/ERROR tool.
 * - Every numeric/currency/date figure in claim text must appear in a referenced fact (otherwise added to unverifiedFigures and claim dropped).
 * - Every entity ID mentioned in claim text must exist in the investigation provenance pool.
 * - Recommendation alternativeKey (when non-null) must exist in the deterministic alternatives list.
 */
export function validateBriefOutput(input: ValidatorInput): ValidatorResult {
  const validFindings: NexusFinding[] = [];
  const unverifiedFigures: string[] = [];
  let droppedClaims = 0;

  const checkTextAgainstRefs = (text: string, sourceRefs: number[]): { ok: boolean; validRefs: number[] } => {
    const validRefs = sourceRefs.filter((n) => {
      const f = input.facts.get(n);
      return Boolean(f && !f.deniedOrError);
    });
    if (validRefs.length === 0) return { ok: false, validRefs: [] };

    if (FRAUD_DENYLIST.test(text)) return { ok: false, validRefs: [] };
    if (hasUnprovenancedId(text, input.provenancePool)) return { ok: false, validRefs: [] };

    const combinedFactText = validRefs.map((n) => input.facts.get(n)!.text).join(" ");
    const figures = extractFigures(text);
    let figuresOk = true;
    for (const fig of figures) {
      if (!figureAppearsIn(fig, combinedFactText)) {
        figuresOk = false;
        if (!unverifiedFigures.includes(fig.raw)) {
          unverifiedFigures.push(fig.raw);
        }
      }
    }
    if (!figuresOk) return { ok: false, validRefs: [] };
    return { ok: true, validRefs };
  };

  for (const raw of input.findings) {
    const text = sanitizeText(raw.text);
    if (!text || text.length < 5) {
      droppedClaims += 1;
      continue;
    }
    const check = checkTextAgainstRefs(text, raw.sourceRefs);
    if (!check.ok) {
      droppedClaims += 1;
      continue;
    }
    validFindings.push({
      agent: raw.agent,
      text,
      sourceRefs: check.validRefs,
      ...(raw.severity ? { severity: raw.severity } : {}),
      supported: true,
    });
  }

  let validatedRec: NexusRecommendation | null = null;
  if (input.recommendation) {
    const rationale = sanitizeText(input.recommendation.rationale);
    const check = rationale
      ? checkTextAgainstRefs(rationale, input.recommendation.sourceRefs)
      : { ok: false, validRefs: [] };

    if (!check.ok) {
      droppedClaims += 1;
    } else {
      const openConstraints = input.recommendation.openConstraints.map(sanitizeText).filter(Boolean);
      let altKey = input.recommendation.alternativeKey;
      const matched = altKey !== null ? input.alternatives.find((a) => a.key === altKey) : undefined;
      if (altKey !== null && !matched) {
        altKey = null;
        openConstraints.push("Recommended alternative is not present in verified scenarios.");
      } else if (
        matched?.planKey &&
        input.validPlanKeys &&
        !input.validPlanKeys.has(matched.planKey)
      ) {
        altKey = null;
        openConstraints.push("Recommended alternative planKey is not present in verified advisor output.");
      } else if (
        altKey !== null &&
        input.alternatives.length > 0 &&
        input.alternatives.every((a) => !a.actionable)
      ) {
        altKey = null;
        openConstraints.push("All evaluated alternatives require counterpart agency actions and are not directly actionable.");
      } else if (matched && !matched.actionable) {
        altKey = null;
        openConstraints.push("Selected alternative requires counterpart agency action and is not directly actionable.");
      }
      validatedRec = {
        alternativeKey: altKey,
        rationale,
        sourceRefs: check.validRefs,
        openConstraints,
      };
    }
  }

  const level: NexusEvidence["level"] =
    validFindings.length === 0
      ? "NONE"
      : droppedClaims > 0 || unverifiedFigures.length > 0
        ? "PARTIAL"
        : "VERIFIED";

  return {
    findings: validFindings,
    recommendation: validatedRec,
    droppedClaims,
    unverifiedFigures,
    level,
  };
}
