"""Pydantic contracts for /v1/llm/*. Mirrored as zod in apps/api/src/modules/ai/ai.contracts.ts (shared fixtures in tests/fixtures)."""
from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

Language = Literal["en", "si", "ta"]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Lenient(BaseModel):
    """Model output may carry extra keys; we keep only the declared ones."""

    model_config = ConfigDict(extra="ignore")


class Source(Strict):
    n: int = Field(ge=1, le=5000)
    title: str = Field(max_length=200)
    category: str | None = Field(default=None, max_length=60)
    text: str = Field(min_length=1, max_length=20_000)


class QuoteRef(Lenient):
    n: int = Field(ge=1)
    quote: str = Field(max_length=600)


class Usage(Strict):
    inputTokens: int = Field(ge=0)
    outputTokens: int = Field(ge=0)


class LlmMeta(Strict):
    usage: Usage
    model: str
    promptVersion: str
    structuredMode: Literal["json_schema", "json_object"]


# ---- answer
class AnswerRequest(Strict):
    language: Language
    question: str = Field(min_length=1, max_length=600)
    sources: list[Source] = Field(min_length=1, max_length=30)
    maxOutputTokens: int = Field(ge=100, le=4000)


class Claim(Lenient):
    text: str = Field(max_length=1500)
    citations: list[int] = Field(default_factory=list, max_length=10)


class ModelAnswer(Lenient):
    status: Literal["ANSWERED", "PARTIAL", "INSUFFICIENT_EVIDENCE"]
    answer: str = Field(default="", max_length=6000)
    claims: list[Claim] = Field(default_factory=list, max_length=30)
    citations: list[QuoteRef] = Field(default_factory=list, max_length=40)
    missing_info: list[str] = Field(default_factory=list, max_length=10)


class AnswerResponse(LlmMeta):
    output: ModelAnswer


# ---- summarise: map
class MapRequest(Strict):
    language: Language
    template: str = Field(max_length=40)
    windowIndex: int = Field(ge=0)
    windowCount: int = Field(ge=1)
    sources: list[Source] = Field(min_length=1, max_length=40)
    maxOutputTokens: int = Field(ge=100, le=4000)


class Note(Lenient):
    text: str = Field(max_length=1500)
    citations: list[QuoteRef] = Field(default_factory=list, max_length=10)


class MapOutput(Lenient):
    notes: list[Note] = Field(default_factory=list, max_length=40)


class MapResponse(LlmMeta):
    output: MapOutput


# ---- summarise: reduce
class ReduceRequest(Strict):
    language: Language
    template: str = Field(max_length=40)
    mode: Literal["notes", "final"]
    sectionKeys: list[str] = Field(default_factory=list, max_length=20)
    notes: list[Note] = Field(min_length=1, max_length=400)
    maxOutputTokens: int = Field(ge=100, le=4000)
    strong: bool = False


class SectionItem(Lenient):
    text: str = Field(max_length=1500)
    date: str | None = Field(default=None, max_length=80)
    citations: list[QuoteRef] = Field(default_factory=list, max_length=10)


class Section(Lenient):
    key: str = Field(max_length=40)
    items: list[SectionItem] = Field(default_factory=list, max_length=40)


class ReduceOutput(Lenient):
    notes: list[Note] | None = Field(default=None, max_length=80)
    sections: list[Section] | None = Field(default=None, max_length=20)


class ReduceResponse(LlmMeta):
    output: ReduceOutput


# ---- extract
class FieldSpec(Strict):
    key: str = Field(max_length=60)
    type: str = Field(max_length=20)
    repeats: bool = False


class ExtractRequest(Strict):
    language: Language
    template: str = Field(max_length=40)
    fields: list[FieldSpec] = Field(min_length=1, max_length=20)
    sources: list[Source] = Field(min_length=1, max_length=40)
    maxOutputTokens: int = Field(ge=100, le=4000)
    strong: bool = False


class FieldValue(Lenient):
    rawText: str = Field(max_length=1500)
    citations: list[QuoteRef] = Field(default_factory=list, max_length=6)


class FieldResult(Lenient):
    key: str = Field(max_length=60)
    status: Literal["FOUND", "NOT_FOUND", "AMBIGUOUS"]
    values: list[FieldValue] = Field(default_factory=list, max_length=30)


class ExtractOutput(Lenient):
    fields: list[FieldResult] = Field(default_factory=list, max_length=20)


class ExtractResponse(LlmMeta):
    output: ExtractOutput


# ---- risk narrative
class RiskNarrativeCategory(Lenient):
    category: str
    text: str


class RiskNarrativeOutput(Lenient):
    summary: str
    categories: list[RiskNarrativeCategory] = Field(default_factory=list)
    questionsToAsk: list[str] = Field(default_factory=list)


class RiskNarrativeRequest(Strict):
    language: Language = "en"
    projectCode: str = Field(min_length=1, max_length=50)
    overallLevel: str = Field(min_length=1, max_length=30)
    overallIndex: int | None = Field(default=None, ge=0, le=100)
    categories: list[dict] = Field(default_factory=list)
    indicators: list[dict] = Field(default_factory=list)
    maxOutputTokens: int = Field(default=1500, ge=100, le=4000)


class RiskNarrativeResponse(LlmMeta):
    output: RiskNarrativeOutput


# ---- vision
class VisibleWorkIndicator(Lenient):
    label: str = Field(max_length=80)
    certainty: Literal["CLEAR", "POSSIBLE"]


class VisionImageAnalysis(Lenient):
    n: int = Field(ge=1, le=6)
    activityDescription: str = Field(max_length=400)
    visibleWorkIndicators: list[VisibleWorkIndicator] = Field(default_factory=list)
    qualityIssues: list[
        Literal[
            "BLURRY",
            "DARK",
            "OVEREXPOSED",
            "PARTIAL_VIEW",
            "NO_SCALE_REFERENCE",
            "OBSTRUCTED",
            "LOW_RESOLUTION",
            "OTHER",
        ]
    ] = Field(default_factory=list)
    notes: str | None = Field(default=None, max_length=300)


class PotentialDiscrepancy(Lenient):
    statement: str = Field(max_length=300)
    imageNs: list[int] = Field(default_factory=list)
    severity: Literal["LOW", "MODERATE", "HIGH"]


class VisionOverall(Lenient):
    consistencyWithReportedStage: Literal[
        "CONSISTENT", "PARTIALLY_CONSISTENT", "INCONSISTENT", "INDETERMINATE"
    ]
    rationale: str = Field(max_length=600)


class VisionAnalysisOutput(Lenient):
    images: list[VisionImageAnalysis] = Field(default_factory=list)
    overall: VisionOverall
    potentialDiscrepancies: list[PotentialDiscrepancy] = Field(default_factory=list)
    cannotBeDetermined: list[str] = Field(default_factory=list)
    questionsForInspector: list[str] = Field(default_factory=list)


class VisionContextMilestone(Lenient):
    title: str = Field(max_length=200)
    plannedStart: str | None = None
    plannedEnd: str | None = None
    reportedProgress: int | float | None = None


class VisionContext(Strict):
    projectType: str = Field(max_length=80)
    inspectionType: str = Field(max_length=80)
    milestones: list[VisionContextMilestone] = Field(default_factory=list)
    claimedProgress: int | float | None = None
    previousVerifiedProgress: dict[str, Any] | None = None
    inspectionDate: str = Field(max_length=40)


class VisionImageInput(Strict):
    n: int = Field(ge=1, le=6)
    dataUrl: str = Field(min_length=10)


class VisionAnalyzeRequest(Strict):
    images: list[VisionImageInput] = Field(min_length=1, max_length=6)
    context: VisionContext
    maxOutputTokens: int = Field(default=2000, ge=100, le=4000)


class VisionAnalyzeResponse(LlmMeta):
    output: VisionAnalysisOutput


# ---- copilot step
class ToolCall(Lenient):
    id: str = Field(max_length=80)
    tool: str = Field(max_length=80)
    args: dict[str, Any] = Field(default_factory=dict)


class CopilotClaim(Lenient):
    text: str = Field(max_length=1500)
    sourceRefs: list[int] = Field(default_factory=list)


class CopilotStepOutput(Lenient):
    type: Literal["tool_calls", "final"]
    calls: list[ToolCall] = Field(default_factory=list)
    answer: str | None = Field(default=None, max_length=6000)
    claims: list[CopilotClaim] = Field(default_factory=list)
    missingInfo: list[str] = Field(default_factory=list)

    @model_validator(mode="before")
    @classmethod
    def _normalize_aliases(cls, data: Any) -> Any:
        if not isinstance(data, dict):
            return data
        out = dict(data)
        if not out.get("calls") and isinstance(out.get("tool_calls"), list):
            out["calls"] = out["tool_calls"]
        if not out.get("missingInfo") and isinstance(out.get("missing_info"), list):
            out["missingInfo"] = out["missing_info"]
        if isinstance(out.get("calls"), list):
            norm_calls = []
            for idx, c in enumerate(out["calls"], start=1):
                if isinstance(c, dict):
                    item = dict(c)
                    if not item.get("id"):
                        item["id"] = f"c{idx}"
                    if not item.get("tool") and isinstance(item.get("name"), str):
                        item["tool"] = item["name"]
                    if item.get("args") is None:
                        item["args"] = item.get("arguments") if isinstance(item.get("arguments"), dict) else {}
                    norm_calls.append(item)
            out["calls"] = norm_calls
        return out


class CopilotConversationTurn(Strict):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=2000)


class CopilotToolSpec(Strict):
    name: str = Field(max_length=80)
    description: str = Field(max_length=500)
    argsSchema: dict[str, Any] = Field(default_factory=dict)


class CopilotToolResult(Strict):
    callId: str = Field(max_length=80)
    tool: str = Field(max_length=80)
    facts: list[dict[str, Any]] = Field(default_factory=list)
    status: Literal["OK", "DENIED", "NOT_FOUND", "UNAVAILABLE", "ERROR"]


class CopilotStepRequest(Strict):
    language: Language
    conversation: list[CopilotConversationTurn] = Field(default_factory=list, max_length=12)
    pageContext: dict[str, Any] | None = None
    toolCatalog: list[CopilotToolSpec] = Field(default_factory=list)
    toolResults: list[CopilotToolResult] = Field(default_factory=list)
    round: int = Field(ge=1, le=5)
    maxOutputTokens: int = Field(default=2500, ge=100, le=4000)
    model: str | None = Field(default=None, max_length=120)
    agentInstructions: str | None = Field(default=None, max_length=1500)
    promptVersion: str | None = Field(default=None, max_length=40)


class CopilotStepResponse(LlmMeta):
    output: CopilotStepOutput


# ---- NEXUS: rag-decompose
class RagDecomposeRequest(Strict):
    language: Language
    question: str = Field(min_length=1, max_length=2000)
    contextHints: list[str] = Field(default_factory=list, max_length=5)
    maxSubQuestions: int = Field(default=3, ge=1, le=4)
    maxOutputTokens: int = Field(default=1000, ge=100, le=4000)


class RagSubQuestion(Lenient):
    id: str = Field(min_length=1, max_length=40)
    text: str = Field(min_length=1, max_length=300)
    keywords: list[str] = Field(default_factory=list, max_length=8)
    categoryHint: str | None = Field(default=None, max_length=60)


class RagDecomposeOutput(Lenient):
    subQuestions: list[RagSubQuestion] = Field(default_factory=list, max_length=4)


class RagDecomposeResponse(LlmMeta):
    output: RagDecomposeOutput


# ---- NEXUS: rag-grade
class RagGradeSubQuestion(Strict):
    id: str = Field(min_length=1, max_length=40)
    text: str = Field(min_length=1, max_length=300)


class RagGradeChunk(Strict):
    chunkId: str = Field(min_length=1, max_length=80)
    documentId: str = Field(min_length=1, max_length=80)
    text: str = Field(min_length=1, max_length=1200)


class RagGradeRequest(Strict):
    language: Language
    subQuestions: list[RagGradeSubQuestion] = Field(min_length=1, max_length=8)
    chunks: list[RagGradeChunk] = Field(default_factory=list, max_length=24)
    maxOutputTokens: int = Field(default=1500, ge=100, le=4000)


class RagGradeItem(Lenient):
    subQuestionId: str = Field(min_length=1, max_length=40)
    covered: bool
    supportingChunkIds: list[str] = Field(default_factory=list, max_length=24)
    missing: str = Field(default="", max_length=300)
    reformulation: str | None = Field(default=None, max_length=300)


class RagGradeOutput(Lenient):
    grades: list[RagGradeItem] = Field(default_factory=list, max_length=8)


class RagGradeResponse(LlmMeta):
    output: RagGradeOutput


# ---- NEXUS: nexus-plan
class NexusPlanRequest(Strict):
    language: Language
    question: str = Field(min_length=1, max_length=2000)
    pageContext: dict[str, Any] | None = None
    availableAgents: list[str] = Field(min_length=1, max_length=12)
    maxOutputTokens: int = Field(default=1000, ge=100, le=4000)


class NexusPlannedAgent(Lenient):
    key: str = Field(min_length=1, max_length=40)
    subTask: str = Field(min_length=1, max_length=300)


class NexusPlanOutput(Lenient):
    agents: list[NexusPlannedAgent] = Field(default_factory=list, max_length=12)
    rationale: str = Field(default="", max_length=300)


class NexusPlanResponse(LlmMeta):
    output: NexusPlanOutput


# ---- NEXUS: nexus-synthesize
class NexusFactInput(Strict):
    n: int = Field(ge=1, le=5000)
    agent: str = Field(min_length=1, max_length=40)
    tool: str = Field(min_length=1, max_length=80)
    text: str = Field(min_length=1, max_length=400)


class NexusSynthesizeRequest(Strict):
    language: Language
    mode: Literal["decision", "executive"]
    subjectSummary: str = Field(min_length=1, max_length=1000)
    facts: list[NexusFactInput] = Field(default_factory=list, max_length=120)
    findingsDraft: list[dict[str, Any]] | None = Field(default=None, max_length=40)
    alternatives: list[dict[str, Any]] | None = Field(default=None, max_length=6)
    sectionKeys: list[str] | None = Field(default=None, max_length=12)
    strong: bool = True
    maxOutputTokens: int = Field(default=2500, ge=100, le=4000)


class NexusSynthFinding(Lenient):
    agent: str = Field(min_length=1, max_length=40)
    text: str = Field(min_length=1, max_length=1500)
    sourceRefs: list[int] = Field(default_factory=list, max_length=20)
    severity: Literal["info", "low", "medium", "high", "critical"] | None = None


class NexusSynthRecommendation(Lenient):
    alternativeKey: Literal["A", "B", "C"] | None = None
    rationale: str = Field(default="", max_length=1500)
    sourceRefs: list[int] = Field(default_factory=list, max_length=20)
    openConstraints: list[str] = Field(default_factory=list, max_length=12)


class NexusSynthClaim(Lenient):
    text: str = Field(min_length=1, max_length=1500)
    sourceRefs: list[int] = Field(default_factory=list, max_length=20)


class NexusSynthSection(Lenient):
    key: str = Field(min_length=1, max_length=60)
    claims: list[NexusSynthClaim] = Field(default_factory=list, max_length=20)


class NexusSynthesizeOutput(Lenient):
    summary: str = Field(default="", max_length=3000)
    findings: list[NexusSynthFinding] = Field(default_factory=list, max_length=40)
    recommendation: NexusSynthRecommendation | None = None
    sections: list[NexusSynthSection] | None = Field(default=None, max_length=12)
    missingInfo: list[str] = Field(default_factory=list, max_length=15)


class NexusSynthesizeResponse(LlmMeta):
    output: NexusSynthesizeOutput
