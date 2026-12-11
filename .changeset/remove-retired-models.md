---
"@upstash/box": patch
"@upstash/box-cli": patch
---

Remove models their providers no longer serve. Every run on them already
failed: `ClaudeCode.Sonnet_4` and `Sonnet_4_5` (retired by Anthropic on
2026-06-15 and 2026-11-30), `OpenRouterModel.Claude_Sonnet_4`, `DeepSeek_R1`,
`Gemini_2_5_Pro`, `Gemini_2_5_Flash`, `O3` and `O4_Mini` ("no longer available
on OpenRouter"), and `VercelModel.Grok_Build_0_1` (not found on the gateway).
The CLI model picker no longer lists them, and the examples use
`ClaudeCode.Sonnet_5_5`. `ClaudeCode.Opus_4_5` is marked deprecated: Anthropic
retires it on 2027-01-22.
