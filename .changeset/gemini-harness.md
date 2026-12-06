---
"@upstash/box": patch
"@upstash/box-cli": patch
---

Add the Gemini harness (`Agent.Gemini`), which runs Google's Gemini models through the Antigravity CLI with your Google AI Studio (Gemini API) key. `GeminiModel` holds the `google/` model IDs (Gemini 4 Carbon, Neon and Hydrogen, Gemini 3.8, 3.7 and 3.6 Flash, and Gemini 3.1 Pro), `inferDefaultProvider` maps `google/` models to `Agent.Gemini`, and `GeminiAgentOptions` types the `effort` run option. The CLI accepts `--agent-harness gemini`, lists the Gemini models in `box create`, and maps `--effort` to the Gemini levels (`low`, `medium`, `high`, `xhigh`, `max`). `box run --effort` and `box schedule --effort` now also work on a box that has a model but no stored harness: like the backend, they infer the harness from the model.
