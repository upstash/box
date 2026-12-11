---
"@upstash/box": patch
"@upstash/box-cli": patch
---

Add GPT-6.3 Astra, GPT-6.2 Astra and GPT-6.2 Sol to `OpenAICodex`,
`OpenRouterModel`, `VercelModel` and `OpenCodeModel`, and GPT-6.1 Terra to
`OpenAICodex`, `OpenRouterModel` and `VercelModel` (Zen does not serve it).
Add Gemini 4 Neon, Carbon and Hydrogen to `OpenRouterModel`, `VercelModel` and
`OpenCodeModel` (Zen), and Kimi K3.1 Pro to `OpenCodeModel` (Zen).

Remove models their providers no longer serve; every run on them already
failed: `ClaudeCode.Sonnet_4` and `Sonnet_4_5` (retired by Anthropic on
2026-06-15 and 2026-11-30), `OpenRouterModel.Claude_Sonnet_4`, `DeepSeek_R1`,
`Gemini_2_5_Pro`, `Gemini_2_5_Flash`, `O3` and `O4_Mini` ("no longer available
on OpenRouter"), and `VercelModel.Grok_Build_0_1` (not found on the gateway).
`ClaudeCode.Opus_4_5` is marked deprecated: Anthropic retires it on 2027-01-22.

The CLI model picker reflects both changes, and the examples use
`ClaudeCode.Sonnet_5_5`.
