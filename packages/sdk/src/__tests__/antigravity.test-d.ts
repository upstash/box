import { describe, expectTypeOf, it } from "vitest";
import { Box } from "../client.js";
import {
  Agent,
  type AgentConfig,
  type AgentOptions,
  type AntigravityAgentOptions,
  ClaudeCode,
  GeminiModel,
  type GeminiAgentOptions,
  NeonModel,
} from "../types.js";

type AntigravityHarnessModel = Extract<AgentConfig, { harness: Agent.Antigravity }>["model"];
type AntigravityProviderModel = Extract<AgentConfig, { provider: Agent.Antigravity }>["model"];
type DeprecatedGeminiHarnessModel = Extract<AgentConfig, { harness: Agent.Gemini }>["model"];
type DeprecatedGeminiProviderModel = Extract<AgentConfig, { provider: Agent.Gemini }>["model"];

describe("Antigravity harness (type level)", () => {
  it("takes Gemini models on both forms", () => {
    expectTypeOf<AntigravityHarnessModel>().toEqualTypeOf<GeminiModel>();
    expectTypeOf<AntigravityProviderModel>().toEqualTypeOf<GeminiModel>();
  });

  it("rejects models of other harnesses and gateways", () => {
    expectTypeOf<ClaudeCode.Opus_5_5>().not.toExtend<AntigravityHarnessModel>();
    expectTypeOf<NeonModel.Gemini_3_6_Flash>().not.toExtend<AntigravityHarnessModel>();
  });

  it("types run options for the Antigravity harness", () => {
    expectTypeOf<AgentOptions<Agent.Antigravity>>().toEqualTypeOf<AntigravityAgentOptions>();
    // @ts-expect-error effort levels are low, medium, high, xhigh and max
    const bad: AntigravityAgentOptions = { effort: "ultra" };
    void bad;
    // @ts-expect-error mode is not an Antigravity option: runs approve every tool call
    const withMode: AntigravityAgentOptions = { mode: "plan" };
    void withMode;
  });

  it("passes the exported options type to a box from Box.create", async () => {
    const box = await Box.create({
      agent: { harness: Agent.Antigravity, model: GeminiModel.Gemini_4_Neon },
    });
    const options: AntigravityAgentOptions = { effort: "low" };
    await box.agent.run({ prompt: "Hello", options });
    await box.agent.stream({ prompt: "Hello", options });
  });
});

describe("deprecated Agent.Gemini alias (type level)", () => {
  it("takes Gemini models on both forms", () => {
    expectTypeOf<DeprecatedGeminiHarnessModel>().toEqualTypeOf<GeminiModel>();
    expectTypeOf<DeprecatedGeminiProviderModel>().toEqualTypeOf<GeminiModel>();
  });

  it("keeps GeminiAgentOptions and the Gemini run options", () => {
    expectTypeOf<GeminiAgentOptions>().toEqualTypeOf<AntigravityAgentOptions>();
    expectTypeOf<AgentOptions<Agent.Gemini>>().toEqualTypeOf<AntigravityAgentOptions>();
    // @ts-expect-error effort levels are low, medium, high, xhigh and max
    const bad: GeminiAgentOptions = { effort: "ultra" };
    void bad;
  });

  it("still compiles 0.8.2 code", async () => {
    const box = await Box.create({
      agent: { harness: Agent.Gemini, model: GeminiModel.Gemini_4_Neon },
    });
    const options: GeminiAgentOptions = { effort: "low" };
    await box.agent.run({ prompt: "Hello", options });
  });
});
