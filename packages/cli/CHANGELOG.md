# @upstash/box-cli

## 0.4.4

### Patch Changes

- d1804bf: Add Claude Opus 5.6 and Claude Sonnet 5.6 to `ClaudeCode`, `OpenRouterModel`,
  `VercelModel`, `NeonModel`, `OpenCodeModel` and `CursorModel`, and to the CLI
  model picker. `OpenCodeModel.Claude_Opus_5_6` and `Claude_Sonnet_5_6` run on your
  Anthropic key; the `Zen_` entries use OpenCode Zen. On Neon, Sonnet 5.6 is for
  Claude Code only for now.
- 004ed3b: Add GPT-6.3 Astra, GPT-6.2 Astra and GPT-6.2 Sol to `OpenAICodex`,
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

- Updated dependencies [d1804bf]
- Updated dependencies [004ed3b]
  - @upstash/box@0.8.4

## 0.4.3

### Patch Changes

- dc8d3a0: Rename the Gemini harness to Antigravity, after the Google Antigravity CLI (`agy`) it runs. Use `Agent.Antigravity` (`antigravity`) and `AntigravityAgentOptions`; it still runs Gemini models (`GeminiModel`, `google/` IDs) with your Gemini API key, and `inferDefaultProvider` now maps `google/` models to `Agent.Antigravity`. `Agent.Gemini` and `GeminiAgentOptions` remain as deprecated aliases. The CLI takes `--agent-harness antigravity`, shows Antigravity in the `box create` wizard, and still accepts `gemini` as an alias.
- Updated dependencies [dc8d3a0]
  - @upstash/box@0.8.3

## 0.4.2

### Patch Changes

- 3b4b24c: Add the Gemini harness (`Agent.Gemini`), which runs Google's Gemini models through the Antigravity CLI with your Google AI Studio (Gemini API) key. `GeminiModel` holds the `google/` model IDs (Gemini 4 Carbon, Neon and Hydrogen, Gemini 3.8, 3.7 and 3.6 Flash, and Gemini 3.1 Pro), `inferDefaultProvider` maps `google/` models to `Agent.Gemini`, and `GeminiAgentOptions` types the `effort` run option. The CLI accepts `--agent-harness gemini`, lists the Gemini models in `box create`, and maps `--effort` to the Gemini levels (`low`, `medium`, `high`, `xhigh`, `max`).
- Updated dependencies [3b4b24c]
  - @upstash/box@0.8.2

## 0.4.1

### Patch Changes

- Updated dependencies [87f2c45]
  - @upstash/box@0.8.1

## 0.4.0

### Minor Changes

- 3e845e1: Upstash no longer provides model API keys for agents. Agent runs use the key set on the box, or else the key saved on your account; a run with neither fails with `agent API key is required`.
  - `BoxApiKey.UpstashKey` is deprecated. The server treats it like an omitted key. Use `BoxApiKey.StoredKey` or pass your own key.
  - `use_managed_key` on box data is deprecated and is always false.
  - CLI: the create wizard drops the "Upstash-managed" option.

### Patch Changes

- f459f66: Add Claude Fable 5.2 model constants: `ClaudeCode.Fable_5_2`, `OpenRouterModel.Claude_Fable_5_2`, `VercelModel.Claude_Fable_5_2`, `OpenCodeModel.Claude_Fable_5_2` and `OpenCodeModel.Zen_Claude_Fable_5_2`, and list them in the CLI model picker.
- dfdb180: Add `--effort <level>` to `box run`, `box schedule agent` and `box schedule update`. The level maps to the harness option (`effort` for Claude Code, `modelReasoningEffort` for Codex, `reasoningEffort` for OpenCode) and is validated per harness.
- 0ec2875: `box exec` and the shell in `box connect`, `box create` and `box from-snapshot` work with read-only API keys. They may run commands but not stream them, so the output is printed once the command finishes instead of failing with 403.
- Updated dependencies [f459f66]
- Updated dependencies [170dd8b]
- Updated dependencies [3e845e1]
  - @upstash/box@0.8.0

## 0.3.6

### Patch Changes

- 19ff023: Add Claude Sonnet 5.5 and Claude Haiku 5.5 model constants and CLI options for
  Claude Code, OpenRouter, Vercel AI Gateway, OpenCode/Zen, and Cursor.
- e2d6d7a: Claude Code on Neon AI Gateway: the Claude Code harness accepts the Neon Claude
  models (`NeonClaudeModel`, e.g. `NeonModel.Claude_Opus_5_5`), which Neon serves on
  its Anthropic Messages API, and the CLI picker lists them under Claude Code. The
  default harness inferred for `neon/claude-*` stays OpenCode.
- Updated dependencies [19ff023]
- Updated dependencies [e2d6d7a]
  - @upstash/box@0.7.10

## 0.3.5

### Patch Changes

- e636b20: Neon AI Gateway: GPT-5.4 and newer (GPT-6 Astra, GPT-5.6 Sol/Terra/Luna, GPT-5.5,
  GPT-5.4/Mini/Nano) are offered for Codex only. Neon refuses tool calls with reasoning
  for these models on chat completions, which OpenCode needs; Codex uses the Responses
  API. The CLI picker no longer lists them under OpenCode.
- Updated dependencies [e636b20]
  - @upstash/box@0.7.9

## 0.3.4

### Patch Changes

- 5d2619a: Add GPT-6.1 Sol: `OpenAICodex.GPT_6_1_Sol`, `OpenRouterModel.GPT_6_1_Sol`,
  `VercelModel.GPT_6_1_Sol` and `OpenCodeModel.GPT_6_1_Sol`, and list it in the
  CLI model picker for Codex and OpenCode.
- f12ace8: Add Neon AI Gateway models: `NeonModel` (`neon/<neon-short-id>`) for the Codex and
  OpenCode harnesses. `inferDefaultProvider` routes `neon/gpt-*` to Codex, except
  `neon/gpt-oss-*`, and every other Neon model to OpenCode (GPT OSS, Claude, Gemini,
  Llama, Qwen, Kimi, GLM, Grok). Neon's Claude models run on OpenCode only, because Neon
  serves them through chat completions and not the Responses API. Box does not run
  Claude Code with Neon. The CLI model picker lists them for Codex and OpenCode.
  Runs use the Neon credential (token and branch base URL) saved in the console.
- Updated dependencies [5d2619a]
- Updated dependencies [f12ace8]
  - @upstash/box@0.7.8

## 0.3.3

### Patch Changes

- 77e75e5: Allow init commands on every box, and correct the public URL list type.

  Init commands are no longer restricted to keep-alive boxes. `Box.create` accepts
  `initCommand` without `keepAlive`, and `getInitCommand`, `setInitCommand` and
  `deleteInitCommand` work on any box, including a paused one, where the change is
  stored and applied on the next resume. The CLI no longer rejects
  `--init-command` without `--keep-alive`.

  This matters because a public URL now resumes a paused box on any request and
  holds the request until the app's port is listening. The init command is what
  restarts the app when that happens, so the two go together.

  `listPublicURLs()` now returns `PublicURLListItem[]` rather than `PublicURL[]`.
  The previous type was wrong: the list endpoint returns `id`, `created_at`,
  `basic_auth` and `bearer_token`, and never returns the `token`, `username` or
  `password` fields the old type advertised, since those are only returned once at
  creation.

- Updated dependencies [77e75e5]
  - @upstash/box@0.7.7

## 0.3.2

### Patch Changes

- 1a09289: Add Claude Opus 5.5 model constants and CLI options for Claude Code, OpenRouter,
  Vercel AI Gateway, OpenCode/Zen, and Cursor.
- 1a09289: Add GPT-6 Sol and GPT-6 Luna model constants and CLI options for Codex,
  OpenRouter, and OpenCode/Zen.
- 1a09289: Fix Vercel AI Gateway Grok model identifiers: the gateway moved xAI models from
  the `xai/` to the `spacexai/` namespace, so `VercelModel.Grok_*` now resolve
  again. Add `VercelModel.Grok_4_7`, `GPT_6_Sol`, `GPT_6_Luna`, and
  `Gemini_3_8_Flash`, with matching CLI picker options.
- Updated dependencies [1a09289]
- Updated dependencies [1a09289]
- Updated dependencies [8fed971]
- Updated dependencies [1a09289]
  - @upstash/box@0.7.6

## 0.3.1

### Patch Changes

- Updated dependencies [063b99b]
  - @upstash/box@0.7.5

## 0.3.0

### Minor Changes

- 3e2fc22: Add the create-time options the CLI was missing.

  `--keep-alive`, `--browser`, `--env` and the rest can only be chosen when a box is created, so an option with no flag was unreachable from the CLI for the life of the box. Four of the SDK's create options had none:
  - `--skill <owner/repo/skill>` (repeatable), matching `skills`. The box agent wants a three-part Context7 identifier and only warns when it cannot parse one, so a malformed skill is silently not installed.
  - `--network-policy <mode>` with `--allow-domain`, `--allow-cidr` and `--deny-cidr`, matching `box config network`. A list without `--network-policy` is an error rather than a box created with unrestricted egress.
  - `--attach-header host:Name=value` (repeatable) and `--attach-headers-file <path>`, for headers injected into outbound requests. These values are secrets and a command line is visible in `ps` and shell history, so prefer the file.
  - `--mcp name=package` / `--mcp name=https://url` (repeatable) and `--mcp-file <path>` for servers that also need `args` or `headers`.

  Nothing existing changes: every flag is new, and `box create` without them sends exactly what it sent before.

### Patch Changes

- 3e2fc22: Fix the git and file wrappers where they diverge from the tools they wrap.

  Two behaviours change, both because the old ones were wrong:
  - **`box git push` with no `--branch` now pushes the checked-out branch.** It used to send nothing, and the API then pushes to a branch named after the box, after a `checkout -B` that force-moves the ref — so a push landed under the box id and left you on a branch you never asked for. A detached HEAD is now an error naming `--branch` rather than a guess.
  - **`box files download <file>` downloads the file.** Given a file path it used to create an empty local directory named after it and exit 0, which is a silently wrong result rather than an error. `--out` names the destination; folder downloads are unchanged.

  The remaining additions change nothing for existing calls:
  - `box git create-pr --body-file` and `box git create-issue --body-file`, matching `gh`. A body worth writing does not survive shell quoting; `-` reads stdin.

## 0.2.24

### Patch Changes

- 7e6feb5: Add `git.createIssue()` and file attachments for issues and pull requests.

  `box.git.createIssue({ title })` opens a GitHub issue from a box. Both
  `createIssue` and `createPR` accept `attach`, a list of image or video files
  relative to the working directory, which are uploaded to the new item. Alt text
  for an image is written as `shot.png#alt text`; a video cannot take alt text.
  Reference an attachment from the body as `![alt](./shot.png)` and GitHub
  rewrites it to point at the uploaded asset.

  Both responses gain an optional `warning`, set when `gh` exits non-zero but
  still returns a URL, which means the item exists while an attachment is missing,
  or the pull request was already open.

  The CLI gains `box git create-issue --title <title>` and a repeatable
  `--attach <file>` on both `create-pr` and `create-issue`.

- Updated dependencies [7e6feb5]
  - @upstash/box@0.7.4

## 0.2.23

### Patch Changes

- 9280c56: Add GPT-6 Astra and Claude Fable 5.1, and correct two model picker entries.

  `GPT_6_Astra` is available on the OpenAI API, OpenRouter, the Vercel AI Gateway
  and OpenCode Zen, all at $10 / $50 per MTok.

  `Fable_5_1` is available on the Claude API, OpenRouter, Vercel AI Gateway and
  OpenCode Zen. Note the spelling differs by provider: the Claude API and Zen use
  `claude-fable-5-1`, while the OpenRouter and Vercel gateways list it as
  `claude-fable-5.1`.

  Removed `OpenAICodex.GPT_5_3_Codex_Spark` from the model picker. It is a ChatGPT
  research preview rather than an API model. The enum member is still exported, so
  this is not a breaking change; `OpenCodeModel.GPT_5_3_Codex_Spark` is unaffected
  because Zen does sell it.

  GPT-5 Nano moved from the free group to the paid group, since Zen now charges
  $0.05 / $0.40 per MTok for it.

- Updated dependencies [9280c56]
  - @upstash/box@0.7.3

## 0.2.22

### Patch Changes

- 5a0dff9: Give the CLI parity with the SDK, so an agent driving a terminal can reach everything a program can.
  - `box browser open|tabs|content|screenshot|act|close|cdp-url`. The browser is the one thing in a box with no shell fallback, because it is driven through the coordinator rather than from inside the container, so `box exec` could never stand in for it. `--tab` is optional while a single tab is open and required once there are several: acting on the wrong page is worse than asking which one. `screenshot` writes to `--out` rather than stdout, which carries text a caller may pipe.
  - `box status runs` and `box status logs`. A run id was previously unobtainable, so a failed run could be observed but not investigated.
  - `box cancel <run-id>`. `Run.cancel()` only works while holding the object the call returned, which a separate process never is, so an agent that started a long run had no way to stop it.
  - `box snapshot list` and `box snapshot delete`.
  - `box from-snapshot --no-repl`, matching `box create`: explicit flag, `--json`, or no terminal on either stream. Without it a script could take a snapshot and never restore one, which made listing and deleting them write-only.
  - `box schedule exec|agent|list|get|update|pause|resume|delete`. Cron on a box was reachable only from the SDK and the console. `update` sends just the fields named, because a partial update that also sent the command would clear it.
  - `box skills add|remove|list`, `box config model|harness|network|init-command`, and `box resume`.
  - `box code <source> --lang js|ts|python`, with `-` reading stdin so the shell does not mangle a program on the way in.
  - The rest of the browser: `goto`, `observe`, `extract`, `live-url`, and `recordings start|stop|list|get|download`. `extract` takes a flat JSON Schema file, since a Zod schema cannot travel through a command line, and refuses anything nested rather than silently dropping fields.

  `exec.session` is deliberately absent: a session is a live WebSocket with `on`/`send`/`close`, and a one-shot command has nowhere to hold it. `getPreviewUrl` and `listPreviews` are deprecated aliases for the public-URL calls, so `box public-url` already covers them.

## 0.2.21

### Patch Changes

- 6fefcb1: Add a non-interactive command surface, so a script, a CI job or a coding agent can drive a box without a terminal.
  - `box exec` runs a command and streams its output, passing the remote exit code through. `--json` collects `{stdout, stderr, exit_code}`.
  - `box files` (read, write, list, stat, mkdir, rename, remove, upload, download). `box files write <path> -` takes the content from stdin.
  - `box git` (clone, status, diff, commit, checkout, push, create-pr, config, exec), with `-C/--folder` for the cloned directory.
  - `box public-url` for public URLs, `box run` for the agent (text on stdout, tool calls on stderr), `box status`, `box use`.
  - `box delete` and `box pause`. Deleting asks first and refuses without `--yes` when there is no terminal to ask, and clears a `.box` file that named the box it removed.
  - `box create --no-repl` (implied by `--json` or by having no terminal) creates the box, pins it to the directory in a `.box` file and prints its id. New workspace flags: `--name`, `--size`, `--keep-alive`, `--init-command`, `--browser`, `--clone-repo`, `--no-use`.

  Every command resolves its box from `--box`, then `BOX_ID`, then the nearest `.box` file. Data goes to stdout and diagnostics to stderr, so output stays pipeable. A failure of the CLI itself exits 125, following Docker and `timeout`. That is a convention rather than a guarantee: remote exit codes pass through unchanged, so a command that genuinely exits 125 looks the same by status alone. Use `--json`, where the command's `exit_code` is reported separately from whether the CLI succeeded.

  Every command now reports its own failures as exit code 125 through one error boundary, rather than exiting 1 from wherever the error was noticed. The shell completion script covers the whole command surface.

  Also fixes `box create` on a terminal with no flags: the agent harness was resolved before the setup wizard ran, so the wizard's own answer was rejected with "agent harness is required". `box get` now reports the box's details rather than only its id, and `/git status` in the REPL no longer reports a missing repository as a clean tree.

- Updated dependencies [7cbc6f2]
  - @upstash/box@0.7.2

## 0.2.20

### Patch Changes

- Updated dependencies [b840209]
- Updated dependencies [cc370f8]
  - @upstash/box@0.7.1

## 0.2.19

### Patch Changes

- Updated dependencies [b91e466]
- Updated dependencies [677ca08]
- Updated dependencies [b91e466]
- Updated dependencies [e81759e]
  - @upstash/box@0.7.0

## 0.2.18

### Patch Changes

- Updated dependencies [a419844]
  - @upstash/box@0.6.3

## 0.2.17

### Patch Changes

- 7fda346: Add Claude Opus 5 model constants and CLI options for Claude Code, OpenRouter,
  Vercel AI Gateway, OpenCode/Zen, and Cursor.
- Updated dependencies [7fda346]
  - @upstash/box@0.6.2

## 0.2.16

### Patch Changes

- Updated dependencies [b55d832]
  - @upstash/box@0.6.1

## 0.2.15

### Patch Changes

- Updated dependencies [3890689]
  - @upstash/box@0.6.0

## 0.2.14

### Patch Changes

- Updated dependencies [2402c3f]
  - @upstash/box@0.5.5

## 0.2.13

### Patch Changes

- 6fd19d5: Add box labels to the CLI: `--label` (repeatable) on `box create`, `--label` filter plus a LABELS column on `box list`, and a `box labels` command group (`add` / `remove` / `list`) to manage labels on a box.
- 65b577e: Add anonymous client telemetry, following the same header convention as the other Upstash SDKs: every API request carries `Upstash-Telemetry-Sdk`, `Upstash-Telemetry-Runtime`, and `Upstash-Telemetry-Platform` headers describing the SDK version, JS runtime, and deployment platform. No user data, request payloads, or identifiers are collected. Disable by setting the `UPSTASH_DISABLE_TELEMETRY` environment variable, or per client with the `enableTelemetry: false` config option (the only way to opt out on runtimes without `process.env`, such as Cloudflare Workers — which are now also detected as platform `cloudflare` via the `caches.default` global).

  The CLI appends its own identity (`@upstash/box-cli@<version>`) to the SDK telemetry chain, and `box --version` now reports the real package version (previously stuck at 0.1.0). Package versions embedded in the code are generated from package.json at build time.

- Updated dependencies [6fd19d5]
- Updated dependencies [65b577e]
  - @upstash/box@0.5.4

## 0.2.12

### Patch Changes

- 59ce633: introduce gpt-5.6 and sonnet 5
- Updated dependencies [59ce633]
  - @upstash/box@0.5.3

## 0.2.11

### Patch Changes

- b42b94b: add alpine versions of runtimes
- 0ca3415: Add Claude Fable 5 to Claude Code model options.
- Updated dependencies [b42b94b]
- Updated dependencies [0ca3415]
  - @upstash/box@0.5.2

## 0.2.10

### Patch Changes

- 3809cc7: revert claude-fable addition
- Updated dependencies [3809cc7]
  - @upstash/box@0.5.1

## 0.2.9

### Patch Changes

- Updated dependencies [4b1ee70]
  - @upstash/box@0.5.0

## 0.2.8

### Patch Changes

- 7c8c287: Add Claude Fable 5 to Claude Code model options.
- Updated dependencies [7c8c287]
  - @upstash/box@0.4.8

## 0.2.7

### Patch Changes

- 327e68d: add minimax m2.7
- Updated dependencies [c4df70f]
  - @upstash/box@0.4.7

## 0.2.6

### Patch Changes

- Updated dependencies [a277571]
  - @upstash/box@0.4.6

## 0.2.5

### Patch Changes

- 68895fc: Add Cursor Composer 2.5 model support.
- Updated dependencies [984fce8]
- Updated dependencies [68895fc]
  - @upstash/box@0.4.5

## 0.2.4

### Patch Changes

- 4b975d2: adds opus 4.7 and 4.8 and gpt 5.5
- Updated dependencies [4b975d2]
  - @upstash/box@0.4.4

## 0.2.3

### Patch Changes

- 023857c: Add Vercel AI Gateway model types and CLI model options.
- Updated dependencies [023857c]
  - @upstash/box@0.4.3

## 0.2.2

### Patch Changes

- Updated dependencies [078b177]
  - @upstash/box@0.4.2

## 0.2.1

### Patch Changes

- Updated dependencies [065290a]
  - @upstash/box@0.4.1

## 0.2.0

### Minor Changes

- 3128242: Add Cursor as a first-class agent harness with Cursor model constants and CLI model selection support.

### Patch Changes

- Updated dependencies [3128242]
  - @upstash/box@0.4.0

## 0.1.45

### Patch Changes

- Updated dependencies [af53beb]
  - @upstash/box@0.3.0

## 0.1.44

### Patch Changes

- 0d2e01a: fixed gpt-5.4 support
- Updated dependencies [0d2e01a]
  - @upstash/box@0.2.3

## 0.1.43

### Patch Changes

- Updated dependencies [8d98540]
  - @upstash/box@0.2.2

## 0.1.42

### Patch Changes

- fd85b64: adds GPT_5_4_Codex support
- Updated dependencies [fd85b64]
  - @upstash/box@0.2.1

## 0.1.41

### Patch Changes

- 04891f8: fix: make CLI self-contained so global install (`pnpm add -g`) works

  Move `@upstash/box` from `peerDependencies` to `dependencies` and add `zod` as a direct dependency. When installed globally via pnpm, peer dep resolution could pick up an older `zod` (e.g. `3.24.2`) from the shared global store, which lacks the `zod/v3` subpath that `zod-to-json-schema@^3.25.1` requires, causing `ERR_PACKAGE_PATH_NOT_EXPORTED` on startup.

- Updated dependencies [985b9bf]
  - @upstash/box@0.2.0

## 0.1.40

### Patch Changes

- 7b837a4: Add Claude Opus 4.7 model support to the SDK and CLI model lists.
- Updated dependencies [7b837a4]
  - @upstash/box@0.1.36

## 0.1.39

### Patch Changes

- ced40d1: adds env variable operations
- Updated dependencies [ced40d1]
  - @upstash/box@0.1.35

## 0.1.38

### Patch Changes

- Updated dependencies [2d6da63]
  - @upstash/box@0.1.34

## 0.1.37

### Patch Changes

- 29b09cb: deprecate provider, use harness and prefer string for models
- Updated dependencies [29b09cb]
  - @upstash/box@0.1.33

## 0.1.36

### Patch Changes

- Updated dependencies [b7ccab9]
  - @upstash/box@0.1.32

## 0.1.35

### Patch Changes

- Updated dependencies [7442dff]
- Updated dependencies [7442dff]
- Updated dependencies [7442dff]
- Updated dependencies [7442dff]
- Updated dependencies [7442dff]
  - @upstash/box@0.1.31

## 0.1.34

### Patch Changes

- Updated dependencies [e987ada]
- Updated dependencies [4223fe9]
- Updated dependencies [f246fd2]
  - @upstash/box@0.1.30

## 0.1.33

### Patch Changes

- Updated dependencies [31ecc2b]
- Updated dependencies [f6ace16]
- Updated dependencies [9a92f6d]
- Updated dependencies [637455e]
  - @upstash/box@0.1.29

## 0.1.32

### Patch Changes

- Updated dependencies [c213352]
- Updated dependencies [206e3cb]
  - @upstash/box@0.1.28

## 0.1.31

### Patch Changes

- 59f7e3d: add git config params and update endpoint
- Updated dependencies [59f7e3d]
- Updated dependencies [0479627]
- Updated dependencies [e9d0cf5]
  - @upstash/box@0.1.27

## 0.1.30

### Patch Changes

- Updated dependencies [38e14a5]
- Updated dependencies [b78402d]
  - @upstash/box@0.1.26

## 0.1.29

### Patch Changes

- Updated dependencies [8b75feb]
  - @upstash/box@0.1.25

## 0.1.28

### Patch Changes

- Updated dependencies [df176e3]
  - @upstash/box@0.1.24

## 0.1.27

### Patch Changes

- Updated dependencies [3ec02ee]
  - @upstash/box@0.1.23

## 0.1.26

### Patch Changes

- 1f0d9c2: Rename agent.runner to agent.provider with backwards compatibility
- Updated dependencies [1f0d9c2]
  - @upstash/box@0.1.22

## 0.1.25

### Patch Changes

- 4bd4972: update opencode models
- Updated dependencies [4bd4972]
  - @upstash/box@0.1.21

## 0.1.24

### Patch Changes

- Updated dependencies [4012522]
  - @upstash/box@0.1.20

## 0.1.23

### Patch Changes

- Updated dependencies [322acc5]
- Updated dependencies [322acc5]
  - @upstash/box@0.1.19

## 0.1.22

### Patch Changes

- Updated dependencies [0d496b6]
  - @upstash/box@0.1.18

## 0.1.21

### Patch Changes

- f77a087: make box peer dependency in cli
- 27db087: send agent instead of runner in API body and set \_isAgentConfigured in configureModel
- f77a087: add /model command with interactive picker and runner support
- Updated dependencies [27db087]
- Updated dependencies [f77a087]
- Updated dependencies [f77a087]
  - @upstash/box@0.1.17

## 0.1.20

### Patch Changes

- bbb71ce: unify Run API with StreamRun, typed chunks, and private internals
- Updated dependencies [bbb71ce]
  - @upstash/box@0.1.16

## 0.1.19

### Patch Changes

- Updated dependencies [2200960]
  - @upstash/box@0.1.15

## 0.1.18

### Patch Changes

- d46dd09: Remove client-side tilde expansion from cd() and fix \_getFolder() to return absolute paths when cwd is outside /workspace/home
- 597b5bf: handle Ctrl+C AbortError in REPL prompt gracefully
- ff4574e: add Tab autocomplete for file/directory names in CLI REPL
- b337178: add exec.stream and exec.streamCode for real-time streaming output. Use exec.stream in CLI
- Updated dependencies [d46dd09]
- Updated dependencies [b337178]
  - @upstash/box@0.1.14

## 0.1.17

### Patch Changes

- 8f80c1c: Add suggestion getter to BoxREPLClient, fix list files returning null in empty directories, remove /code
- Updated dependencies [8f80c1c]
  - @upstash/box@0.1.13

## 0.1.16

### Patch Changes

- 22c5937: remove logs from cd handler

## 0.1.15

### Patch Changes

- 387af1d: stop defaulting agent api key to UpstashKey when omitted
- 35bd038: add git/exec and git/checkout endpoints
- 35bd038: Add git commands status/commit/push
- ccbbce8: Add box.cd and /cd
- 8368191: REPL dual-mode (shell default, agent via /agent)
- Updated dependencies [3e8c5dc]
- Updated dependencies [387af1d]
- Updated dependencies [35bd038]
- Updated dependencies [ccbbce8]
- Updated dependencies [21b801d]
  - @upstash/box@0.1.12

## 0.1.14

### Patch Changes

- Updated dependencies [ac53303]
  - @upstash/box@0.1.11

## 0.1.13

### Patch Changes

- e26cebc: add interactive wizard for `box create`
- 952d208: Allow empty agent api key for Upstash managed key and add BoxApiKey options
- Updated dependencies [5eb899b]
- Updated dependencies [952d208]
  - @upstash/box@0.1.10

## 0.1.12

### Patch Changes

- 3b9aa5b: Change box.exec() as box.exec.command() and add box.exec.code() and /code
- Updated dependencies [d0fddcd]
- Updated dependencies [3b9aa5b]
  - @upstash/box@0.1.9

## 0.1.11

### Patch Changes

- 4503a09: Add /clear, /help commands and hiddenCommands option to REPL
- ea26326: Handle tool-call and todo events in CLI

## 0.1.10

### Patch Changes

- 680d410: Add snapshot command to cli
- Updated dependencies [5654ca2]
  - @upstash/box@0.1.8

## 0.1.9

### Patch Changes

- 2485b2d: set console url correctly in /console
- 9f002cd: Update types and define BoxREPLClient in cli
- Updated dependencies [9f002cd]
  - @upstash/box@0.1.7

## 0.1.8

### Patch Changes

- 117f493: Add /console command
- 13bbf2f: make result and cost of run sync
- 26accf7: Fix the issue with cursor moving to the end of the command previews in some terminals
- 9a4ad3e: Improve box.agent.stream response with Chunk type
- Updated dependencies [7f6be04]
- Updated dependencies [13bbf2f]
- Updated dependencies [9a4ad3e]
  - @upstash/box@0.1.6

## 0.1.7

### Patch Changes

- d13c34d: Change command suggestion colors
- Updated dependencies [d13c34d]
  - @upstash/box@0.1.5

## 0.1.6

### Patch Changes

- f268af0: Remove command suggestions in REPL after user submission

## 0.1.5

### Patch Changes

- 693c260: Improve UX with autocomplete, suggestions, text coloring, spinner when waiting. Restructured the project directory
- c50a151: Add BoxREPLClient to exports
- 554f000: color user input after submission
- Updated dependencies [24bdce1]
  - @upstash/box@0.1.4

## 0.1.4

### Patch Changes

- 42eab67: Add init-demo script
- Updated dependencies [5fce98f]
  - @upstash/box@0.1.3

## 0.1.3

### Patch Changes

- 51b0b98: Rename stop/start to pause/resume
- e7dcd4d: allow initializing boxes without models and update backend url
- Updated dependencies [51b0b98]
- Updated dependencies [e7dcd4d]
- Updated dependencies [9041916]
  - @upstash/box@0.1.2

## 0.1.2

### Patch Changes

- 713690c: use env variable UPSTASH_BOX_API_KEY instead of UPSTASH_BOX_TOKEN

## 0.1.1

### Patch Changes

- 310d227: Add header to list response
- Updated dependencies [310d227]
  - @upstash/box@0.1.1

## 0.1.0

### Minor Changes

- 4dfd200: Initalize SDK and CLI

### Patch Changes

- Updated dependencies [4dfd200]
  - @upstash/box@0.1.0
