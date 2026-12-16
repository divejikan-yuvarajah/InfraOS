from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from ..errors import ApiError
from ..llm import prompts
from ..llm.openai_compatible import LlmClient
from ..llm.schemas import (AnswerRequest, AnswerResponse, CopilotStepOutput, CopilotStepRequest, CopilotStepResponse,
                           ExtractOutput, ExtractRequest, ExtractResponse, MapOutput, MapRequest, MapResponse, ModelAnswer,
                           NexusPlanOutput, NexusPlanRequest, NexusPlanResponse, NexusSynthesizeOutput, NexusSynthesizeRequest,
                           NexusSynthesizeResponse, RagDecomposeOutput, RagDecomposeRequest, RagDecomposeResponse,
                           RagGradeOutput, RagGradeRequest, RagGradeResponse, ReduceOutput, ReduceRequest, ReduceResponse,
                           RiskNarrativeOutput, RiskNarrativeRequest, RiskNarrativeResponse, Usage, VisionAnalysisOutput,
                           VisionAnalyzeRequest, VisionAnalyzeResponse)
from ..logging import log_event
from ..security import require_signed_body

router = APIRouter(prefix="/v1/llm", dependencies=[Depends(require_signed_body)])


def get_llm(request: Request) -> LlmClient:
    llm = getattr(request.app.state, "llm", None)
    if llm is None:
        llm = LlmClient(request.app.state.settings)
        request.app.state.llm = llm
    return llm


def _meta(c, version: str) -> dict:  # noqa: ANN001
    return {"usage": Usage(inputTokens=c.input_tokens, outputTokens=c.output_tokens), "model": c.model, "promptVersion": version, "structuredMode": c.mode}


@router.post("/answer", response_model=AnswerResponse)
async def answer(req: AnswerRequest, request: Request) -> AnswerResponse:
    s = request.app.state.settings
    messages, schema = prompts.build_answer(req.language, req.question, req.sources)
    c = await get_llm(request).complete(messages, schema, ModelAnswer, max_tokens=req.maxOutputTokens, timeout=s.llm_answer_timeout_s)
    log_event("llm_answer", sources=len(req.sources), tokens_in=c.input_tokens, tokens_out=c.output_tokens)
    return AnswerResponse(output=c.parsed, **_meta(c, prompts.PROMPT_VERSIONS["qa"]))


@router.post("/summarize-map", response_model=MapResponse)
async def summarize_map(req: MapRequest, request: Request) -> MapResponse:
    s = request.app.state.settings
    messages, schema = prompts.build_map(req.language, req.template, req.windowIndex, req.windowCount, req.sources)
    c = await get_llm(request).complete(messages, schema, MapOutput, max_tokens=req.maxOutputTokens, timeout=s.llm_map_timeout_s)
    log_event("llm_map", window=req.windowIndex, tokens_in=c.input_tokens, tokens_out=c.output_tokens)
    return MapResponse(output=c.parsed, **_meta(c, prompts.PROMPT_VERSIONS["summaryMap"]))


@router.post("/summarize-reduce", response_model=ReduceResponse)
async def summarize_reduce(req: ReduceRequest, request: Request) -> ReduceResponse:
    s = request.app.state.settings
    if req.mode == "final" and not req.sectionKeys:
        raise ApiError("VALIDATION_ERROR")
    messages, schema = prompts.build_reduce(req.language, req.template, req.mode, req.sectionKeys, req.notes)
    c = await get_llm(request).complete(messages, schema, ReduceOutput, max_tokens=req.maxOutputTokens, timeout=s.llm_reduce_timeout_s, strong=req.strong and req.mode == "final")
    log_event("llm_reduce", mode=req.mode, tokens_in=c.input_tokens, tokens_out=c.output_tokens)
    return ReduceResponse(output=c.parsed, **_meta(c, prompts.PROMPT_VERSIONS["summaryReduce"]))


@router.post("/extract", response_model=ExtractResponse)
async def extract(req: ExtractRequest, request: Request) -> ExtractResponse:
    s = request.app.state.settings
    messages, schema = prompts.build_extract(req.language, req.template, req.fields, req.sources)
    c = await get_llm(request).complete(messages, schema, ExtractOutput, max_tokens=req.maxOutputTokens, timeout=s.llm_extract_timeout_s, strong=req.strong)
    log_event("llm_extract", fields=len(req.fields), tokens_in=c.input_tokens, tokens_out=c.output_tokens)
    return ExtractResponse(output=c.parsed, **_meta(c, prompts.PROMPT_VERSIONS["extract"]))


@router.post("/risk-narrative", response_model=RiskNarrativeResponse)
async def risk_narrative(req: RiskNarrativeRequest, request: Request) -> RiskNarrativeResponse:
    s = request.app.state.settings
    messages, schema = prompts.build_risk_narrative(
        req.language,
        req.projectCode,
        req.overallLevel,
        req.overallIndex,
        req.categories,
        req.indicators,
    )
    c = await get_llm(request).complete(
        messages,
        schema,
        RiskNarrativeOutput,
        max_tokens=req.maxOutputTokens,
        timeout=s.llm_answer_timeout_s,
    )
    log_event("llm_risk_narrative", project=req.projectCode, level=req.overallLevel, tokens_in=c.input_tokens, tokens_out=c.output_tokens)
    return RiskNarrativeResponse(output=c.parsed, **_meta(c, prompts.PROMPT_VERSIONS["riskNarrative"]))


@router.post("/vision-analyze", response_model=VisionAnalyzeResponse)
async def vision_analyze(req: VisionAnalyzeRequest, request: Request) -> VisionAnalyzeResponse:
    s = request.app.state.settings
    messages, schema = prompts.build_vision_analyze(
        req.context.model_dump(),
        [img.model_dump() for img in req.images],
    )
    c = await get_llm(request).complete(
        messages,
        schema,
        VisionAnalysisOutput,
        max_tokens=req.maxOutputTokens,
        timeout=s.llm_answer_timeout_s,
        vision=True,
    )
    log_event("llm_vision_analyze", images=len(req.images), tokens_in=c.input_tokens, tokens_out=c.output_tokens)
    return VisionAnalyzeResponse(output=c.parsed, **_meta(c, prompts.PROMPT_VERSIONS["vision"]))


@router.post("/copilot-step", response_model=CopilotStepResponse)
async def copilot_step(req: CopilotStepRequest, request: Request) -> CopilotStepResponse:
    s = request.app.state.settings
    messages, schema = prompts.build_copilot_step(
        req.language,
        [turn.model_dump() for turn in req.conversation],
        req.pageContext,
        [spec.model_dump() for spec in req.toolCatalog],
        [res.model_dump() for res in req.toolResults],
        req.round,
        agent_instructions=req.agentInstructions,
    )
    c = await get_llm(request).complete(
        messages,
        schema,
        CopilotStepOutput,
        max_tokens=req.maxOutputTokens,
        timeout=s.llm_answer_timeout_s,
        strong=req.round >= 4,
        model_override=req.model,
    )
    log_event("llm_copilot_step", round=req.round, tokens_in=c.input_tokens, tokens_out=c.output_tokens)
    return CopilotStepResponse(output=c.parsed, **_meta(c, req.promptVersion or prompts.PROMPT_VERSIONS["copilot"]))


@router.post("/rag-decompose", response_model=RagDecomposeResponse)
async def rag_decompose(req: RagDecomposeRequest, request: Request) -> RagDecomposeResponse:
    s = request.app.state.settings
    messages, schema = prompts.build_rag_decompose(req.language, req.question, req.contextHints, req.maxSubQuestions)
    c = await get_llm(request).complete(messages, schema, RagDecomposeOutput, max_tokens=req.maxOutputTokens, timeout=s.llm_answer_timeout_s)
    out: RagDecomposeOutput = c.parsed
    out.subQuestions = out.subQuestions[: req.maxSubQuestions]
    log_event("llm_rag_decompose", hints=len(req.contextHints), sub_questions=len(out.subQuestions), tokens_in=c.input_tokens, tokens_out=c.output_tokens)
    return RagDecomposeResponse(output=out, **_meta(c, prompts.PROMPT_VERSIONS["ragDecompose"]))


@router.post("/rag-grade", response_model=RagGradeResponse)
async def rag_grade(req: RagGradeRequest, request: Request) -> RagGradeResponse:
    s = request.app.state.settings
    messages, schema = prompts.build_rag_grade(
        req.language,
        [sq.model_dump() for sq in req.subQuestions],
        [ch.model_dump() for ch in req.chunks],
    )
    c = await get_llm(request).complete(messages, schema, RagGradeOutput, max_tokens=req.maxOutputTokens, timeout=s.llm_answer_timeout_s)
    allowed_chunk_ids = {ch.chunkId for ch in req.chunks}
    out: RagGradeOutput = c.parsed
    for g in out.grades:
        g.supportingChunkIds = [cid for cid in g.supportingChunkIds if cid in allowed_chunk_ids]
    log_event("llm_rag_grade", sub_questions=len(req.subQuestions), chunks=len(req.chunks), grades=len(out.grades), tokens_in=c.input_tokens, tokens_out=c.output_tokens)
    return RagGradeResponse(output=out, **_meta(c, prompts.PROMPT_VERSIONS["ragGrade"]))


@router.post("/nexus-plan", response_model=NexusPlanResponse)
async def nexus_plan(req: NexusPlanRequest, request: Request) -> NexusPlanResponse:
    s = request.app.state.settings
    messages, schema = prompts.build_nexus_plan(req.language, req.question, req.pageContext, req.availableAgents)
    c = await get_llm(request).complete(messages, schema, NexusPlanOutput, max_tokens=req.maxOutputTokens, timeout=s.llm_answer_timeout_s)
    allowed_agents = set(req.availableAgents)
    out: NexusPlanOutput = c.parsed
    out.agents = [a for a in out.agents if a.key in allowed_agents]
    log_event("llm_nexus_plan", available=len(req.availableAgents), planned=len(out.agents), tokens_in=c.input_tokens, tokens_out=c.output_tokens)
    return NexusPlanResponse(output=out, **_meta(c, prompts.PROMPT_VERSIONS["nexusPlan"]))


@router.post("/nexus-synthesize", response_model=NexusSynthesizeResponse)
async def nexus_synthesize(req: NexusSynthesizeRequest, request: Request) -> NexusSynthesizeResponse:
    s = request.app.state.settings
    messages, schema = prompts.build_nexus_synthesize(
        req.language,
        req.mode,
        req.subjectSummary,
        [f.model_dump() for f in req.facts],
        req.findingsDraft,
        req.alternatives,
        req.sectionKeys,
    )
    c = await get_llm(request).complete(
        messages,
        schema,
        NexusSynthesizeOutput,
        max_tokens=req.maxOutputTokens,
        timeout=s.llm_reduce_timeout_s,
        strong=req.strong,
    )
    allowed_refs = {f.n for f in req.facts}
    out: NexusSynthesizeOutput = c.parsed
    for finding in out.findings:
        finding.sourceRefs = [n for n in finding.sourceRefs if n in allowed_refs]
    if out.recommendation is not None:
        out.recommendation.sourceRefs = [n for n in out.recommendation.sourceRefs if n in allowed_refs]
    if out.sections is not None:
        for sec in out.sections:
            for cl in sec.claims:
                cl.sourceRefs = [n for n in cl.sourceRefs if n in allowed_refs]
    log_event("llm_nexus_synthesize", mode=req.mode, facts=len(req.facts), findings=len(out.findings), tokens_in=c.input_tokens, tokens_out=c.output_tokens)
    return NexusSynthesizeResponse(output=out, **_meta(c, prompts.PROMPT_VERSIONS["nexusSynthesize"]))
