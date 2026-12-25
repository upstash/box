---
"@upstash/box": patch
"@upstash/box-cli": patch
---

Add Claude Opus 5.6 and Claude Sonnet 5.6 to `ClaudeCode`, `OpenRouterModel`,
`VercelModel`, `NeonModel`, `OpenCodeModel` and `CursorModel`, and to the CLI
model picker. `OpenCodeModel.Claude_Opus_5_6` and `Claude_Sonnet_5_6` run on your
Anthropic key; the `Zen_` entries use OpenCode Zen. On Neon, Sonnet 5.6 is for
Claude Code only for now.
