import { describe, expect, it } from "vitest";
import {
  Agent,
  ClaudeCode,
  CursorModel,
  GeminiModel,
  NeonModel,
  OpenAICodex,
  OpenCodeModel,
  OpenRouterModel,
  VercelModel,
} from "@upstash/box";
import { MODEL_OPTIONS_BY_AGENT } from "../models.js";

describe("MODEL_OPTIONS_BY_AGENT", () => {
  it.each([
    [Agent.ClaudeCode, "Anthropic", ClaudeCode.Sonnet_5_5, "Claude Sonnet 5.5"],
    [Agent.ClaudeCode, "Anthropic", ClaudeCode.Haiku_5_5, "Claude Haiku 5.5"],
    [Agent.ClaudeCode, "OpenRouter", OpenRouterModel.Claude_Sonnet_5_5, "Claude Sonnet 5.5 (OR)"],
    [Agent.ClaudeCode, "OpenRouter", OpenRouterModel.Claude_Haiku_5_5, "Claude Haiku 5.5 (OR)"],
    [
      Agent.ClaudeCode,
      "Vercel AI Gateway",
      VercelModel.Claude_Haiku_5_5,
      "Claude Haiku 5.5 (Vercel)",
    ],
    [Agent.Codex, "OpenRouter", OpenRouterModel.Claude_Sonnet_5_5, "Claude Sonnet 5.5 (OR)"],
    [Agent.OpenCode, "OpenCode — Paid", OpenCodeModel.Zen_Claude_Haiku_5_5, "Claude Haiku 5.5"],
    [Agent.OpenCode, "Anthropic", OpenCodeModel.Claude_Sonnet_5_5, "Claude Sonnet 5.5"],
    [
      Agent.OpenCode,
      "Vercel AI Gateway",
      VercelModel.Claude_Sonnet_5_5,
      "Claude Sonnet 5.5 (Vercel)",
    ],
    [Agent.Cursor, "Cursor", CursorModel.Claude_Sonnet_5_5, "Claude Sonnet 5.5"],
  ])(
    "includes Claude Sonnet 5.5 and Haiku 5.5 for %s via %s",
    (agent, groupLabel, value, label) => {
      const group = MODEL_OPTIONS_BY_AGENT[agent].find(({ label }) => label === groupLabel);

      expect(group?.options).toContainEqual({ value, label });
    },
  );

  it.each([
    [Agent.ClaudeCode, "Anthropic", ClaudeCode.Opus_5_5, "Claude Opus 5.5"],
    [Agent.ClaudeCode, "OpenRouter", OpenRouterModel.Claude_Opus_5_5, "Claude Opus 5.5 (OR)"],
    [
      Agent.ClaudeCode,
      "Vercel AI Gateway",
      VercelModel.Claude_Opus_5_5,
      "Claude Opus 5.5 (Vercel)",
    ],
    [Agent.Codex, "OpenRouter", OpenRouterModel.Claude_Opus_5_5, "Claude Opus 5.5 (OR)"],
    [Agent.Codex, "Vercel AI Gateway", VercelModel.Claude_Opus_5_5, "Claude Opus 5.5 (Vercel)"],
    [Agent.OpenCode, "OpenCode — Paid", OpenCodeModel.Zen_Claude_Opus_5_5, "Claude Opus 5.5"],
    [Agent.OpenCode, "Anthropic", OpenCodeModel.Claude_Opus_5_5, "Claude Opus 5.5"],
    [Agent.OpenCode, "OpenRouter", OpenRouterModel.Claude_Opus_5_5, "Claude Opus 5.5 (OR)"],
    [Agent.OpenCode, "Vercel AI Gateway", VercelModel.Claude_Opus_5_5, "Claude Opus 5.5 (Vercel)"],
    [Agent.Cursor, "Cursor", CursorModel.Claude_Opus_5_5, "Claude Opus 5.5"],
  ])("includes Claude Opus 5.5 for %s via %s", (agent, groupLabel, value, label) => {
    const group = MODEL_OPTIONS_BY_AGENT[agent].find(({ label }) => label === groupLabel);

    expect(group?.options).toContainEqual({ value, label });
  });

  it.each([
    [Agent.ClaudeCode, "Anthropic", ClaudeCode.Opus_5_6, "Claude Opus 5.6"],
    [Agent.ClaudeCode, "OpenRouter", OpenRouterModel.Claude_Opus_5_6, "Claude Opus 5.6 (OR)"],
    [Agent.Codex, "OpenRouter", OpenRouterModel.Claude_Opus_5_6, "Claude Opus 5.6 (OR)"],
    [Agent.OpenCode, "OpenRouter", OpenRouterModel.Claude_Opus_5_6, "Claude Opus 5.6 (OR)"],
    [
      Agent.ClaudeCode,
      "Vercel AI Gateway",
      VercelModel.Claude_Opus_5_6,
      "Claude Opus 5.6 (Vercel)",
    ],
    [Agent.Codex, "Vercel AI Gateway", VercelModel.Claude_Opus_5_6, "Claude Opus 5.6 (Vercel)"],
    [Agent.OpenCode, "Vercel AI Gateway", VercelModel.Claude_Opus_5_6, "Claude Opus 5.6 (Vercel)"],
    [Agent.ClaudeCode, "Neon AI Gateway", NeonModel.Claude_Opus_5_6, "Claude Opus 5.6 (Neon)"],
    [Agent.OpenCode, "Neon AI Gateway", NeonModel.Claude_Opus_5_6, "Claude Opus 5.6 (Neon)"],
    [Agent.OpenCode, "OpenCode — Paid", OpenCodeModel.Zen_Claude_Opus_5_6, "Claude Opus 5.6"],
    [Agent.OpenCode, "Anthropic", OpenCodeModel.Claude_Opus_5_6, "Claude Opus 5.6"],
    [Agent.Cursor, "Cursor", CursorModel.Claude_Opus_5_6, "Claude Opus 5.6"],
    [Agent.ClaudeCode, "Anthropic", ClaudeCode.Sonnet_5_6, "Claude Sonnet 5.6"],
    [Agent.ClaudeCode, "OpenRouter", OpenRouterModel.Claude_Sonnet_5_6, "Claude Sonnet 5.6 (OR)"],
    [Agent.Codex, "OpenRouter", OpenRouterModel.Claude_Sonnet_5_6, "Claude Sonnet 5.6 (OR)"],
    [Agent.OpenCode, "OpenRouter", OpenRouterModel.Claude_Sonnet_5_6, "Claude Sonnet 5.6 (OR)"],
    [
      Agent.ClaudeCode,
      "Vercel AI Gateway",
      VercelModel.Claude_Sonnet_5_6,
      "Claude Sonnet 5.6 (Vercel)",
    ],
    [
      Agent.OpenCode,
      "Vercel AI Gateway",
      VercelModel.Claude_Sonnet_5_6,
      "Claude Sonnet 5.6 (Vercel)",
    ],
    [Agent.ClaudeCode, "Neon AI Gateway", NeonModel.Claude_Sonnet_5_6, "Claude Sonnet 5.6 (Neon)"],
    [Agent.Codex, "Vercel AI Gateway", VercelModel.Claude_Sonnet_5_6, "Claude Sonnet 5.6 (Vercel)"],
    [Agent.OpenCode, "OpenCode — Paid", OpenCodeModel.Zen_Claude_Sonnet_5_6, "Claude Sonnet 5.6"],
    [Agent.OpenCode, "Anthropic", OpenCodeModel.Claude_Sonnet_5_6, "Claude Sonnet 5.6"],
    [Agent.Cursor, "Cursor", CursorModel.Claude_Sonnet_5_6, "Claude Sonnet 5.6"],
  ])("includes the Claude 5.6 model for %s via %s (%s)", (agent, groupLabel, value, label) => {
    const group = MODEL_OPTIONS_BY_AGENT[agent].find(({ label }) => label === groupLabel);

    expect(group?.options).toContainEqual({ value, label });
  });

  it("leaves Neon's Sonnet 5.6 out of OpenCode, which cannot read its streamed arrays", () => {
    const values = MODEL_OPTIONS_BY_AGENT[Agent.OpenCode].flatMap((g) =>
      g.options.map((o) => o.value),
    );

    expect(values).not.toContain(NeonModel.Claude_Sonnet_5_6);
  });

  it.each([
    [Agent.ClaudeCode, "Anthropic", ClaudeCode.Fable_5_2, "Claude Fable 5.2"],
    [Agent.ClaudeCode, "OpenRouter", OpenRouterModel.Claude_Fable_5_2, "Claude Fable 5.2 (OR)"],
    [
      Agent.ClaudeCode,
      "Vercel AI Gateway",
      VercelModel.Claude_Fable_5_2,
      "Claude Fable 5.2 (Vercel)",
    ],
    [Agent.Codex, "OpenRouter", OpenRouterModel.Claude_Fable_5_2, "Claude Fable 5.2 (OR)"],
    [Agent.OpenCode, "OpenCode — Paid", OpenCodeModel.Zen_Claude_Fable_5_2, "Claude Fable 5.2"],
    [Agent.OpenCode, "Anthropic", OpenCodeModel.Claude_Fable_5_2, "Claude Fable 5.2"],
    [Agent.OpenCode, "OpenRouter", OpenRouterModel.Claude_Fable_5_2, "Claude Fable 5.2 (OR)"],
    [
      Agent.OpenCode,
      "Vercel AI Gateway",
      VercelModel.Claude_Fable_5_2,
      "Claude Fable 5.2 (Vercel)",
    ],
  ])("includes Claude Fable 5.2 for %s via %s", (agent, groupLabel, value, label) => {
    const group = MODEL_OPTIONS_BY_AGENT[agent].find(({ label }) => label === groupLabel);

    expect(group?.options).toContainEqual({ value, label });
  });

  it.each([
    [Agent.ClaudeCode, "Anthropic", ClaudeCode.Opus_5, "Claude Opus 5"],
    [Agent.ClaudeCode, "OpenRouter", OpenRouterModel.Claude_Opus_5, "Claude Opus 5 (OR)"],
    [Agent.ClaudeCode, "Vercel AI Gateway", VercelModel.Claude_Opus_5, "Claude Opus 5 (Vercel)"],
    [Agent.Codex, "OpenRouter", OpenRouterModel.Claude_Opus_5, "Claude Opus 5 (OR)"],
    [Agent.Codex, "Vercel AI Gateway", VercelModel.Claude_Opus_5, "Claude Opus 5 (Vercel)"],
    [Agent.OpenCode, "OpenCode — Paid", OpenCodeModel.Zen_Claude_Opus_5, "Claude Opus 5"],
    [Agent.OpenCode, "Anthropic", OpenCodeModel.Claude_Opus_5, "Claude Opus 5"],
    [Agent.OpenCode, "OpenRouter", OpenRouterModel.Claude_Opus_5, "Claude Opus 5 (OR)"],
    [Agent.OpenCode, "Vercel AI Gateway", VercelModel.Claude_Opus_5, "Claude Opus 5 (Vercel)"],
    [Agent.Cursor, "Cursor", CursorModel.Claude_Opus_5, "Claude Opus 5"],
  ])("includes Claude Opus 5 for %s via %s", (agent, groupLabel, value, label) => {
    const group = MODEL_OPTIONS_BY_AGENT[agent].find(({ label }) => label === groupLabel);

    expect(group?.options).toContainEqual({ value, label });
  });

  it.each([
    [Agent.ClaudeCode, VercelModel.Grok_4_7, "Grok 4.7 (Vercel)"],
    [Agent.ClaudeCode, VercelModel.Gemini_3_8_Flash, "Gemini 3.8 Flash (Vercel)"],
    [Agent.Codex, VercelModel.GPT_6_Sol, "GPT-6 Sol (Vercel)"],
    [Agent.Codex, VercelModel.GPT_6_Luna, "GPT-6 Luna (Vercel)"],
    [Agent.OpenCode, VercelModel.GPT_6_Sol, "GPT-6 Sol (Vercel)"],
    [Agent.OpenCode, VercelModel.Grok_4_7, "Grok 4.7 (Vercel)"],
  ])("includes current Vercel AI Gateway models for %s", (agent, value, label) => {
    const group = MODEL_OPTIONS_BY_AGENT[agent].find(({ label }) => label === "Vercel AI Gateway");

    expect(group?.options).toContainEqual({ value, label });
  });

  it.each([
    [Agent.Codex, "OpenAI", OpenAICodex.GPT_6_Sol, "GPT-6 Sol"],
    [Agent.Codex, "OpenAI", OpenAICodex.GPT_6_Luna, "GPT-6 Luna"],
    [Agent.Codex, "OpenRouter", OpenRouterModel.GPT_6_Sol, "GPT-6 Sol (OR)"],
    [Agent.OpenCode, "OpenAI", OpenCodeModel.GPT_6_Sol, "GPT-6 Sol"],
    [Agent.OpenCode, "OpenAI", OpenCodeModel.GPT_6_Luna, "GPT-6 Luna"],
  ])("includes GPT-6 Sol and Luna for %s via %s", (agent, groupLabel, value, label) => {
    const group = MODEL_OPTIONS_BY_AGENT[agent].find(({ label }) => label === groupLabel);

    expect(group?.options).toContainEqual({ value, label });
  });

  it.each([
    [Agent.Codex, "OpenAI", OpenAICodex.GPT_6_1_Sol, "GPT-6.1 Sol"],
    [Agent.Codex, "OpenRouter", OpenRouterModel.GPT_6_1_Sol, "GPT-6.1 Sol (OR)"],
    [Agent.Codex, "Vercel AI Gateway", VercelModel.GPT_6_1_Sol, "GPT-6.1 Sol (Vercel)"],
    [Agent.OpenCode, "OpenAI", OpenCodeModel.GPT_6_1_Sol, "GPT-6.1 Sol"],
    [Agent.OpenCode, "OpenRouter", OpenRouterModel.GPT_6_1_Sol, "GPT-6.1 Sol (OR)"],
    [Agent.OpenCode, "Vercel AI Gateway", VercelModel.GPT_6_1_Sol, "GPT-6.1 Sol (Vercel)"],
  ])("includes GPT-6.1 Sol for %s via %s", (agent, groupLabel, value, label) => {
    const group = MODEL_OPTIONS_BY_AGENT[agent].find(({ label }) => label === groupLabel);

    expect(group?.options).toContainEqual({ value, label });
  });

  it.each([
    [Agent.Codex, "OpenAI", OpenAICodex.GPT_6_3_Astra, "GPT-6.3 Astra"],
    [Agent.Codex, "OpenAI", OpenAICodex.GPT_6_2_Astra, "GPT-6.2 Astra"],
    [Agent.Codex, "OpenAI", OpenAICodex.GPT_6_2_Sol, "GPT-6.2 Sol"],
    [Agent.Codex, "OpenAI", OpenAICodex.GPT_6_1_Terra, "GPT-6.1 Terra"],
    [Agent.Codex, "OpenRouter", OpenRouterModel.GPT_6_3_Astra, "GPT-6.3 Astra (OR)"],
    [Agent.Codex, "Vercel AI Gateway", VercelModel.GPT_6_2_Sol, "GPT-6.2 Sol (Vercel)"],
    [Agent.OpenCode, "OpenAI", OpenCodeModel.GPT_6_3_Astra, "GPT-6.3 Astra"],
    [Agent.OpenCode, "OpenAI", OpenCodeModel.GPT_6_2_Sol, "GPT-6.2 Sol"],
    [Agent.OpenCode, "Vercel AI Gateway", VercelModel.GPT_6_1_Terra, "GPT-6.1 Terra (Vercel)"],
  ])("includes GPT-6.3 / 6.2 / 6.1 Terra for %s via %s", (agent, groupLabel, value, label) => {
    const group = MODEL_OPTIONS_BY_AGENT[agent].find(({ label }) => label === groupLabel);

    expect(group?.options).toContainEqual({ value, label });
  });

  it.each([
    [Agent.ClaudeCode, "OpenRouter", OpenRouterModel.Gemini_4_Neon, "Gemini 4 Neon (OR)"],
    [
      Agent.ClaudeCode,
      "Vercel AI Gateway",
      VercelModel.Gemini_4_Carbon,
      "Gemini 4 Carbon (Vercel)",
    ],
    [Agent.OpenCode, "OpenRouter", OpenRouterModel.Gemini_4_Hydrogen, "Gemini 4 Hydrogen (OR)"],
    [Agent.OpenCode, "Vercel AI Gateway", VercelModel.Gemini_4_Neon, "Gemini 4 Neon (Vercel)"],
    [Agent.OpenCode, "OpenCode — Paid", OpenCodeModel.Zen_Gemini_4_Neon, "Gemini 4 Neon"],
    [Agent.OpenCode, "OpenCode — Paid", OpenCodeModel.Zen_Kimi_K3_1_Pro, "Kimi K3.1 Pro"],
  ])("includes Gemini 4 and Kimi K3.1 Pro for %s via %s", (agent, groupLabel, value, label) => {
    const group = MODEL_OPTIONS_BY_AGENT[agent].find(({ label }) => label === groupLabel);

    expect(group?.options).toContainEqual({ value, label });
  });

  it("offers Neon AI Gateway models to Codex, OpenCode and (Claude only) Claude Code", () => {
    const groupFor = (agent: Agent) =>
      MODEL_OPTIONS_BY_AGENT[agent].find(({ label }) => label === "Neon AI Gateway");

    expect(groupFor(Agent.ClaudeCode)?.options).toContainEqual({
      value: NeonModel.Claude_Opus_5_5,
      label: "Claude Opus 5.5 (Neon)",
    });
    expect(groupFor(Agent.Cursor)).toBeUndefined();
    expect(groupFor(Agent.Codex)?.options).toContainEqual({
      value: NeonModel.GPT_5_5,
      label: "GPT-5.5 (Neon)",
    });
    expect(groupFor(Agent.OpenCode)?.options).toContainEqual({
      value: NeonModel.Gemini_3_6_Flash,
      label: "Gemini 3.6 Flash (Neon)",
    });
  });

  it("splits Neon models by endpoint support", () => {
    const values = (agent: Agent) =>
      MODEL_OPTIONS_BY_AGENT[agent]
        .find(({ label }) => label === "Neon AI Gateway")
        ?.options.map((o) => o.value) ?? [];

    // Responses-only on Neon: Codex yes, OpenCode no.
    expect(values(Agent.Codex)).toContain(NeonModel.GPT_5_5_Pro);
    expect(values(Agent.Codex)).toContain(NeonModel.GPT_5_3_Codex);
    expect(values(Agent.OpenCode)).not.toContain(NeonModel.GPT_5_5_Pro);
    expect(values(Agent.OpenCode)).not.toContain(NeonModel.GPT_5_3_Codex);
    // Chat-only on Neon: OpenCode yes, Codex no.
    expect(values(Agent.OpenCode)).toContain(NeonModel.GPT_OSS_120B);
    expect(values(Agent.OpenCode)).toContain(NeonModel.Kimi_K3);
    expect(values(Agent.Codex)).not.toContain(NeonModel.GPT_OSS_120B);
    expect(values(Agent.Codex)).not.toContain(NeonModel.Kimi_K3);
    // Claude on Neon: chat completions only, so OpenCode yes, Codex no.
    expect(values(Agent.OpenCode)).toContain(NeonModel.Claude_Haiku_4_5);
    expect(values(Agent.OpenCode)).toContain(NeonModel.Claude_Opus_5_5);
    expect(values(Agent.Codex).some((v) => v.startsWith("neon/claude-"))).toBe(false);
    // GPT-5.4 and newer refuse tools with reasoning on Neon chat completions: Codex only.
    for (const model of [
      NeonModel.GPT_6_Astra,
      NeonModel.GPT_5_6_Sol,
      NeonModel.GPT_5_6_Terra,
      NeonModel.GPT_5_6_Luna,
      NeonModel.GPT_5_5,
      NeonModel.GPT_5_4,
      NeonModel.GPT_5_4_Mini,
      NeonModel.GPT_5_4_Nano,
    ]) {
      expect(values(Agent.Codex)).toContain(model);
      expect(values(Agent.OpenCode)).not.toContain(model);
    }
    expect(values(Agent.OpenCode)).toContain(NeonModel.GPT_5_Nano);
  });

  it("offers only Neon Claude models to Claude Code", () => {
    const claudeNeon =
      MODEL_OPTIONS_BY_AGENT[Agent.ClaudeCode]
        .find(({ label }) => label === "Neon AI Gateway")
        ?.options.map((o) => o.value) ?? [];
    const allClaude = Object.values(NeonModel).filter((v) => v.startsWith("neon/claude-"));
    expect([...claudeNeon].sort()).toEqual([...allClaude].sort());
    expect(claudeNeon).not.toContain(NeonModel.GPT_5_5);
  });

  it("offers every Gemini model for the Antigravity harness", () => {
    const geminiModels = MODEL_OPTIONS_BY_AGENT[Agent.Antigravity].flatMap((group) =>
      group.options.map((o) => o.value),
    );
    expect([...geminiModels].sort()).toEqual([...Object.values(GeminiModel)].sort());
    expect(geminiModels[0]).toBe(GeminiModel.Gemini_4_Neon);
    expect(MODEL_OPTIONS_BY_AGENT[Agent.Gemini]).toBe(MODEL_OPTIONS_BY_AGENT[Agent.Antigravity]);
  });

  it("includes Cursor models", () => {
    const cursorModels = MODEL_OPTIONS_BY_AGENT[Agent.Cursor].flatMap((group) => group.options);

    expect(cursorModels).toContainEqual({
      value: CursorModel.Composer_2_5,
      label: "Composer 2.5",
    });
  });
});
