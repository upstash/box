import { describe, expectTypeOf, it } from "vitest";
import {
  Agent,
  type AgentConfig,
  type AgentOptions,
  ClaudeCode,
  GeminiModel,
  type GeminiAgentOptions,
  NeonModel,
} from "../types.js";

type GeminiHarnessModel = Extract<AgentConfig, { harness: Agent.Gemini }>["model"];
type GeminiProviderModel = Extract<AgentConfig, { provider: Agent.Gemini }>["model"];

describe("Gemini harness (type level)", () => {
  it("takes Gemini models on both forms", () => {
    expectTypeOf<GeminiHarnessModel>().toEqualTypeOf<GeminiModel>();
    expectTypeOf<GeminiProviderModel>().toEqualTypeOf<GeminiModel>();
  });

  it("rejects models of other harnesses and gateways", () => {
    expectTypeOf<ClaudeCode.Opus_5_5>().not.toExtend<GeminiHarnessModel>();
    expectTypeOf<NeonModel.Gemini_3_6_Flash>().not.toExtend<GeminiHarnessModel>();
  });

  it("types run options for the Gemini harness", () => {
    expectTypeOf<AgentOptions<Agent.Gemini>>().toEqualTypeOf<GeminiAgentOptions>();
    // @ts-expect-error effort levels are low, medium, high, xhigh and max
    const bad: GeminiAgentOptions = { effort: "ultra" };
    void bad;
  });
});
