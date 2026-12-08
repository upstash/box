---
"@upstash/box": patch
"@upstash/box-cli": patch
---

Rename the Gemini harness to Antigravity, after the Google Antigravity CLI (`agy`) it runs. Use `Agent.Antigravity` (`antigravity`) and `AntigravityAgentOptions`; it still runs Gemini models (`GeminiModel`, `google/` IDs) with your Gemini API key, and `inferDefaultProvider` now maps `google/` models to `Agent.Antigravity`. `Agent.Gemini` and `GeminiAgentOptions` remain as deprecated aliases. The CLI takes `--agent-harness antigravity`, shows Antigravity in the `box create` wizard, and still accepts `gemini` as an alias.
