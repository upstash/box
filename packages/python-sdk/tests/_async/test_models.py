"""Strict field assertions for key response models, so extra='allow' can't mask
a backend contract regression."""

from upstash_box import (
    BoxRunData,
    ClaudeCode,
    CursorModel,
    FinishChunk,
    FinishUsage,
    GeminiModel,
    NeonModel,
    OpenAICodex,
    OpenCodeModel,
    OpenRouterModel,
    PublicURL,
    RunCost,
    Schedule,
    Snapshot,
    StartChunk,
    TextDeltaChunk,
    ToolCallChunk,
    VercelModel,
)


def test_claude_sonnet_5_5_and_haiku_5_5_model_identifiers():
    assert ClaudeCode.SONNET_5_5.value == "anthropic/claude-sonnet-5-5"
    assert ClaudeCode.HAIKU_5_5.value == "anthropic/claude-haiku-5-5"
    assert OpenRouterModel.CLAUDE_SONNET_5_5.value == "openrouter/anthropic/claude-sonnet-5.5"
    assert OpenRouterModel.CLAUDE_HAIKU_5_5.value == "openrouter/anthropic/claude-haiku-5.5"
    assert VercelModel.CLAUDE_SONNET_5_5.value == "vercel/anthropic/claude-sonnet-5.5"
    assert VercelModel.CLAUDE_HAIKU_5_5.value == "vercel/anthropic/claude-haiku-5.5"
    assert OpenCodeModel.CLAUDE_SONNET_5_5.value == "opencode/claude-sonnet-5-5"
    assert OpenCodeModel.CLAUDE_HAIKU_5_5.value == "opencode/claude-haiku-5-5"
    assert OpenCodeModel.ZEN_CLAUDE_SONNET_5_5.value == "opencode/claude-sonnet-5-5"
    assert OpenCodeModel.ZEN_CLAUDE_HAIKU_5_5.value == "opencode/claude-haiku-5-5"
    assert CursorModel.CLAUDE_SONNET_5_5.value == "cursor/claude-sonnet-5-5"
    assert CursorModel.CLAUDE_HAIKU_5_5.value == "cursor/claude-haiku-5-5"


def test_claude_opus_5_5_model_identifier():
    assert {
        ClaudeCode.OPUS_5_5.value,
        CursorModel.CLAUDE_OPUS_5_5.value,
        OpenCodeModel.CLAUDE_OPUS_5_5.value,
        OpenCodeModel.ZEN_CLAUDE_OPUS_5_5.value,
        OpenRouterModel.CLAUDE_OPUS_5_5.value,
        VercelModel.CLAUDE_OPUS_5_5.value,
    } == {
        "anthropic/claude-opus-5-5",
        "cursor/claude-opus-5-5",
        "opencode/claude-opus-5-5",
        "openrouter/anthropic/claude-opus-5.5",
        "vercel/anthropic/claude-opus-5.5",
    }


def test_claude_opus_5_6_and_sonnet_5_6_model_identifiers():
    assert ClaudeCode.OPUS_5_6.value == "anthropic/claude-opus-5-6"
    assert ClaudeCode.SONNET_5_6.value == "anthropic/claude-sonnet-5-6"
    assert OpenRouterModel.CLAUDE_OPUS_5_6.value == "openrouter/anthropic/claude-opus-5.6"
    assert OpenRouterModel.CLAUDE_SONNET_5_6.value == "openrouter/anthropic/claude-sonnet-5.6"
    assert VercelModel.CLAUDE_OPUS_5_6.value == "vercel/anthropic/claude-opus-5.6"
    assert VercelModel.CLAUDE_SONNET_5_6.value == "vercel/anthropic/claude-sonnet-5.6"
    assert NeonModel.CLAUDE_OPUS_5_6.value == "neon/claude-opus-5-6"
    assert NeonModel.CLAUDE_SONNET_5_6.value == "neon/claude-sonnet-5-6"
    assert OpenCodeModel.CLAUDE_OPUS_5_6.value == "anthropic/claude-opus-5-6"
    assert OpenCodeModel.CLAUDE_SONNET_5_6.value == "anthropic/claude-sonnet-5-6"
    assert OpenCodeModel.ZEN_CLAUDE_OPUS_5_6.value == "opencode/claude-opus-5-6"
    assert OpenCodeModel.ZEN_CLAUDE_SONNET_5_6.value == "opencode/claude-sonnet-5-6"
    assert CursorModel.CLAUDE_OPUS_5_6.value == "cursor/claude-opus-5-6"
    assert CursorModel.CLAUDE_SONNET_5_6.value == "cursor/claude-sonnet-5-6"


def test_claude_fable_5_2_model_identifiers():
    assert ClaudeCode.FABLE_5_2.value == "anthropic/claude-fable-5-2"
    assert OpenRouterModel.CLAUDE_FABLE_5_2.value == "openrouter/anthropic/claude-fable-5.2"
    assert VercelModel.CLAUDE_FABLE_5_2.value == "vercel/anthropic/claude-fable-5.2"
    assert OpenCodeModel.CLAUDE_FABLE_5_2.value == "opencode/claude-fable-5-2"
    assert OpenCodeModel.ZEN_CLAUDE_FABLE_5_2.value == "opencode/claude-fable-5-2"


def test_gpt_6_sol_and_luna_model_identifiers():
    assert OpenAICodex.GPT_6_SOL.value == "openai/gpt-6-sol"
    assert OpenAICodex.GPT_6_LUNA.value == "openai/gpt-6-luna"
    assert OpenRouterModel.GPT_6_SOL.value == "openrouter/openai/gpt-6-sol"
    assert OpenRouterModel.GPT_6_LUNA.value == "openrouter/openai/gpt-6-luna"
    assert OpenCodeModel.GPT_6_SOL.value == "opencode/gpt-6-sol"
    assert OpenCodeModel.GPT_6_LUNA.value == "opencode/gpt-6-luna"


def test_gpt_6_3_6_2_and_6_1_terra_model_identifiers():
    assert OpenAICodex.GPT_6_3_ASTRA.value == "openai/gpt-6.3-astra"
    assert OpenAICodex.GPT_6_2_ASTRA.value == "openai/gpt-6.2-astra"
    assert OpenAICodex.GPT_6_2_SOL.value == "openai/gpt-6.2-sol"
    assert OpenAICodex.GPT_6_1_TERRA.value == "openai/gpt-6.1-terra"
    assert OpenRouterModel.GPT_6_3_ASTRA.value == "openrouter/openai/gpt-6.3-astra"
    assert VercelModel.GPT_6_1_TERRA.value == "vercel/openai/gpt-6.1-terra"
    assert OpenCodeModel.GPT_6_3_ASTRA.value == "opencode/gpt-6.3-astra"
    assert not hasattr(OpenCodeModel, "GPT_6_1_TERRA")


def test_gemini_4_and_kimi_k3_1_gateway_model_identifiers():
    assert OpenRouterModel.GEMINI_4_NEON.value == "openrouter/google/gemini-4-neon"
    assert VercelModel.GEMINI_4_CARBON.value == "vercel/google/gemini-4-carbon"
    assert OpenCodeModel.ZEN_GEMINI_4_HYDROGEN.value == "opencode/gemini-4-hydrogen"
    assert OpenCodeModel.ZEN_KIMI_K3_1_PRO.value == "opencode/kimi-k3.1-pro"


def test_gpt_6_1_sol_model_identifiers():
    assert OpenAICodex.GPT_6_1_SOL.value == "openai/gpt-6.1-sol"
    assert OpenRouterModel.GPT_6_1_SOL.value == "openrouter/openai/gpt-6.1-sol"
    assert VercelModel.GPT_6_1_SOL.value == "vercel/openai/gpt-6.1-sol"
    assert OpenCodeModel.GPT_6_1_SOL.value == "opencode/gpt-6.1-sol"


def test_vercel_gateway_model_identifiers():
    # xAI models moved from the xai/ to the spacexai/ namespace on the gateway.
    assert VercelModel.GROK_4_7.value == "vercel/spacexai/grok-4.7"
    assert VercelModel.GROK_4_3.value == "vercel/spacexai/grok-4.3"
    assert VercelModel.GROK_4_20_REASONING.value == "vercel/spacexai/grok-4.20-reasoning"
    assert VercelModel.GPT_6_SOL.value == "vercel/openai/gpt-6-sol"
    assert VercelModel.GPT_6_LUNA.value == "vercel/openai/gpt-6-luna"
    assert VercelModel.GEMINI_3_8_FLASH.value == "vercel/google/gemini-3.8-flash"
    assert not any(m.value.startswith("vercel/xai/") for m in VercelModel)


def test_claude_opus_5_model_identifier():
    assert {
        ClaudeCode.OPUS_5.value,
        CursorModel.CLAUDE_OPUS_5.value,
        OpenCodeModel.CLAUDE_OPUS_5.value,
        OpenCodeModel.ZEN_CLAUDE_OPUS_5.value,
        OpenRouterModel.CLAUDE_OPUS_5.value,
        VercelModel.CLAUDE_OPUS_5.value,
    } == {
        "anthropic/claude-opus-5",
        "cursor/claude-opus-5",
        "opencode/claude-opus-5",
        "openrouter/anthropic/claude-opus-5",
        "vercel/anthropic/claude-opus-5",
    }


def test_neon_model_identifiers_use_short_ids():
    assert NeonModel.GPT_5_5.value == "neon/gpt-5-5"
    assert NeonModel.GEMINI_3_6_FLASH.value == "neon/gemini-3-6-flash"
    assert NeonModel.CLAUDE_HAIKU_4_5.value == "neon/claude-haiku-4-5"
    for member in NeonModel:
        assert member.value.startswith("neon/")
        assert "/" not in member.value[len("neon/") :]


def test_box_run_data_fields():
    run = BoxRunData.model_validate(
        {
            "id": "r1",
            "box_id": "b",
            "customer_id": "c",
            "type": "agent",
            "status": "completed",
            "input_tokens": 10,
            "output_tokens": 5,
            "cost_usd": 0.01,
            "duration_ms": 1234,
            "created_at": 100,
        }
    )
    assert run.id == "r1"
    assert run.type == "agent"
    assert run.input_tokens == 10
    assert run.cost_usd == 0.01


def test_schedule_fields():
    sched = Schedule.model_validate(
        {
            "id": "s1",
            "box_id": "b",
            "type": "prompt",
            "cron": "* * * * *",
            "status": "active",
            "total_runs": 2,
            "total_failures": 0,
            "created_at": 1,
            "updated_at": 2,
        }
    )
    assert sched.type == "prompt"
    assert sched.total_runs == 2


def test_snapshot_fields():
    snap = Snapshot.model_validate(
        {
            "id": "s1",
            "name": "n",
            "box_id": "b",
            "size_bytes": 5,
            "status": "ready",
            "created_at": 9,
        }
    )
    assert snap.status == "ready"
    assert snap.size_bytes == 5


def test_public_url_fields():
    url = PublicURL.model_validate({"url": "https://x", "port": 3000})
    assert url.port == 3000
    assert url.token is None


def test_chunk_dataclasses():
    assert StartChunk(run_id="r").type == "start"
    assert TextDeltaChunk(text="hi").type == "text-delta"
    tc = ToolCallChunk(tool_name="Read", input={"path": "/x"}, tool_call_id="t1")
    assert tc.type == "tool-call"
    assert tc.tool_name == "Read"
    finish = FinishChunk(output="done", usage=FinishUsage(input_tokens=1, output_tokens=2))
    assert finish.usage.output_tokens == 2


def test_run_cost_defaults():
    cost = RunCost()
    assert cost.input_tokens == 0
    assert cost.total_usd == 0


def test_gemini_model_identifiers():
    assert GeminiModel.GEMINI_4_CARBON.value == "google/gemini-4-carbon"
    assert GeminiModel.GEMINI_4_NEON.value == "google/gemini-4-neon"
    assert GeminiModel.GEMINI_4_HYDROGEN.value == "google/gemini-4-hydrogen"
    assert GeminiModel.GEMINI_3_8_FLASH.value == "google/gemini-3.8-flash"
    assert GeminiModel.GEMINI_3_7_FLASH.value == "google/gemini-3.7-flash"
    assert GeminiModel.GEMINI_3_1_PRO.value == "google/gemini-3.1-pro"
    assert all(m.value.startswith("google/gemini-") for m in GeminiModel)
