import { describe, expect, it } from "vitest";
import {
  ClaudeCode,
  CursorModel,
  GeminiModel,
  NeonModel,
  OpenAICodex,
  OpenCodeModel,
  OpenRouterModel,
  VercelModel,
} from "../types.js";

describe("Claude Sonnet 5.5 and Haiku 5.5 model identifiers", () => {
  it.each([
    ["Claude Code Sonnet", ClaudeCode.Sonnet_5_5, "anthropic/claude-sonnet-5-5"],
    ["Claude Code Haiku", ClaudeCode.Haiku_5_5, "anthropic/claude-haiku-5-5"],
    [
      "OpenRouter Sonnet",
      OpenRouterModel.Claude_Sonnet_5_5,
      "openrouter/anthropic/claude-sonnet-5.5",
    ],
    ["OpenRouter Haiku", OpenRouterModel.Claude_Haiku_5_5, "openrouter/anthropic/claude-haiku-5.5"],
    ["Vercel Sonnet", VercelModel.Claude_Sonnet_5_5, "vercel/anthropic/claude-sonnet-5.5"],
    ["Vercel Haiku", VercelModel.Claude_Haiku_5_5, "vercel/anthropic/claude-haiku-5.5"],
    ["OpenCode Anthropic Sonnet", OpenCodeModel.Claude_Sonnet_5_5, "opencode/claude-sonnet-5-5"],
    ["OpenCode Anthropic Haiku", OpenCodeModel.Claude_Haiku_5_5, "opencode/claude-haiku-5-5"],
    ["OpenCode Zen Sonnet", OpenCodeModel.Zen_Claude_Sonnet_5_5, "opencode/claude-sonnet-5-5"],
    ["OpenCode Zen Haiku", OpenCodeModel.Zen_Claude_Haiku_5_5, "opencode/claude-haiku-5-5"],
    ["Cursor Sonnet", CursorModel.Claude_Sonnet_5_5, "cursor/claude-sonnet-5-5"],
    ["Cursor Haiku", CursorModel.Claude_Haiku_5_5, "cursor/claude-haiku-5-5"],
  ])("exposes the %s model", (_provider, model, expected) => {
    expect(model).toBe(expected);
  });
});

describe("Claude Opus 5.5 model identifiers", () => {
  it.each([
    ["Claude Code", ClaudeCode.Opus_5_5, "anthropic/claude-opus-5-5"],
    ["OpenRouter", OpenRouterModel.Claude_Opus_5_5, "openrouter/anthropic/claude-opus-5.5"],
    ["Vercel", VercelModel.Claude_Opus_5_5, "vercel/anthropic/claude-opus-5.5"],
    ["OpenCode Anthropic", OpenCodeModel.Claude_Opus_5_5, "opencode/claude-opus-5-5"],
    ["OpenCode Zen", OpenCodeModel.Zen_Claude_Opus_5_5, "opencode/claude-opus-5-5"],
    ["Cursor", CursorModel.Claude_Opus_5_5, "cursor/claude-opus-5-5"],
  ])("exposes the %s model", (_provider, model, expected) => {
    expect(model).toBe(expected);
  });
});

describe("Claude Opus 5.6 and Sonnet 5.6 model identifiers", () => {
  it.each([
    ["Claude Code Opus", ClaudeCode.Opus_5_6, "anthropic/claude-opus-5-6"],
    ["Claude Code Sonnet", ClaudeCode.Sonnet_5_6, "anthropic/claude-sonnet-5-6"],
    ["OpenRouter Opus", OpenRouterModel.Claude_Opus_5_6, "openrouter/anthropic/claude-opus-5.6"],
    [
      "OpenRouter Sonnet",
      OpenRouterModel.Claude_Sonnet_5_6,
      "openrouter/anthropic/claude-sonnet-5.6",
    ],
    ["Vercel Opus", VercelModel.Claude_Opus_5_6, "vercel/anthropic/claude-opus-5.6"],
    ["Vercel Sonnet", VercelModel.Claude_Sonnet_5_6, "vercel/anthropic/claude-sonnet-5.6"],
    ["Neon Opus", NeonModel.Claude_Opus_5_6, "neon/claude-opus-5-6"],
    ["Neon Sonnet", NeonModel.Claude_Sonnet_5_6, "neon/claude-sonnet-5-6"],
    ["OpenCode Anthropic Opus", OpenCodeModel.Claude_Opus_5_6, "anthropic/claude-opus-5-6"],
    ["OpenCode Anthropic Sonnet", OpenCodeModel.Claude_Sonnet_5_6, "anthropic/claude-sonnet-5-6"],
    ["OpenCode Zen Opus", OpenCodeModel.Zen_Claude_Opus_5_6, "opencode/claude-opus-5-6"],
    ["OpenCode Zen Sonnet", OpenCodeModel.Zen_Claude_Sonnet_5_6, "opencode/claude-sonnet-5-6"],
    ["Cursor Opus", CursorModel.Claude_Opus_5_6, "cursor/claude-opus-5-6"],
    ["Cursor Sonnet", CursorModel.Claude_Sonnet_5_6, "cursor/claude-sonnet-5-6"],
  ])("uses the %s model id", (_provider, actual, expected) => {
    expect(actual).toBe(expected);
  });
});

describe("Claude Fable 5.2 model identifiers", () => {
  it.each([
    ["Claude Code", ClaudeCode.Fable_5_2, "anthropic/claude-fable-5-2"],
    ["OpenRouter", OpenRouterModel.Claude_Fable_5_2, "openrouter/anthropic/claude-fable-5.2"],
    ["Vercel", VercelModel.Claude_Fable_5_2, "vercel/anthropic/claude-fable-5.2"],
    ["OpenCode Anthropic", OpenCodeModel.Claude_Fable_5_2, "opencode/claude-fable-5-2"],
    ["OpenCode Zen", OpenCodeModel.Zen_Claude_Fable_5_2, "opencode/claude-fable-5-2"],
  ])("exposes the %s model", (_provider, model, expected) => {
    expect(model).toBe(expected);
  });
});

describe("GPT-6 Sol and Luna model identifiers", () => {
  it.each([
    ["OpenAI Sol", OpenAICodex.GPT_6_Sol, "openai/gpt-6-sol"],
    ["OpenAI Luna", OpenAICodex.GPT_6_Luna, "openai/gpt-6-luna"],
    ["OpenRouter Sol", OpenRouterModel.GPT_6_Sol, "openrouter/openai/gpt-6-sol"],
    ["OpenRouter Luna", OpenRouterModel.GPT_6_Luna, "openrouter/openai/gpt-6-luna"],
    ["OpenCode Sol", OpenCodeModel.GPT_6_Sol, "opencode/gpt-6-sol"],
    ["OpenCode Luna", OpenCodeModel.GPT_6_Luna, "opencode/gpt-6-luna"],
  ])("exposes the %s model", (_provider, model, expected) => {
    expect(model).toBe(expected);
  });
});

describe("GPT-6.1 Sol model identifiers", () => {
  it.each([
    ["OpenAI", OpenAICodex.GPT_6_1_Sol, "openai/gpt-6.1-sol"],
    ["OpenRouter", OpenRouterModel.GPT_6_1_Sol, "openrouter/openai/gpt-6.1-sol"],
    ["Vercel", VercelModel.GPT_6_1_Sol, "vercel/openai/gpt-6.1-sol"],
    ["OpenCode", OpenCodeModel.GPT_6_1_Sol, "opencode/gpt-6.1-sol"],
  ])("exposes the %s model", (_provider, model, expected) => {
    expect(model).toBe(expected);
  });
});

describe("GPT-6.3 Astra, GPT-6.2 and GPT-6.1 Terra model identifiers", () => {
  it.each([
    ["OpenAI 6.3 Astra", OpenAICodex.GPT_6_3_Astra, "openai/gpt-6.3-astra"],
    ["OpenAI 6.2 Astra", OpenAICodex.GPT_6_2_Astra, "openai/gpt-6.2-astra"],
    ["OpenAI 6.2 Sol", OpenAICodex.GPT_6_2_Sol, "openai/gpt-6.2-sol"],
    ["OpenAI 6.1 Terra", OpenAICodex.GPT_6_1_Terra, "openai/gpt-6.1-terra"],
    ["OpenRouter 6.3 Astra", OpenRouterModel.GPT_6_3_Astra, "openrouter/openai/gpt-6.3-astra"],
    ["OpenRouter 6.1 Terra", OpenRouterModel.GPT_6_1_Terra, "openrouter/openai/gpt-6.1-terra"],
    ["Vercel 6.3 Astra", VercelModel.GPT_6_3_Astra, "vercel/openai/gpt-6.3-astra"],
    ["Vercel 6.2 Sol", VercelModel.GPT_6_2_Sol, "vercel/openai/gpt-6.2-sol"],
    ["OpenCode 6.3 Astra", OpenCodeModel.GPT_6_3_Astra, "opencode/gpt-6.3-astra"],
    ["OpenCode 6.2 Astra", OpenCodeModel.GPT_6_2_Astra, "opencode/gpt-6.2-astra"],
  ])("exposes the %s model", (_provider, model, expected) => {
    expect(model).toBe(expected);
  });
});

describe("Gemini 4 and Kimi K3.1 Pro gateway model identifiers", () => {
  it.each([
    ["OpenRouter Gemini 4 Neon", OpenRouterModel.Gemini_4_Neon, "openrouter/google/gemini-4-neon"],
    [
      "OpenRouter Gemini 4 Hydrogen",
      OpenRouterModel.Gemini_4_Hydrogen,
      "openrouter/google/gemini-4-hydrogen",
    ],
    ["Vercel Gemini 4 Carbon", VercelModel.Gemini_4_Carbon, "vercel/google/gemini-4-carbon"],
    ["Zen Gemini 4 Neon", OpenCodeModel.Zen_Gemini_4_Neon, "opencode/gemini-4-neon"],
    ["Zen Kimi K3.1 Pro", OpenCodeModel.Zen_Kimi_K3_1_Pro, "opencode/kimi-k3.1-pro"],
  ])("exposes the %s model", (_provider, model, expected) => {
    expect(model).toBe(expected);
  });
});

describe("Vercel AI Gateway model identifiers", () => {
  it.each([
    ["Grok 4.7", VercelModel.Grok_4_7, "vercel/spacexai/grok-4.7"],
    ["Grok 4.3", VercelModel.Grok_4_3, "vercel/spacexai/grok-4.3"],
    ["Grok 4.20 Reasoning", VercelModel.Grok_4_20_Reasoning, "vercel/spacexai/grok-4.20-reasoning"],
    ["GPT-6 Sol", VercelModel.GPT_6_Sol, "vercel/openai/gpt-6-sol"],
    ["GPT-6 Luna", VercelModel.GPT_6_Luna, "vercel/openai/gpt-6-luna"],
    ["Gemini 3.8 Flash", VercelModel.Gemini_3_8_Flash, "vercel/google/gemini-3.8-flash"],
  ])("exposes the %s model under the gateway's current namespace", (_name, model, expected) => {
    expect(model).toBe(expected);
  });

  it("does not use the retired xai/ namespace", () => {
    for (const value of Object.values(VercelModel)) {
      expect(value.startsWith("vercel/xai/")).toBe(false);
    }
  });
});

describe("Claude Opus 5 model identifiers", () => {
  it.each([
    ["Claude Code", ClaudeCode.Opus_5, "anthropic/claude-opus-5"],
    ["OpenRouter", OpenRouterModel.Claude_Opus_5, "openrouter/anthropic/claude-opus-5"],
    ["Vercel", VercelModel.Claude_Opus_5, "vercel/anthropic/claude-opus-5"],
    ["OpenCode Anthropic", OpenCodeModel.Claude_Opus_5, "opencode/claude-opus-5"],
    ["OpenCode Zen", OpenCodeModel.Zen_Claude_Opus_5, "opencode/claude-opus-5"],
    ["Cursor", CursorModel.Claude_Opus_5, "cursor/claude-opus-5"],
  ])("exposes the %s model", (_provider, model, expected) => {
    expect(model).toBe(expected);
  });
});

describe("Neon AI Gateway model identifiers", () => {
  it.each([
    [NeonModel.GPT_5_5, "neon/gpt-5-5"],
    [NeonModel.GPT_5_3_Codex, "neon/gpt-5-3-codex"],
    [NeonModel.GPT_OSS_120B, "neon/gpt-oss-120b"],
    [NeonModel.Gemini_3_6_Flash, "neon/gemini-3-6-flash"],
    [NeonModel.Kimi_K3, "neon/kimi-k3"],
    [NeonModel.Claude_Opus_5_5, "neon/claude-opus-5-5"],
    [NeonModel.Claude_Haiku_4_5, "neon/claude-haiku-4-5"],
  ])("uses Neon's short id under the neon/ namespace: %s", (model, expected) => {
    expect(model).toBe(expected);
  });

  it("never carries a provider segment", () => {
    for (const value of Object.values(NeonModel)) {
      expect(value.startsWith("neon/")).toBe(true);
      expect(value.slice("neon/".length)).not.toContain("/");
    }
  });
});

describe("Gemini model identifiers", () => {
  it.each([
    ["Gemini 4 Carbon", GeminiModel.Gemini_4_Carbon, "google/gemini-4-carbon"],
    ["Gemini 4 Neon", GeminiModel.Gemini_4_Neon, "google/gemini-4-neon"],
    ["Gemini 4 Hydrogen", GeminiModel.Gemini_4_Hydrogen, "google/gemini-4-hydrogen"],
    ["Gemini 3.8 Flash", GeminiModel.Gemini_3_8_Flash, "google/gemini-3.8-flash"],
    ["Gemini 3.7 Flash", GeminiModel.Gemini_3_7_Flash, "google/gemini-3.7-flash"],
    ["Gemini 3.1 Pro", GeminiModel.Gemini_3_1_Pro, "google/gemini-3.1-pro"],
  ])("exposes %s", (_name, model, expected) => {
    expect(model).toBe(expected);
  });

  it("uses the google/ prefix for every model", () => {
    for (const model of Object.values(GeminiModel)) expect(model).toMatch(/^google\/gemini-/);
  });
});
