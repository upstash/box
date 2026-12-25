"""Shared types for the Box SDK — enums, config TypedDicts, Pydantic response
models, streaming chunk dataclasses, and run/stream option TypedDicts.

This module contains no ``await`` and is shared verbatim by the async and sync
clients. Enum string values mirror ``packages/sdk/src/types.ts`` exactly.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Callable, Dict, List, Literal, Optional, Union

from pydantic import BaseModel, ConfigDict
from typing_extensions import NotRequired, TypedDict

# ==================== Runtime / size ====================

# Defaults use Debian (glibc, wider binary compatibility). Append ``-alpine`` for
# the smaller musl-based image of the same runtime.
Runtime = Literal[
    "node",
    "python",
    "golang",
    "ruby",
    "rust",
    "node-alpine",
    "python-alpine",
    "golang-alpine",
    "ruby-alpine",
    "rust-alpine",
]
BoxSize = Literal["small", "medium", "large"]


# ==================== Enums ====================


class Agent(str, Enum):
    """Agent harnesses available for boxes."""

    CLAUDE_CODE = "claude-code"
    CODEX = "codex"
    OPEN_CODE = "opencode"
    CURSOR = "cursor"
    # Google's Antigravity CLI (``agy``), running Gemini models with a Gemini API key.
    ANTIGRAVITY = "antigravity"
    # Deprecated alias of ANTIGRAVITY: the harness shipped as "gemini" in 0.4.2.
    GEMINI = "gemini"
    CUSTOM = "custom"


class ClaudeCode(str, Enum):
    """Claude Code model identifiers."""

    FABLE_5_2 = "anthropic/claude-fable-5-2"
    FABLE_5_1 = "anthropic/claude-fable-5-1"
    FABLE_5 = "anthropic/claude-fable-5"
    # Deprecated: Anthropic retires Claude Opus 4.5 on 2027-01-22. Use OPUS_5_5.
    OPUS_4_5 = "anthropic/claude-opus-4-5"
    OPUS_4_6 = "anthropic/claude-opus-4-6"
    OPUS_4_7 = "anthropic/claude-opus-4-7"
    OPUS_4_8 = "anthropic/claude-opus-4-8"
    OPUS_5_6 = "anthropic/claude-opus-5-6"
    OPUS_5_5 = "anthropic/claude-opus-5-5"
    OPUS_5 = "anthropic/claude-opus-5"
    SONNET_4_6 = "anthropic/claude-sonnet-4-6"
    SONNET_5_6 = "anthropic/claude-sonnet-5-6"
    SONNET_5_5 = "anthropic/claude-sonnet-5-5"
    SONNET_5 = "anthropic/claude-sonnet-5"
    HAIKU_5_5 = "anthropic/claude-haiku-5-5"
    HAIKU_4_5 = "anthropic/claude-haiku-4-5"


class OpenAICodex(str, Enum):
    """OpenAI Codex model identifiers."""

    GPT_6_3_ASTRA = "openai/gpt-6.3-astra"
    GPT_6_2_ASTRA = "openai/gpt-6.2-astra"
    GPT_6_2_SOL = "openai/gpt-6.2-sol"
    GPT_6_1_TERRA = "openai/gpt-6.1-terra"
    GPT_6_1_SOL = "openai/gpt-6.1-sol"
    GPT_6_ASTRA = "openai/gpt-6-astra"
    GPT_6_SOL = "openai/gpt-6-sol"
    GPT_6_LUNA = "openai/gpt-6-luna"
    GPT_5_6 = "openai/gpt-5.6"
    GPT_5_6_SOL = "openai/gpt-5.6-sol"
    GPT_5_6_TERRA = "openai/gpt-5.6-terra"
    GPT_5_6_LUNA = "openai/gpt-5.6-luna"
    GPT_5_5 = "openai/gpt-5.5"
    GPT_5_4 = "openai/gpt-5.4"
    GPT_5_4_MINI = "openai/gpt-5.4-mini"
    GPT_5_3_CODEX = "openai/gpt-5.3-codex"
    GPT_5_3_CODEX_SPARK = "openai/gpt-5.3-codex-spark"
    GPT_5_2_CODEX = "openai/gpt-5.2-codex"
    GPT_5_1_CODEX_MAX = "openai/gpt-5.1-codex-max"
    GPT_5_1_CODEX_MINI = "openai/gpt-5.1-codex-mini"


class OpenRouterModel(str, Enum):
    """OpenRouter model identifiers — shared across agents that support OpenRouter."""

    CLAUDE_FABLE_5_2 = "openrouter/anthropic/claude-fable-5.2"
    CLAUDE_FABLE_5_1 = "openrouter/anthropic/claude-fable-5.1"
    CLAUDE_FABLE_5 = "openrouter/anthropic/claude-fable-5"
    CLAUDE_OPUS_5_6 = "openrouter/anthropic/claude-opus-5.6"
    CLAUDE_OPUS_5_5 = "openrouter/anthropic/claude-opus-5.5"
    CLAUDE_OPUS_5 = "openrouter/anthropic/claude-opus-5"
    CLAUDE_SONNET_5_6 = "openrouter/anthropic/claude-sonnet-5.6"
    CLAUDE_SONNET_5_5 = "openrouter/anthropic/claude-sonnet-5.5"
    CLAUDE_SONNET_5 = "openrouter/anthropic/claude-sonnet-5"
    CLAUDE_OPUS_4_5 = "openrouter/anthropic/claude-opus-4-5"
    CLAUDE_HAIKU_5_5 = "openrouter/anthropic/claude-haiku-5.5"
    CLAUDE_HAIKU_4_5 = "openrouter/anthropic/claude-haiku-4-5"
    GEMINI_4_NEON = "openrouter/google/gemini-4-neon"
    GEMINI_4_CARBON = "openrouter/google/gemini-4-carbon"
    GEMINI_4_HYDROGEN = "openrouter/google/gemini-4-hydrogen"
    GPT_6_3_ASTRA = "openrouter/openai/gpt-6.3-astra"
    GPT_6_2_ASTRA = "openrouter/openai/gpt-6.2-astra"
    GPT_6_2_SOL = "openrouter/openai/gpt-6.2-sol"
    GPT_6_1_TERRA = "openrouter/openai/gpt-6.1-terra"
    GPT_6_1_SOL = "openrouter/openai/gpt-6.1-sol"
    GPT_6_ASTRA = "openrouter/openai/gpt-6-astra"
    GPT_6_SOL = "openrouter/openai/gpt-6-sol"
    GPT_6_LUNA = "openrouter/openai/gpt-6-luna"
    GPT_5_6_SOL = "openrouter/openai/gpt-5.6-sol"
    GPT_5_6_TERRA = "openrouter/openai/gpt-5.6-terra"
    GPT_5_6_LUNA = "openrouter/openai/gpt-5.6-luna"
    GPT_4_1 = "openrouter/openai/gpt-4.1"


class VercelModel(str, Enum):
    """Vercel AI Gateway model identifiers."""

    CLAUDE_FABLE_5_2 = "vercel/anthropic/claude-fable-5.2"
    CLAUDE_FABLE_5_1 = "vercel/anthropic/claude-fable-5.1"
    CLAUDE_FABLE_5 = "vercel/anthropic/claude-fable-5"
    CLAUDE_OPUS_5_6 = "vercel/anthropic/claude-opus-5.6"
    CLAUDE_OPUS_5_5 = "vercel/anthropic/claude-opus-5.5"
    CLAUDE_OPUS_5 = "vercel/anthropic/claude-opus-5"
    CLAUDE_SONNET_5_6 = "vercel/anthropic/claude-sonnet-5.6"
    CLAUDE_SONNET_5_5 = "vercel/anthropic/claude-sonnet-5.5"
    CLAUDE_SONNET_5 = "vercel/anthropic/claude-sonnet-5"
    CLAUDE_OPUS_4_7 = "vercel/anthropic/claude-opus-4.7"
    CLAUDE_SONNET_4_6 = "vercel/anthropic/claude-sonnet-4.6"
    CLAUDE_OPUS_4_6 = "vercel/anthropic/claude-opus-4.6"
    CLAUDE_HAIKU_5_5 = "vercel/anthropic/claude-haiku-5.5"
    CLAUDE_HAIKU_4_5 = "vercel/anthropic/claude-haiku-4.5"
    GPT_6_3_ASTRA = "vercel/openai/gpt-6.3-astra"
    GPT_6_2_ASTRA = "vercel/openai/gpt-6.2-astra"
    GPT_6_2_SOL = "vercel/openai/gpt-6.2-sol"
    GPT_6_1_TERRA = "vercel/openai/gpt-6.1-terra"
    GPT_6_1_SOL = "vercel/openai/gpt-6.1-sol"
    GPT_6_ASTRA = "vercel/openai/gpt-6-astra"
    GPT_6_SOL = "vercel/openai/gpt-6-sol"
    GPT_6_LUNA = "vercel/openai/gpt-6-luna"
    GPT_5_6_SOL = "vercel/openai/gpt-5.6-sol"
    GPT_5_6_TERRA = "vercel/openai/gpt-5.6-terra"
    GPT_5_6_LUNA = "vercel/openai/gpt-5.6-luna"
    GPT_5_5 = "vercel/openai/gpt-5.5"
    GPT_5_5_PRO = "vercel/openai/gpt-5.5-pro"
    GPT_5_4 = "vercel/openai/gpt-5.4"
    GPT_5_4_MINI = "vercel/openai/gpt-5.4-mini"
    GEMINI_4_NEON = "vercel/google/gemini-4-neon"
    GEMINI_4_CARBON = "vercel/google/gemini-4-carbon"
    GEMINI_4_HYDROGEN = "vercel/google/gemini-4-hydrogen"
    GEMINI_3_8_FLASH = "vercel/google/gemini-3.8-flash"
    GEMINI_3_5_FLASH = "vercel/google/gemini-3.5-flash"
    GEMINI_3_1_FLASH_LITE = "vercel/google/gemini-3.1-flash-lite"
    GEMINI_3_1_PRO_PREVIEW = "vercel/google/gemini-3.1-pro-preview"
    # xAI models moved from the xai/ to the spacexai/ namespace on the gateway.
    GROK_4_7 = "vercel/spacexai/grok-4.7"
    GROK_4_3 = "vercel/spacexai/grok-4.3"
    GROK_4_20_REASONING = "vercel/spacexai/grok-4.20-reasoning"


class NeonModel(str, Enum):
    """Neon AI Gateway model identifiers (``neon/<neon-short-id>``).

    These run on the Codex harness (Responses API), the OpenCode harness
    (chat completions) or, for the ``CLAUDE_*`` models, the Claude Code harness
    (Neon's Anthropic Messages API).
    ``GPT_5_5_PRO`` and ``GPT_5_3_CODEX`` are Responses-only (Codex), and
    GPT-5.4 and newer (``GPT_6_ASTRA``, ``GPT_5_6_*``, ``GPT_5_5``,
    ``GPT_5_4*``) run on Codex only, because Neon refuses tool calls with
    reasoning for them on chat completions; ``GPT_5_MINI``, ``GPT_5_NANO``
    and ``GROK_4_6`` run on both; the ``CLAUDE_*`` models run on Claude Code
    and OpenCode, never Codex, except ``CLAUDE_SONNET_5_6``, which runs on
    Claude Code only because OpenCode cannot read the way Neon streams it;
    ``GPT_OSS_*`` and every other non-OpenAI,
    non-Claude model except Grok are served through chat completions only
    (OpenCode).
    Neon credentials are a token plus a per-branch base URL and must be stored
    via the console or agent-credentials API; use ``BoxApiKey.STORED_KEY``.
    """

    GPT_6_ASTRA = "neon/gpt-6-astra"
    GPT_5_6_SOL = "neon/gpt-5-6-sol"
    GPT_5_6_TERRA = "neon/gpt-5-6-terra"
    GPT_5_6_LUNA = "neon/gpt-5-6-luna"
    GPT_5_5 = "neon/gpt-5-5"
    GPT_5_5_PRO = "neon/gpt-5-5-pro"
    GPT_5_4 = "neon/gpt-5-4"
    GPT_5_4_MINI = "neon/gpt-5-4-mini"
    GPT_5_4_NANO = "neon/gpt-5-4-nano"
    GPT_5_3_CODEX = "neon/gpt-5-3-codex"
    GPT_5_MINI = "neon/gpt-5-mini"
    GPT_5_NANO = "neon/gpt-5-nano"
    GPT_OSS_120B = "neon/gpt-oss-120b"
    GPT_OSS_20B = "neon/gpt-oss-20b"
    GEMINI_3_6_FLASH = "neon/gemini-3-6-flash"
    GEMINI_3_5_FLASH = "neon/gemini-3-5-flash"
    GEMINI_3_5_FLASH_LITE = "neon/gemini-3-5-flash-lite"
    GEMINI_3_1_PRO = "neon/gemini-3-1-pro"
    GROK_4_6 = "neon/grok-4-6"
    KIMI_K3 = "neon/kimi-k3"
    GLM_5_2 = "neon/glm-5-2"
    QWEN3_5_122B = "neon/qwen35-122b-a10b"
    LLAMA_4_MAVERICK = "neon/llama-4-maverick"
    CLAUDE_OPUS_5_6 = "neon/claude-opus-5-6"
    CLAUDE_SONNET_5_6 = "neon/claude-sonnet-5-6"
    CLAUDE_OPUS_5_5 = "neon/claude-opus-5-5"
    CLAUDE_FABLE_5_1 = "neon/claude-fable-5-1"
    CLAUDE_OPUS_5 = "neon/claude-opus-5"
    CLAUDE_SONNET_5 = "neon/claude-sonnet-5"
    CLAUDE_FABLE_5 = "neon/claude-fable-5"
    CLAUDE_OPUS_4_8 = "neon/claude-opus-4-8"
    CLAUDE_OPUS_4_7 = "neon/claude-opus-4-7"
    CLAUDE_SONNET_4_6 = "neon/claude-sonnet-4-6"
    CLAUDE_OPUS_4_6 = "neon/claude-opus-4-6"
    CLAUDE_OPUS_4_5 = "neon/claude-opus-4-5"
    CLAUDE_HAIKU_4_5 = "neon/claude-haiku-4-5"
    CLAUDE_SONNET_4_5 = "neon/claude-sonnet-4-5"
    CLAUDE_OPUS_4_1 = "neon/claude-opus-4-1"


class OpenCodeModel(str, Enum):
    """OpenCode model identifiers — supports models from multiple providers."""

    # Anthropic-backed OpenCode models
    CLAUDE_FABLE_5_2 = "opencode/claude-fable-5-2"
    CLAUDE_FABLE_5_1 = "opencode/claude-fable-5-1"
    CLAUDE_FABLE_5 = "opencode/claude-fable-5"
    CLAUDE_OPUS_5_6 = "anthropic/claude-opus-5-6"
    CLAUDE_OPUS_5_5 = "opencode/claude-opus-5-5"
    CLAUDE_OPUS_5 = "opencode/claude-opus-5"
    CLAUDE_OPUS_4_5 = "opencode/claude-opus-4-5"
    CLAUDE_OPUS_4_6 = "opencode/claude-opus-4-6"
    CLAUDE_OPUS_4_7 = "opencode/claude-opus-4-7"
    CLAUDE_OPUS_4_8 = "opencode/claude-opus-4-8"
    CLAUDE_SONNET_4 = "opencode/claude-sonnet-4"
    CLAUDE_SONNET_4_5 = "opencode/claude-sonnet-4-5"
    CLAUDE_SONNET_4_6 = "opencode/claude-sonnet-4-6"
    CLAUDE_SONNET_5_6 = "anthropic/claude-sonnet-5-6"
    CLAUDE_SONNET_5_5 = "opencode/claude-sonnet-5-5"
    CLAUDE_SONNET_5 = "opencode/claude-sonnet-5"
    CLAUDE_HAIKU_5_5 = "opencode/claude-haiku-5-5"
    CLAUDE_HAIKU_4_5 = "opencode/claude-haiku-4-5"
    # OpenAI-backed OpenCode models
    GPT_6_3_ASTRA = "opencode/gpt-6.3-astra"
    GPT_6_2_ASTRA = "opencode/gpt-6.2-astra"
    GPT_6_2_SOL = "opencode/gpt-6.2-sol"
    GPT_6_1_SOL = "opencode/gpt-6.1-sol"
    GPT_6_ASTRA = "opencode/gpt-6-astra"
    GPT_6_SOL = "opencode/gpt-6-sol"
    GPT_6_LUNA = "opencode/gpt-6-luna"
    GPT_5_5 = "opencode/gpt-5.5"
    GPT_5_4 = "opencode/gpt-5.4"
    GPT_5_4_PRO = "opencode/gpt-5.4-pro"
    GPT_5_4_MINI = "opencode/gpt-5.4-mini"
    GPT_5_4_NANO = "opencode/gpt-5.4-nano"
    GPT_5_3_CODEX = "opencode/gpt-5.3-codex"
    GPT_5_3_CODEX_SPARK = "opencode/gpt-5.3-codex-spark"
    GPT_5_2_CODEX = "opencode/gpt-5.2-codex"
    GPT_5_1_CODEX_MAX = "opencode/gpt-5.1-codex-max"
    GPT_5_1_CODEX_MINI = "opencode/gpt-5.1-codex-mini"
    GPT_4_1 = "opencode/gpt-4.1"
    O3 = "opencode/o3"
    O4_MINI = "opencode/o4-mini"
    # Free models
    ZEN_GPT_5_NANO = "opencode/gpt-5-nano"
    ZEN_BIG_PICKLE = "opencode/big-pickle"
    # Paid models
    ZEN_MINIMAX_M2_7 = "opencode/minimax-m2.7"
    ZEN_KIMI_K3_1_PRO = "opencode/kimi-k3.1-pro"
    ZEN_CLAUDE_FABLE_5_2 = "opencode/claude-fable-5-2"
    ZEN_CLAUDE_FABLE_5_1 = "opencode/claude-fable-5-1"
    ZEN_CLAUDE_FABLE_5 = "opencode/claude-fable-5"
    ZEN_CLAUDE_OPUS_5_6 = "opencode/claude-opus-5-6"
    ZEN_CLAUDE_OPUS_5_5 = "opencode/claude-opus-5-5"
    ZEN_CLAUDE_OPUS_5 = "opencode/claude-opus-5"
    ZEN_CLAUDE_SONNET_4_6 = "opencode/claude-sonnet-4-6"
    ZEN_CLAUDE_SONNET_4_5 = "opencode/claude-sonnet-4-5"
    ZEN_CLAUDE_SONNET_4 = "opencode/claude-sonnet-4"
    ZEN_CLAUDE_SONNET_5_6 = "opencode/claude-sonnet-5-6"
    ZEN_CLAUDE_SONNET_5_5 = "opencode/claude-sonnet-5-5"
    ZEN_CLAUDE_SONNET_5 = "opencode/claude-sonnet-5"
    ZEN_CLAUDE_HAIKU_5_5 = "opencode/claude-haiku-5-5"
    ZEN_CLAUDE_HAIKU_4_5 = "opencode/claude-haiku-4-5"
    ZEN_CLAUDE_OPUS_4_8 = "opencode/claude-opus-4-8"
    ZEN_CLAUDE_OPUS_4_7 = "opencode/claude-opus-4-7"
    ZEN_CLAUDE_OPUS_4_6 = "opencode/claude-opus-4-6"
    ZEN_CLAUDE_OPUS_4_5 = "opencode/claude-opus-4-5"
    ZEN_CLAUDE_OPUS_4_1 = "opencode/claude-opus-4-1"
    ZEN_GEMINI_4_NEON = "opencode/gemini-4-neon"
    ZEN_GEMINI_4_CARBON = "opencode/gemini-4-carbon"
    ZEN_GEMINI_4_HYDROGEN = "opencode/gemini-4-hydrogen"
    ZEN_GEMINI_3_1_PRO = "opencode/gemini-3.1-pro"
    ZEN_GEMINI_3_PRO = "opencode/gemini-3-pro"
    ZEN_GEMINI_3_FLASH = "opencode/gemini-3-flash"


class CursorModel(str, Enum):
    """Cursor model identifiers."""

    DEFAULT = "cursor/default"
    COMPOSER_2_5 = "cursor/composer-2.5"
    GPT_5_5 = "cursor/gpt-5.5"
    GPT_5_4 = "cursor/gpt-5.4"
    GPT_5_4_MINI = "cursor/gpt-5.4-mini"
    GPT_5_4_NANO = "cursor/gpt-5.4-nano"
    GPT_5_3_CODEX = "cursor/gpt-5.3-codex"
    GPT_5_3_CODEX_SPARK = "cursor/gpt-5.3-codex-spark"
    GPT_5_2 = "cursor/gpt-5.2"
    GPT_5_2_CODEX = "cursor/gpt-5.2-codex"
    GPT_5_1 = "cursor/gpt-5.1"
    GPT_5_1_CODEX_MAX = "cursor/gpt-5.1-codex-max"
    GPT_5_1_CODEX_MINI = "cursor/gpt-5.1-codex-mini"
    GPT_5_MINI = "cursor/gpt-5-mini"
    CLAUDE_FABLE_5 = "cursor/claude-fable-5"
    CLAUDE_OPUS_5_6 = "cursor/claude-opus-5-6"
    CLAUDE_OPUS_5_5 = "cursor/claude-opus-5-5"
    CLAUDE_OPUS_5 = "cursor/claude-opus-5"
    CLAUDE_OPUS_4_8 = "cursor/claude-opus-4-8"
    CLAUDE_OPUS_4_7 = "cursor/claude-opus-4-7"
    CLAUDE_OPUS_4_6 = "cursor/claude-opus-4-6"
    CLAUDE_OPUS_4_5 = "cursor/claude-opus-4-5"
    CLAUDE_SONNET_4_6 = "cursor/claude-sonnet-4-6"
    CLAUDE_SONNET_4_5 = "cursor/claude-sonnet-4-5"
    CLAUDE_SONNET_4 = "cursor/claude-sonnet-4"
    CLAUDE_SONNET_5_6 = "cursor/claude-sonnet-5-6"
    CLAUDE_SONNET_5_5 = "cursor/claude-sonnet-5-5"
    CLAUDE_SONNET_5 = "cursor/claude-sonnet-5"
    CLAUDE_HAIKU_5_5 = "cursor/claude-haiku-5-5"
    CLAUDE_HAIKU_4_5 = "cursor/claude-haiku-4-5"
    GEMINI_3_1_PRO = "cursor/gemini-3.1-pro"
    GEMINI_3_FLASH = "cursor/gemini-3-flash"
    GEMINI_2_5_FLASH = "cursor/gemini-2.5-flash"
    GROK_4_20 = "cursor/grok-4-20"
    KIMI_K2_5 = "cursor/kimi-k2.5"


class GeminiModel(str, Enum):
    """Gemini model identifiers for the Antigravity harness (Google's Antigravity CLI).

    Runs use your Google AI Studio (Gemini API) key. The harness runs only the
    models the Antigravity CLI knows, so models such as Flash-Lite are not listed.
    """

    GEMINI_4_CARBON = "google/gemini-4-carbon"
    GEMINI_4_NEON = "google/gemini-4-neon"
    GEMINI_4_HYDROGEN = "google/gemini-4-hydrogen"
    GEMINI_3_8_FLASH = "google/gemini-3.8-flash"
    GEMINI_3_7_FLASH = "google/gemini-3.7-flash"
    GEMINI_3_6_FLASH = "google/gemini-3.6-flash"
    GEMINI_3_1_PRO = "google/gemini-3.1-pro"


class BoxApiKey(str, Enum):
    """LLM API key selection.

    ``STORED_KEY`` uses the key saved on your account for the provider.
    ``UPSTASH_KEY`` is deprecated: Upstash no longer provides model keys, and the
    server treats it like an omitted key (the account's saved key is used).
    """

    UPSTASH_KEY = "UPSTASH_KEY"  # deprecated, see class docstring
    STORED_KEY = "STORED_KEY"


# ==================== Config TypedDicts (inputs) ====================


class CustomHarnessConfig(TypedDict):
    """Custom harness process contract."""

    command: str
    args: NotRequired[List[str]]
    protocol: NotRequired[Literal["box-sse-v1"]]


class GitConfigInput(TypedDict):
    token: NotRequired[str]
    user_name: NotRequired[str]
    user_email: NotRequired[str]


class AgentConfig(TypedDict):
    """Agent configuration for a box. ``harness`` is required; ``model`` is
    required for managed harnesses (optional/defaulted for custom)."""

    harness: Union[Agent, str]
    model: NotRequired[str]
    api_key: NotRequired[Union[BoxApiKey, str]]
    custom_harness: NotRequired[CustomHarnessConfig]


class McpServerConfig(TypedDict):
    """MCP server configuration — either a local package or a remote URL."""

    name: str
    package: NotRequired[str]
    args: NotRequired[List[str]]
    url: NotRequired[str]
    headers: NotRequired[Dict[str, str]]


class AllowDenyNetworkPolicy(TypedDict):
    mode: Literal["allow-all", "deny-all"]


class CustomNetworkPolicy(TypedDict):
    mode: Literal["custom"]
    allowed_domains: NotRequired[List[str]]
    allowed_cidrs: NotRequired[List[str]]
    denied_cidrs: NotRequired[List[str]]


# Discriminated on ``mode`` (mirrors the JS union): allow-all/deny-all take no
# extra fields; custom takes the optional allow/deny lists.
NetworkPolicy = Union[AllowDenyNetworkPolicy, CustomNetworkPolicy]


class WebhookConfig(TypedDict):
    url: str
    headers: NotRequired[Dict[str, str]]


class WebhookPayload(TypedDict):
    """POST body the backend sends to your webhook URL when a run completes."""

    box_id: str
    status: Literal["completed", "failed"]
    run_id: NotRequired[str]
    output: NotRequired[str]
    metadata: NotRequired[Dict[str, Any]]
    # Error message when status is "failed".
    error: NotRequired[str]


# ==================== Prompt files ====================


class Base64FileInput(TypedDict):
    data: str
    media_type: str
    filename: NotRequired[str]


# Files to attach to a prompt: either local file paths (list[str]) or base64 objects.
PromptFiles = Union[List[str], List[Base64FileInput]]


# ==================== Run / stream options ====================


class ToolUsePayload(TypedDict):
    """Payload passed to an ``on_tool_use`` callback."""

    tool_call_id: Optional[str]
    name: str
    input: Dict[str, Any]


class ToolResultPayload(TypedDict):
    """Payload passed to an ``on_tool_result`` callback."""

    tool_call_id: Optional[str]
    output: Any


ToolUseCallback = Callable[[ToolUsePayload], None]
ToolResultCallback = Callable[[ToolResultPayload], None]


# Agent-specific options forwarded to the underlying harness. Keys are snake_case
# (Pythonic public API); the SDK converts them to the backend's expected casing
# per harness (Claude Code / OpenCode -> camelCase, Codex -> snake_case). Mirrors
# the JS SDK's *AgentOptions, but snake_case instead of JS camelCase. Note: only
# top-level keys are converted — keys inside nested dicts (e.g. `thinking`) are
# forwarded verbatim.
class ClaudeCodeAgentOptions(TypedDict, total=False):
    max_turns: int
    max_budget_usd: float
    effort: Literal["low", "medium", "high", "max"]
    thinking: Dict[str, Any]
    disallowed_tools: List[str]
    agents: Dict[str, Any]
    prompt_suggestions: bool
    fallback_model: str
    system_prompt: Union[str, Dict[str, Any]]


class CodexAgentOptions(TypedDict, total=False):
    model_reasoning_effort: Literal["none", "minimal", "low", "medium", "high", "xhigh"]
    model_reasoning_summary: Literal["auto", "concise", "detailed", "none"]
    personality: Literal["friendly", "pragmatic", "none"]
    web_search: Union[bool, Literal["live"]]


class OpenCodeAgentOptions(TypedDict, total=False):
    reasoning_effort: Literal["low", "medium", "high"]
    text_verbosity: Literal["low", "medium", "high"]
    reasoning_summary: Literal["auto", "concise", "detailed", "none"]
    thinking: Dict[str, Any]


# Cursor has no fixed option schema (mirrors the JS Record<string, unknown>).
CursorAgentOptions = Dict[str, Any]


# Runs are unattended, so the Antigravity harness approves every tool call.
class AntigravityAgentOptions(TypedDict, total=False):
    effort: Literal["low", "medium", "high", "xhigh", "max"]


# Deprecated alias: use AntigravityAgentOptions.
GeminiAgentOptions = AntigravityAgentOptions


# Union of the known per-harness option shapes plus a raw-dict escape hatch (the
# options are forwarded verbatim, so arbitrary keys remain allowed). Note: unlike
# the JS `AgentOptions<TProvider>` generic, Python does not resolve options by
# harness, so completion shows the union of all shapes rather than harness-specific.
AgentOptions = Union[
    ClaudeCodeAgentOptions,
    CodexAgentOptions,
    OpenCodeAgentOptions,
    AntigravityAgentOptions,
    Dict[str, Any],
]

# response_schema accepts a pydantic BaseModel subclass or a raw JSON-schema dict.
ResponseSchema = Union[type[BaseModel], Dict[str, Any]]


class RunOptions(TypedDict):
    prompt: str
    response_schema: NotRequired[ResponseSchema]
    files: NotRequired[PromptFiles]
    options: NotRequired[AgentOptions]
    timeout: NotRequired[float]
    max_retries: NotRequired[int]
    on_tool_use: NotRequired[ToolUseCallback]
    on_tool_result: NotRequired[ToolResultCallback]
    webhook: NotRequired[WebhookConfig]


class StreamOptions(TypedDict):
    prompt: str
    files: NotRequired[PromptFiles]
    options: NotRequired[AgentOptions]
    timeout: NotRequired[float]
    on_tool_use: NotRequired[ToolUseCallback]
    on_tool_result: NotRequired[ToolResultCallback]


# ==================== Code execution ====================

CodeLanguage = Literal["js", "ts", "python"]


# ==================== Run state ====================

RunStatus = Literal["running", "completed", "failed", "cancelled", "detached"]


@dataclass
class RunCost:
    input_tokens: int = 0
    output_tokens: int = 0
    cached_input_tokens: int = 0
    compute_ms: float = 0
    total_usd: float = 0


@dataclass
class RunLog:
    timestamp: str
    level: Literal["info", "warn", "error"]
    message: str


# ==================== Streaming chunks (tagged union) ====================


@dataclass(frozen=True)
class StartChunk:
    run_id: str
    type: Literal["start"] = "start"


@dataclass(frozen=True)
class TextDeltaChunk:
    text: str
    type: Literal["text-delta"] = "text-delta"


@dataclass(frozen=True)
class ReasoningChunk:
    text: str
    type: Literal["reasoning"] = "reasoning"


@dataclass(frozen=True)
class ToolCallChunk:
    tool_name: str
    input: Dict[str, Any] = field(default_factory=dict)
    tool_call_id: Optional[str] = None
    type: Literal["tool-call"] = "tool-call"


@dataclass(frozen=True)
class ToolResultChunk:
    output: Any = None
    tool_call_id: Optional[str] = None
    type: Literal["tool-result"] = "tool-result"


@dataclass(frozen=True)
class FinishUsage:
    input_tokens: int = 0
    output_tokens: int = 0
    cached_input_tokens: int = 0


@dataclass(frozen=True)
class FinishChunk:
    output: str
    usage: FinishUsage
    session_id: str = ""
    type: Literal["finish"] = "finish"


@dataclass(frozen=True)
class StatsChunk:
    cpu_ns: int = 0
    memory_peak_bytes: int = 0
    type: Literal["stats"] = "stats"


@dataclass(frozen=True)
class UnknownChunk:
    event: str
    data: Any = None
    type: Literal["unknown"] = "unknown"


Chunk = Union[
    StartChunk,
    TextDeltaChunk,
    ReasoningChunk,
    ToolCallChunk,
    ToolResultChunk,
    FinishChunk,
    StatsChunk,
    UnknownChunk,
]


@dataclass(frozen=True)
class ExecOutputChunk:
    data: str
    type: Literal["output"] = "output"


@dataclass(frozen=True)
class ExecExitChunk:
    exit_code: int
    cpu_ns: int = 0
    type: Literal["exit"] = "exit"


ExecStreamChunk = Union[ExecOutputChunk, ExecExitChunk]


# ==================== Pydantic response models (outputs) ====================


class _Model(BaseModel):
    model_config = ConfigDict(extra="allow")


class FileEntry(_Model):
    name: str
    path: str
    size: int
    is_dir: bool
    mod_time: str


class FileStat(_Model):
    """Filesystem metadata for a single path, returned by ``files.stat``.

    ``version`` is an opaque freshness token (derived from inode, mtime, and
    size) for optimistic-concurrency guards. Compare it for equality; do not
    parse it.
    """

    type: Literal["file", "directory", "symlink", "other"]
    """Kind of entry. ``other`` is the server's catch-all, so the set is closed."""
    size: int
    mod_time: str
    inode: int
    version: str


class GitConfigResult(_Model):
    git_user_name: str
    git_user_email: str


class GitExecResult(_Model):
    """Result of ``git.exec``."""

    output: str = ""
    # git's own exit status; 128 when the folder is not a repository.
    exit_code: int = 0


class GitCommitResult(_Model):
    sha: str
    message: str


class PullRequest(_Model):
    url: str
    number: int
    title: str
    base: str
    # Set when gh exited non-zero but still returned a URL: the pull request
    # exists, but an attachment failed to upload or it was already open.
    warning: Optional[str] = None


class Issue(_Model):
    url: str
    number: int
    title: str
    # Set when gh exited non-zero but still returned a URL, which means an
    # attachment failed to upload.
    warning: Optional[str] = None


class Snapshot(_Model):
    id: str
    name: str
    box_id: str
    size_bytes: int
    status: Literal["creating", "ready", "error", "deleted"]
    created_at: int


class LogEntry(_Model):
    timestamp: int
    level: Literal["info", "warn", "error"]
    source: Literal["system", "agent", "user"]
    message: str


class PublicURL(_Model):
    # `url`/`port` are present on the create response; the list endpoint
    # (GET /preview) returns leaner records, so both are optional.
    url: Optional[str] = None
    port: Optional[int] = None
    token: Optional[str] = None
    username: Optional[str] = None
    password: Optional[str] = None


class PublicURLListItem(_Model):
    """One entry returned by ``list_public_urls()``. Secrets are only
    returned when the URL is created."""

    # Preview id, ``{box_id}-{port}``.
    id: str
    port: int
    url: str
    # Unix seconds.
    created_at: int = 0
    basic_auth: bool = False
    bearer_token: bool = False


class BoxData(_Model):
    id: str
    status: str
    created_at: int
    updated_at: int
    name: Optional[str] = None
    labels: Optional[List[str]] = None
    size: Optional[str] = None
    keep_alive: Optional[bool] = None
    model: Optional[str] = None
    agent: Optional[str] = None
    enabled_skills: Optional[List[str]] = None
    runtime: Optional[str] = None
    browser: Optional[bool] = None
    network_policy: Optional[Dict[str, Any]] = None
    session_id: Optional[str] = None
    customer_id: Optional[str] = None
    clone_repo: Optional[str] = None
    total_input_tokens: Optional[int] = None
    total_output_tokens: Optional[int] = None
    total_prompts: Optional[int] = None
    agent_id: Optional[str] = None
    total_cpu_ns: Optional[int] = None
    total_compute_cost_usd: Optional[float] = None
    total_token_cost_usd: Optional[float] = None
    use_managed_key: Optional[bool] = None  # deprecated: managed keys were removed
    last_activity_at: Optional[int] = None


class EphemeralBoxData(BoxData):
    ephemeral: Optional[bool] = None
    expires_at: int = 0


class BoxRunData(_Model):
    id: str
    box_id: str
    customer_id: str
    type: Literal["agent", "shell"]
    status: str
    input_tokens: int = 0
    output_tokens: int = 0
    cost_usd: float = 0
    duration_ms: float = 0
    created_at: int = 0
    prompt: Optional[str] = None
    model: Optional[str] = None
    output: Optional[str] = None
    cached_input_tokens: Optional[int] = None
    cpu_ns: Optional[int] = None
    compute_cost_usd: Optional[float] = None
    memory_peak_bytes: Optional[int] = None
    error_message: Optional[str] = None
    session_id: Optional[str] = None
    schedule_id: Optional[str] = None
    completed_at: Optional[int] = None


ScheduleStatus = Literal["active", "paused", "deleted"]


class Schedule(_Model):
    id: str
    box_id: str
    type: Literal["exec", "prompt"]
    cron: str
    status: ScheduleStatus
    total_runs: int = 0
    total_failures: int = 0
    created_at: int = 0
    updated_at: int = 0
    customer_id: Optional[str] = None
    command: Optional[List[str]] = None
    prompt: Optional[str] = None
    folder: Optional[str] = None
    model: Optional[str] = None
    agent_options: Optional[Dict[str, Any]] = None
    timeout: Optional[float] = None
    qstash_schedule_id: Optional[str] = None
    webhook_url: Optional[str] = None
    webhook_headers: Optional[Dict[str, str]] = None
    last_run_at: Optional[int] = None
    last_run_status: Optional[Literal["completed", "failed", "skipped"]] = None
    last_run_id: Optional[str] = None


# ==================== Schedule options (inputs) ====================


class ExecScheduleOptions(TypedDict):
    cron: str
    command: List[str]
    folder: NotRequired[str]
    webhook_url: NotRequired[str]
    webhook_headers: NotRequired[Dict[str, str]]


class AgentScheduleOptions(TypedDict):
    cron: str
    prompt: str
    folder: NotRequired[str]
    model: NotRequired[str]
    options: NotRequired[AgentOptions]
    timeout: NotRequired[float]
    webhook_url: NotRequired[str]
    webhook_headers: NotRequired[Dict[str, str]]


class UpdateScheduleOptions(TypedDict):
    """Partial schedule update: omitted fields keep their current value,
    explicitly empty values (``""`` / ``[]`` / ``{}``) clear the field, and
    ``options=None`` clears agent options. The schedule's type cannot be
    changed (``command`` is only valid on exec schedules, ``prompt`` only on
    prompt schedules)."""

    cron: NotRequired[str]
    command: NotRequired[List[str]]
    prompt: NotRequired[str]
    folder: NotRequired[str]
    model: NotRequired[str]
    options: NotRequired[Optional[AgentOptions]]
    timeout: NotRequired[float]
    webhook_url: NotRequired[str]
    webhook_headers: NotRequired[Dict[str, str]]


# ==================== Box config / connection (inputs) ====================


class UploadFileEntry(TypedDict):
    """A local file to upload into the box."""

    path: str
    destination: str


class ModelConfig(TypedDict):
    """Returned by ``box.model_config``."""

    harness: Optional[str]
    model: Optional[str]


class BoxConnectionOptions(TypedDict, total=False):
    """Shared auth/endpoint options for the static methods."""

    api_key: str
    base_url: str


class ListOptions(TypedDict, total=False):
    """Options for ``Box.list``."""

    api_key: str
    base_url: str
    label: str


class BoxGetOptions(TypedDict, total=False):
    """Options for ``Box.get`` / ``get_by_name``."""

    api_key: str
    base_url: str
    git_token: str
    timeout: float
    debug: bool


class BoxConfig(TypedDict, total=False):
    """Configuration for ``Box.create`` / ``Box.from_snapshot``."""

    api_key: str
    base_url: str
    name: str
    labels: List[str]
    runtime: Runtime
    size: BoxSize
    keep_alive: bool
    init_command: str
    # Provision a headless browser (Chromium) usable via ``box.browser``.
    browser: bool
    agent: AgentConfig
    git: GitConfigInput
    env: Dict[str, str]
    attach_headers: Dict[str, Dict[str, str]]
    network_policy: NetworkPolicy
    skills: List[str]
    mcp_servers: List[McpServerConfig]
    timeout: float
    debug: bool


class EphemeralBoxConfig(TypedDict, total=False):
    """Configuration for ``EphemeralBox.create`` / ``from_snapshot``."""

    api_key: str
    base_url: str
    name: str
    labels: List[str]
    runtime: Runtime
    size: BoxSize
    ttl: int
    env: Dict[str, str]
    attach_headers: Dict[str, Dict[str, str]]
    network_policy: NetworkPolicy
    timeout: float
    debug: bool


# ==================== Browser ====================


class BrowserLink(_Model):
    """A link on the page."""

    text: str
    href: str


class BrowserContent(_Model):
    """Content of a browser tab (from ``tab.goto()`` / ``tab.content()``)."""

    title: str
    url: str
    text: str
    links: Optional[List[BrowserLink]] = None


class BrowserObserveElement(_Model):
    """One actionable element from ``tab.observe()``."""

    description: str
    # A selector for the element (Stagehand-resolved), when available.
    selector: Optional[str] = None
    url: Optional[str] = None
    # Suggested method and args, for replay via ``tab.act(element)``.
    method: Optional[str] = None
    arguments: Optional[List[str]] = None


class BrowserObserveResult(_Model):
    """Result of ``tab.observe()``."""

    elements: List[BrowserObserveElement] = []


class BrowserActAction(_Model):
    """One action selected and executed by ``tab.act()``."""

    selector: str
    description: str
    method: Optional[str] = None
    arguments: Optional[List[str]] = None


class BrowserActResult(_Model):
    """Result of one natural-language ``tab.act()`` call."""

    success: bool = False
    message: str = ""
    action_description: str = ""
    actions: List[BrowserActAction] = []
    cache_status: Optional[Literal["HIT", "MISS"]] = None
    input_tokens: int = 0
    output_tokens: int = 0


class BrowserRecordingMarker(_Model):
    """A labeled point (or span) on a recording's timeline."""

    # "tab_switch" (recorder-observed).
    type: Literal["tab_switch"] = "tab_switch"
    # Offset from the start of the recording, in milliseconds.
    at_ms: int = 0
    # End offset in milliseconds, for span markers.
    end_ms: Optional[int] = None
    # Tab title/URL for switches.
    label: Optional[str] = None
    tab_id: Optional[str] = None


class BrowserRecording(_Model):
    """One captured browser session (HLS video + timeline metadata)."""

    id: str
    box_id: str
    status: Literal["recording", "completed", "failed", "deleted"] = "recording"
    # Epoch milliseconds.
    started_at: int = 0
    # When the stored video expires, in epoch milliseconds (recordings are
    # retained 14 days). Normalized from the API's epoch seconds.
    expires_at: Optional[int] = None
    ended_at: Optional[int] = None
    duration_ms: Optional[int] = None
    size_bytes: Optional[int] = None
    segment_count: Optional[int] = None
    # Size of the downloadable MP4 in bytes; absent when the download falls back to MPEG-TS.
    mp4_size_bytes: Optional[int] = None
    # Why the recording ended: "requested" | "max_duration" | "idle" |
    # "browser_disconnected" | "lost".
    stopped_reason: Optional[str] = None
    max_duration_seconds: Optional[int] = None
    markers: List[BrowserRecordingMarker] = []
    # HLS playlist URL for playback (hls.js / Safari / ffplay). Served by the
    # API — requests must authenticate like any other API call, e.g. with an
    # ``X-Box-Api-Key: <api_key>`` header.
    playlist_url: str = ""
