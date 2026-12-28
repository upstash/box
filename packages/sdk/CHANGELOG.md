# @upstash/box

## 0.8.4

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

## 0.8.3

### Patch Changes

- dc8d3a0: Rename the Gemini harness to Antigravity, after the Google Antigravity CLI (`agy`) it runs. Use `Agent.Antigravity` (`antigravity`) and `AntigravityAgentOptions`; it still runs Gemini models (`GeminiModel`, `google/` IDs) with your Gemini API key, and `inferDefaultProvider` now maps `google/` models to `Agent.Antigravity`. `Agent.Gemini` and `GeminiAgentOptions` remain as deprecated aliases. The CLI takes `--agent-harness antigravity`, shows Antigravity in the `box create` wizard, and still accepts `gemini` as an alias.

## 0.8.2

### Patch Changes

- 3b4b24c: Add the Gemini harness (`Agent.Gemini`), which runs Google's Gemini models through the Antigravity CLI with your Google AI Studio (Gemini API) key. `GeminiModel` holds the `google/` model IDs (Gemini 4 Carbon, Neon and Hydrogen, Gemini 3.8, 3.7 and 3.6 Flash, and Gemini 3.1 Pro), `inferDefaultProvider` maps `google/` models to `Agent.Gemini`, and `GeminiAgentOptions` types the `effort` run option. The CLI accepts `--agent-harness gemini`, lists the Gemini models in `box create`, and maps `--effort` to the Gemini levels (`low`, `medium`, `high`, `xhigh`, `max`).

## 0.8.1

### Patch Changes

- 87f2c45: Check sooner whether a new box or snapshot is ready. `Box.create`, `Box.fromSnapshot` and `box.snapshot` waited a fixed 2 seconds between status checks; the first check now comes after 100 ms and the wait grows to 2 seconds.

## 0.8.0

### Minor Changes

- 3e845e1: Upstash no longer provides model API keys for agents. Agent runs use the key set on the box, or else the key saved on your account; a run with neither fails with `agent API key is required`.
  - `BoxApiKey.UpstashKey` is deprecated. The server treats it like an omitted key. Use `BoxApiKey.StoredKey` or pass your own key.
  - `use_managed_key` on box data is deprecated and is always false.
  - CLI: the create wizard drops the "Upstash-managed" option.

### Patch Changes

- f459f66: Add Claude Fable 5.2 model constants: `ClaudeCode.Fable_5_2`, `OpenRouterModel.Claude_Fable_5_2`, `VercelModel.Claude_Fable_5_2`, `OpenCodeModel.Claude_Fable_5_2` and `OpenCodeModel.Zen_Claude_Fable_5_2`, and list them in the CLI model picker.
- 170dd8b: Include TypeScript source and documentation in the npm package.

## 0.7.10

### Patch Changes

- 19ff023: Add Claude Sonnet 5.5 and Claude Haiku 5.5 model constants and CLI options for
  Claude Code, OpenRouter, Vercel AI Gateway, OpenCode/Zen, and Cursor.
- e2d6d7a: Claude Code on Neon AI Gateway: the Claude Code harness accepts the Neon Claude
  models (`NeonClaudeModel`, e.g. `NeonModel.Claude_Opus_5_5`), which Neon serves on
  its Anthropic Messages API, and the CLI picker lists them under Claude Code. The
  default harness inferred for `neon/claude-*` stays OpenCode.

## 0.7.9

### Patch Changes

- e636b20: Neon AI Gateway: GPT-5.4 and newer (GPT-6 Astra, GPT-5.6 Sol/Terra/Luna, GPT-5.5,
  GPT-5.4/Mini/Nano) are offered for Codex only. Neon refuses tool calls with reasoning
  for these models on chat completions, which OpenCode needs; Codex uses the Responses
  API. The CLI picker no longer lists them under OpenCode.

## 0.7.8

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

## 0.7.7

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

## 0.7.6

### Patch Changes

- 1a09289: Add Claude Opus 5.5 model constants and CLI options for Claude Code, OpenRouter,
  Vercel AI Gateway, OpenCode/Zen, and Cursor.
- 1a09289: Add GPT-6 Sol and GPT-6 Luna model constants and CLI options for Codex,
  OpenRouter, and OpenCode/Zen.
- 8fed971: Reject an empty id list in `Box.delete` and `Box.deleteSnapshots` instead of deleting everything.

  `Box.delete({ boxIds: [] })` sent `{"ids": []}`, and the API read an empty list as "no filter", so it deleted every box on the account. A script that computed its id list and came up empty wiped the account instead of doing nothing. `Box.deleteSnapshots({ snapshotIds: [] })` had the same shape.

  Both now throw a `BoxError` before any request is made when the list is empty or contains a blank id. `EphemeralBox.delete` and `EphemeralBox.deleteSnapshots` are the same functions, so they are covered too.

  Calling `Box.deleteSnapshots()` with no `snapshotIds` still deletes every snapshot, as documented. It now says so explicitly by sending `?all=true`, so the API no longer has to infer "everything" from a missing list.

- 1a09289: Fix Vercel AI Gateway Grok model identifiers: the gateway moved xAI models from
  the `xai/` to the `spacexai/` namespace, so `VercelModel.Grok_*` now resolve
  again. Add `VercelModel.Grok_4_7`, `GPT_6_Sol`, `GPT_6_Luna`, and
  `Gemini_3_8_Flash`, with matching CLI picker options.

## 0.7.5

### Patch Changes

- 063b99b: Stop retrying a run that was aborted, and always clear its timeout.

  `maxRetries` previously retried on any failure, including the abort raised by cancelling a run
  or by hitting its `timeout`. A cancelled run therefore started a second run that kept working and
  kept billing, invisible to the caller that had just cancelled. An abort now propagates immediately;
  ordinary transient failures still retry.

  A timeout that fires once the response stream is already open is reported as a `BoxError` rather
  than the underlying abort, which hid it from the retry check. `BoxError` now carries that abort as
  its `cause`, and the check follows the cause chain. `BoxError` takes an optional `cause` for this;
  nothing else about it changes.

  The run timeout handle is also cleared once the request settles, and is unref'd while it waits, so
  a completed run no longer holds the process open for the remainder of a long timeout.

  Cancelling a run no longer reports itself as a timeout. Both the run and the stream paths now
  track whether their own timeout fired, so `Run.cancel()` rejects with the underlying abort while a
  real timeout still rejects with "Run timed out" / "Stream timed out". The stream path also clears
  its timeout when the stream settles, which it previously never did.

  A rejection that is not an `Error` (browsers abort with a `DOMException`, which is not an `Error`
  there) is wrapped in an `Error` that keeps the original `name` and `message`, so callers can always
  read a `stack`. `agent.stream()` now does this too, both when setup fails and when the stream
  aborts mid-flight, matching `agent.run()`.

  Ending a stream early no longer emits an unhandled promise rejection. The internal
  `reader.cancel()` rejects rather than throws once the stream has errored, and that rejection was
  not being observed.

## 0.7.4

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

## 0.7.3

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

## 0.7.2

### Patch Changes

- 7cbc6f2: Fix a lost exit status in `exec.stream()`, and three things in the git namespace that made it unusable from a caller's point of view.
  - `exec.stream()` could end without an `exit` chunk. The `event: exit` marker and its `data:` payload can arrive in separate network reads; the parser matched a half-arrived line and returned, ending the stream with no exit status at all. A caller had no way to tell whether the command succeeded, and about one run in thirty of a short command was affected. The payload is now waited for.
  - `git.updateConfig()` sent its request to `/v2/box/{id}/git-config`, which the coordinator does not serve. The identity endpoint is `/v2/box/{id}/config/git`, so every call returned 404 and no git identity was ever set through the SDK.
  - `git.exec()` results now carry `exit_code`. The API has always returned it; the type omitted it, so callers could not tell a failed git command (for example exit 128 when the folder is not a repository) from a successful one.
  - `git.clone()` accepts `folder`, naming the directory the repository is cloned into. Unlike every other git operation, where the folder is an existing directory derived from `cd()`, clone's folder is the destination and does not exist yet, so it could not be expressed at all: `cd()` fails on a directory the clone is about to create.

## 0.7.1

### Patch Changes

- b840209: Add `box.exec.session()` — a live, interactive command session over a WebSocket.

  Unlike `exec.command` / `exec.stream`, which run a command and hand back its
  result, a session returns a handle to a _running_ process:
  - `argv` runs a program directly (no shell); `cmd` runs one via `bash -lc`.
  - `write()` sends stdin, `endStdin()` closes it so a command reading to EOF can
    finish, and `onStdout` / `onStderr` receive output as it arrives (separate
    streams unless `tty` is set).
  - `tty` allocates a real PTY sized by `rows`/`cols`, with `resize()` for later
    changes — enough for interactive programs and terminal UIs.
  - `kill(signal)` sends an allowlisted signal; `terminate(graceMs)` asks the
    server for SIGTERM then SIGKILL after the grace.
  - `wait()` resolves with the exit code; `close()` hangs up, which also stops the
    process.

  Node-only: authentication uses a request header, which browsers cannot set on a
  WebSocket handshake. `ws` moves from a dev dependency to a runtime dependency;
  the public types stay free of `@types/ws`.

- cc370f8: Add filesystem metadata operations to `box.files`:
  - `stat(path, { follow })` — type (file/directory/symlink/other), size, mtime,
    inode, and an opaque `version` token for optimistic-concurrency guards.
    Defaults to lstat; `follow: true` dereferences a final symlink.
  - `mkdir(path, { parents })`, `rename(from, to)`, `remove(path, { recursive })`.
  - `read(path, { offset, length })` — bounded byte-range read, so a large file can
    be sliced instead of pulled whole.

## 0.7.0

### Minor Changes

- b91e466: feat: replay a resolved browser action with `tab.act(action)` (no LLM, no key)

  `observe()` now returns each element's suggested `method` and `arguments`
  alongside `selector`, and `act()` accepts a pre-resolved action
  (`BrowserObserveElement` or `BrowserActAction`) in addition to a natural-language
  string. Passing an action replays it deterministically: no LLM call, no tokens,
  and no model provider key required. Resolve a step once with `observe()`, cache
  the returned action, and replay it across pages or runs. A new `BrowserAction`
  type (`BrowserObserveElement | BrowserActAction`) is exported.

- b91e466: **Breaking:** remove `tab.run()` (the autonomous multi-step browser agent) and the `BrowserRunOptions` / `BrowserRunResult` / `BrowserRunStep` types.

  Stagehand v4 removed the underlying agent primitive, so the DOM-aware browser now exposes `observe`, `act`, and `extract` only. For multi-step goals, drive `act` / `observe` from your own loop (replay a resolved step with `act(action)` for no-LLM, no-key execution), or connect over CDP with Playwright / Puppeteer.

### Patch Changes

- 677ca08: Add `box.browser.recordings.download(recordingId, { path? })` to save a
  recording's video to a local file (streamed to disk, parent directories
  created as needed) and expose `mp4SizeBytes` on recording metadata.
  Recordings are downloaded as MP4; recordings captured before MP4 support
  (or whose remux failed) download as raw MPEG-TS with a `.ts` extension.
- e81759e: fix: send git userName/userEmail in Box.fromSnapshot

  `Box.fromSnapshot` forwarded only `git.token` and silently dropped
  `git.userName` and `git.userEmail`, so boxes restored from a snapshot fell
  back to the server's default git identity (`Upstash Box <box@upstash.com>`)
  even when the caller configured one. The from-snapshot endpoint already
  accepts `git_user_name`/`git_user_email`; the SDK now sends them like
  `Box.create` does.

## 0.6.3

### Patch Changes

- a419844: adds depth option to git.clone for shallow clones

## 0.6.2

### Patch Changes

- 7fda346: Add Claude Opus 5 model constants and CLI options for Claude Code, OpenRouter,
  Vercel AI Gateway, OpenCode/Zen, and Cursor.

## 0.6.1

### Patch Changes

- b55d832: adds update schedule endpoint

## 0.6.0

### Minor Changes

- 3890689: Add the browser API: create boxes with `browser: true` and drive a headless Chromium via `box.browser` — tab lifecycle (`tab.create` with lifecycle-aware navigation, `listTabs`, `getTab`, `close`), page operations (`goto`, `content`, options-based `screenshot` with full-page capture), AI operations (`extract`/`observe`/`act`/`run` with Zod 3/4 schema-validated structured output), authenticated `cdpUrl()`/`liveViewUrl()` endpoints, and session recordings (`recordings.start/stop/list/get` with auto-paginated listing and HLS playback URLs).

## 0.5.5

### Patch Changes

- 2402c3f: Fix `exec.command()` and `exec.code()` discarding stdout whenever the process wrote anything to stderr. Previously `run.result` returned stderr instead of stdout even on exit code 0, so a successful command that emitted a single warning (apt, git, bun, and most CLIs routinely do) lost its entire stdout. `run.result` is now stdout on success and stderr (falling back to stdout) on failure, and `Run` exposes new `stdout` and `stderr` getters with the raw streams.

  Behavioral change on the success path: if a command exits 0 and writes only to stderr, `run.result` is now `""` instead of the stderr text — read `run.stderr` for it.

## 0.5.4

### Patch Changes

- 6fd19d5: Add box labels: `labels` on create (`Box.create`, `Box.fromSnapshot`, `EphemeralBox.create`, `EphemeralBox.fromSnapshot`), a `label` filter on `Box.list`, `labels` on `BoxData`, and a `box.labels` namespace (`add`, `remove`, `list`) to manage labels on a running box.
- 65b577e: Add anonymous client telemetry, following the same header convention as the other Upstash SDKs: every API request carries `Upstash-Telemetry-Sdk`, `Upstash-Telemetry-Runtime`, and `Upstash-Telemetry-Platform` headers describing the SDK version, JS runtime, and deployment platform. No user data, request payloads, or identifiers are collected. Disable by setting the `UPSTASH_DISABLE_TELEMETRY` environment variable, or per client with the `enableTelemetry: false` config option (the only way to opt out on runtimes without `process.env`, such as Cloudflare Workers — which are now also detected as platform `cloudflare` via the `caches.default` global).

  The CLI appends its own identity (`@upstash/box-cli@<version>`) to the SDK telemetry chain, and `box --version` now reports the real package version (previously stuck at 0.1.0). Package versions embedded in the code are generated from package.json at build time.

## 0.5.3

### Patch Changes

- 59ce633: introduce gpt-5.6 and sonnet 5

## 0.5.2

### Patch Changes

- b42b94b: add alpine versions of runtimes
- 0ca3415: Add Claude Fable 5 to Claude Code model options.

## 0.5.1

### Patch Changes

- 3809cc7: revert claude-fable addition

## 0.5.0

### Minor Changes

- 4b1ee70: Expose cached input tokens in run usage. `run.cost` now includes `cachedInputTokens` (prompt-cache hits, billed at a discounted rate), the streaming `finish` chunk's `usage` carries `cachedInputTokens`, and `RunMetadata`/`BoxRunData` include the backend's `cached_input_tokens` field.

## 0.4.8

### Patch Changes

- 7c8c287: Add Claude Fable 5 to Claude Code model options.

## 0.4.7

### Patch Changes

- c4df70f: remove unsupported minimax model

## 0.4.6

### Patch Changes

- a277571: update outdated models

## 0.4.5

### Patch Changes

- 984fce8: adds multiple snapshot deletion
- 68895fc: Add Cursor Composer 2.5 model support.

## 0.4.4

### Patch Changes

- 4b975d2: adds opus 4.7 and 4.8 and gpt 5.5

## 0.4.3

### Patch Changes

- 023857c: Add Vercel AI Gateway model types and CLI model options.

## 0.4.2

### Patch Changes

- 078b177: populates totalCost on prompt execution

## 0.4.1

### Patch Changes

- 065290a: Add SDK support for custom Box agent harnesses.

## 0.4.0

### Minor Changes

- 3128242: Add Cursor as a first-class agent harness with Cursor model constants and CLI model selection support.

## 0.3.0

### Minor Changes

- af53beb: add toolCallId and first class tool result event to streaming chunks #122

## 0.2.3

### Patch Changes

- 0d2e01a: fixed gpt-5.4 support

## 0.2.2

### Patch Changes

- 8d98540: replace publicUrl with publicURL

## 0.2.1

### Patch Changes

- fd85b64: adds GPT_5_4_Codex support

## 0.2.0

### Minor Changes

- 985b9bf: Rename preview URL API to public URL, and support `keepAlive`/`initCommand` in `Box.fromSnapshot()`.
  - Added `box.getPublicUrl()`, `box.listPublicUrls()`, `box.deletePublicUrl()` and a new `PublicUrl` type.
  - `box.getPreviewUrl()`, `box.listPreviews()`, `box.deletePreview()`, and the `Preview` type are now `@deprecated` aliases that delegate to the new names and will be removed in a future major. Existing code continues to work unchanged.
  - `Box.fromSnapshot()` now accepts `keepAlive` and `initCommand` (previously threw `"Keep-alive boxes from snapshot are not supported yet"`).
  - Docs: corrected API key prefix from `abx_` to `box_` and added an SSH section.

## 0.1.36

### Patch Changes

- 7b837a4: Add Claude Opus 4.7 model support to the SDK and CLI model lists.

## 0.1.35

### Patch Changes

- ced40d1: adds env variable operations

## 0.1.34

### Patch Changes

- 2d6da63: adds keepAlive and initCommand

## 0.1.33

### Patch Changes

- 29b09cb: deprecate provider, use harness and prefer string for models

## 0.1.32

### Patch Changes

- b7ccab9: add timeout and agent options to schedule API

## 0.1.31

### Patch Changes

- 7442dff: Add type-safe options to RunOptions and StreamOptions for passing SDK-specific options to Claude Code, Codex, and OpenCode agents
- 7442dff: Add configurable box sizes (small, medium, large) to Box.create() and Box.fromSnapshot()
- 7442dff: Add Box.delete() static method for bulk box deletion
- 7442dff: Add multi-modal prompt files support for run and stream (file paths as multipart, base64 as JSON)
- 7442dff: Add box.skills namespace for managing platform skills (add, remove, list)

## 0.1.30

### Patch Changes

- e987ada: Remove fork method
- 4223fe9: add attachHeaders option for secret header injection on outbound requests
- f246fd2: Fix the issue with agent not working after restoring from snapshot

## 0.1.29

### Patch Changes

- 31ecc2b: Add `box.schedule` namespace with `exec`, `agent`, `list`, `get`, and `delete` methods for creating and managing recurring cron-based tasks on a box.
- f6ace16: Add networkPolicy options to boxes
- 9a92f6d: Add name option to box create and fromSnapshot
- 637455e: remove onChunk from agent.stream

## 0.1.28

### Patch Changes

- c213352: add base64 encoding option to files.read
- 206e3cb: add env option to EphemeralBox.create and fromSnapshot

## 0.1.27

### Patch Changes

- 59f7e3d: add git config params and update endpoint
- 0479627: move preview methods to top-level instead of namespace
- e9d0cf5: add fromSnapshot and snapshot methods to EphemeralBox

## 0.1.26

### Patch Changes

- 38e14a5: Add preview APIs to Box SDK
- b78402d: add EphemeralBox class and related tests for lightweight, short-lived boxes

## 0.1.25

### Patch Changes

- 8b75feb: move sending webhook to backend

## 0.1.24

### Patch Changes

- df176e3: Update files.upload and add encoding option to files.write

## 0.1.23

### Patch Changes

- 3ec02ee: Add fork method

## 0.1.22

### Patch Changes

- 1f0d9c2: Rename agent.runner to agent.provider with backwards compatibility

## 0.1.21

### Patch Changes

- 4bd4972: update opencode models

## 0.1.20

### Patch Changes

- 4012522: remove deepseek model

## 0.1.19

### Patch Changes

- 322acc5: Add more models to opencode
- 322acc5: make runner required

## 0.1.18

### Patch Changes

- 0d496b6: rerelease

## 0.1.17

### Patch Changes

- 27db087: send agent instead of runner in API body and set \_isAgentConfigured in configureModel
- f77a087: add /model command with interactive picker and runner support
- f77a087: Add new enums (Agent, OpenRouterModel, OpenCodeModel) and update types with agent

## 0.1.16

### Patch Changes

- bbb71ce: unify Run API with StreamRun, typed chunks, and private internals

## 0.1.15

### Patch Changes

- 2200960: send box.cd with \_request instead of exec.command

## 0.1.14

### Patch Changes

- d46dd09: Remove client-side tilde expansion from cd() and fix \_getFolder() to return absolute paths when cwd is outside /workspace/home
- b337178: add exec.stream and exec.streamCode for real-time streaming output. Use exec.stream in CLI

## 0.1.13

### Patch Changes

- 8f80c1c: Add suggestion getter to BoxREPLClient, fix list files returning null in empty directories, remove /code

## 0.1.12

### Patch Changes

- 3e8c5dc: Add args option to MCP initialization
- 387af1d: stop defaulting agent api key to UpstashKey when omitted
- 35bd038: add git/exec and git/checkout endpoints
- ccbbce8: Add box.cd and /cd
- 21b801d: Arange mcpServers option when creating a box. Split integration tests and enable integration test wf

## 0.1.11

### Patch Changes

- ac53303: make zod peer dependency

## 0.1.10

### Patch Changes

- 5eb899b: use server side json schema for structured output
- 952d208: Allow empty agent api key for Upstash managed key and add BoxApiKey options

## 0.1.9

### Patch Changes

- d0fddcd: Improve BoxData type
- 3b9aa5b: Change box.exec() as box.exec.command() and add box.exec.code() and /code

## 0.1.8

### Patch Changes

- 5654ca2: Dynamically import node:fs/promises and node:path so that the SDK can be used in a browser

## 0.1.7

### Patch Changes

- 9f002cd: Update types and define BoxREPLClient in cli

## 0.1.6

### Patch Changes

- 7f6be04: rm onStream from box.agent.run
- 13bbf2f: make result and cost of run sync
- 9a4ad3e: Improve box.agent.stream response with Chunk type

## 0.1.5

### Patch Changes

- d13c34d: use prod backend

## 0.1.4

### Patch Changes

- 24bdce1: allow BoxConfig.agent.apiKey to be undefined and verify in runtime

## 0.1.3

### Patch Changes

- 5fce98f: Make box status type safe

## 0.1.2

### Patch Changes

- 51b0b98: Rename stop/start to pause/resume
- e7dcd4d: allow initializing boxes without models and update backend url
- 9041916: use error as run result if it's set to fix the issue with nothing being returned when the command fails

## 0.1.1

### Patch Changes

- 310d227: Bump version to trigger release workflow

## 0.1.0

### Minor Changes

- 4dfd200: Initalize SDK and CLI
