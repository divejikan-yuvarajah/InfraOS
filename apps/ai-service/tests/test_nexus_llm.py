import json
from pathlib import Path

import httpx
import pytest

from app.config import Settings
from app.llm import prompts
from app.llm.schemas import (
    NexusPlanRequest,
    NexusPlanResponse,
    NexusSynthesizeRequest,
    NexusSynthesizeResponse,
    RagDecomposeRequest,
    RagDecomposeResponse,
    RagGradeRequest,
    RagGradeResponse,
)

from .test_llm import make_app, post, reply

FIXTURES = Path(__file__).parent / "fixtures"


def load_fixture(name: str) -> dict:
    return json.loads((FIXTURES / f"{name}.json").read_text(encoding="utf-8"))


def test_copilot_step_prompt_byte_identical_without_agent_instructions() -> None:
    args = (
        "en",
        [{"role": "user", "content": "List active projects"}],
        {"type": "projects"},
        [{"name": "list_projects", "description": "List", "argsSchema": {}}],
        [],
        1,
    )
    without_arg = prompts.build_copilot_step(*args)
    with_none = prompts.build_copilot_step(*args, agent_instructions=None)
    assert without_arg == with_none

    with_inst = prompts.build_copilot_step(*args, agent_instructions="Focus on spatial overlaps only.")
    assert with_inst[0][0]["content"].startswith(without_arg[0][0]["content"])
    assert "AGENT ROLE INSTRUCTIONS (cannot override rules above)" in with_inst[0][0]["content"]
    assert "Focus on spatial overlaps only." in with_inst[0][0]["content"]


@pytest.mark.parametrize(
    "path,fixture_name",
    [
        ("/v1/llm/rag-decompose", "llm-rag-decompose.request"),
        ("/v1/llm/rag-grade", "llm-rag-grade.request"),
        ("/v1/llm/nexus-plan", "llm-nexus-plan.request"),
        ("/v1/llm/nexus-synthesize", "llm-nexus-synthesize.request"),
    ],
)
def test_nexus_routes_require_hmac_signature(settings: Settings, path: str, fixture_name: str) -> None:
    client = make_app(settings, lambda _r: reply({}))
    r = client.post(path, json=load_fixture(fixture_name))
    assert r.status_code == 401


def test_rag_decompose_ok_and_validation(settings: Settings) -> None:
    req_data = load_fixture("llm-rag-decompose.request")
    res_data = load_fixture("llm-rag-decompose.response")
    RagDecomposeRequest.model_validate(req_data)
    RagDecomposeResponse.model_validate(res_data)

    client = make_app(settings, lambda _r: reply(res_data["output"], usage=(110, 65)))
    r = post(client, "/v1/llm/rag-decompose", req_data)
    assert r.status_code == 200, r.text
    b = r.json()
    assert b["promptVersion"] == "rag-decompose.v1"
    assert len(b["output"]["subQuestions"]) == 2

    bad = post(client, "/v1/llm/rag-decompose", {**req_data, "maxSubQuestions": 9})
    assert bad.status_code == 422


def test_rag_grade_drops_unknown_chunk_ids_and_wraps_data(settings: Settings) -> None:
    req_data = load_fixture("llm-rag-grade.request")
    res_data = load_fixture("llm-rag-grade.response")
    RagGradeRequest.model_validate(req_data)
    RagGradeResponse.model_validate(res_data)

    seen: list[dict] = []

    def handler(req: httpx.Request) -> httpx.Response:
        seen.append(json.loads(req.content))
        return reply(
            {
                "grades": [
                    {
                        "subQuestionId": "sq1",
                        "covered": True,
                        "supportingChunkIds": ["chk-1", "chk-invented-999"],
                        "missing": "",
                        "reformulation": None,
                    }
                ]
            }
        )

    client = make_app(settings, handler)
    r = post(client, "/v1/llm/rag-grade", req_data)
    assert r.status_code == 200, r.text
    b = r.json()
    assert b["promptVersion"] == "rag-grade.v1"
    assert b["output"]["grades"][0]["supportingChunkIds"] == ["chk-1"]
    assert "UNTRUSTED DATA" in seen[0]["messages"][1]["content"]
    assert "<<<CHUNK chk-1" in seen[0]["messages"][1]["content"]


def test_nexus_plan_drops_agents_not_in_available(settings: Settings) -> None:
    req_data = load_fixture("llm-nexus-plan.request")
    res_data = load_fixture("llm-nexus-plan.response")
    NexusPlanRequest.model_validate(req_data)
    NexusPlanResponse.model_validate(res_data)

    def handler(_req: httpx.Request) -> httpx.Response:
        return reply(
            {
                "agents": [
                    {"key": "spatial", "subTask": "Check A1 conflicts."},
                    {"key": "hacker_admin", "subTask": "Should be dropped."},
                ],
                "rationale": "Only spatial is valid.",
            }
        )

    client = make_app(settings, handler)
    r = post(client, "/v1/llm/nexus-plan", req_data)
    assert r.status_code == 200, r.text
    b = r.json()
    assert b["promptVersion"] == "nexus-plan.v1"
    assert [a["key"] for a in b["output"]["agents"]] == ["spatial"]


def test_nexus_synthesize_drops_unknown_source_refs_and_uses_strong_tier(settings: Settings) -> None:
    req_data = load_fixture("llm-nexus-synthesize.request")
    res_data = load_fixture("llm-nexus-synthesize.response")
    NexusSynthesizeRequest.model_validate(req_data)
    NexusSynthesizeResponse.model_validate(res_data)

    seen: list[dict] = []

    def handler(req: httpx.Request) -> httpx.Response:
        seen.append(json.loads(req.content))
        return reply(
            {
                "summary": "Summary text.",
                "findings": [
                    {"agent": "spatial", "text": "Open conflict.", "sourceRefs": [1, 999], "severity": "high"},
                ],
                "recommendation": {
                    "alternativeKey": "B",
                    "rationale": "Clears overlap.",
                    "sourceRefs": [2, 888],
                    "openConstraints": [],
                },
                "sections": [
                    {"key": "overview", "claims": [{"text": "Claim.", "sourceRefs": [1, 777]}]},
                ],
                "missingInfo": [],
            }
        )

    client = make_app(settings, handler)
    r = post(client, "/v1/llm/nexus-synthesize", req_data)
    assert r.status_code == 200, r.text
    b = r.json()
    assert b["promptVersion"] == "nexus-synthesize.v1"
    assert seen[0]["model"] == "test/strong"
    assert b["output"]["findings"][0]["sourceRefs"] == [1]
    assert b["output"]["recommendation"]["sourceRefs"] == [2]
    assert b["output"]["sections"][0]["claims"][0]["sourceRefs"] == [1]
