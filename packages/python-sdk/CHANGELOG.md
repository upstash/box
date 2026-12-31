# Changelog

All notable changes to `upstash-box` (Python) are documented here.

## Unreleased

- ``exec.stream`` and ``exec.stream_code`` report the real exit code when the
  exit event reaches the client in more than one network read. They reported
  exit code 0, so a failed command looked like it had succeeded. Errors sent in
  the stream keep their message in the same case instead of becoming "Stream
  error", and the output received before an error is no longer dropped.

- Remove models their providers no longer serve. Every run on them already
  failed: ``ClaudeCode.SONNET_4`` and ``SONNET_4_5`` (retired by Anthropic on
  2026-06-15 and 2026-11-30), ``OpenRouterModel.CLAUDE_SONNET_4``,
  ``DEEPSEEK_R1``, ``GEMINI_2_5_PRO``, ``GEMINI_2_5_FLASH``, ``O3`` and
  ``O4_MINI`` ("no longer available on OpenRouter"), and
  ``VercelModel.GROK_BUILD_0_1`` (not found on the gateway). Examples and
  integration tests now use ``ClaudeCode.SONNET_5_5``.
- ``ClaudeCode.OPUS_4_5`` is deprecated: Anthropic retires it on 2027-01-22.

- Add Claude Opus 5.6 and Claude Sonnet 5.6 to `ClaudeCode`, `OpenRouterModel`,
  `VercelModel`, `NeonModel`, `OpenCodeModel` (Anthropic and Zen) and
  `CursorModel`. ``neon/claude-sonnet-5-6`` defaults to Claude Code.
- Add GPT-6.3 Astra, GPT-6.2 Astra and GPT-6.2 Sol to `OpenAICodex`,
  `OpenRouterModel`, `VercelModel` and `OpenCodeModel`, and GPT-6.1 Terra to
  `OpenAICodex`, `OpenRouterModel` and `VercelModel`.
- Add Gemini 4 Neon, Carbon and Hydrogen to `OpenRouterModel`, `VercelModel`
  and `OpenCodeModel` (Zen), and Kimi K3.1 Pro to `OpenCodeModel` (Zen).

## 0.4.3

- Rename the Gemini harness to Antigravity, after the Google Antigravity CLI
  (``agy``) it runs: use ``Agent.ANTIGRAVITY`` (``"antigravity"``) and
  ``AntigravityAgentOptions``. It still runs Gemini models (``GeminiModel``,
  ``google/`` IDs) with your Gemini API key, and ``infer_default_provider`` now
  maps ``google/`` models to ``Agent.ANTIGRAVITY``. ``Agent.GEMINI`` and
  ``GeminiAgentOptions`` remain as deprecated aliases. Mirrors `@upstash/box`.

## 0.4.2

- Add the Gemini harness (``Agent.GEMINI``), which runs Google's Gemini models
  through the Antigravity CLI with your Google AI Studio (Gemini API) key.
  ``GeminiModel`` holds the ``google/`` model IDs (Gemini 4 Carbon, Neon and
  Hydrogen, Gemini 3.8, 3.7 and 3.6 Flash, and Gemini 3.1 Pro),
  ``infer_default_provider`` maps ``google/`` models to ``Agent.GEMINI``, and
  ``GeminiAgentOptions`` types the ``effort`` run option. Mirrors `@upstash/box`.

## 0.4.1

- Check sooner whether a new box or snapshot is ready. ``create``,
  ``from_snapshot`` and ``snapshot`` waited a fixed 2 seconds between status
  checks; the first check now comes after 100 ms and the wait grows to 2
  seconds.
- Upstash no longer provides model API keys for agents. Agent runs use the key
  set on the box, or else the key saved on your account; a run with neither
  fails with ``agent API key is required``. ``BoxApiKey.UPSTASH_KEY`` is
  deprecated (the server treats it like an omitted key); use
  ``BoxApiKey.STORED_KEY`` or pass your own key. ``BoxData.use_managed_key`` is
  deprecated and always false.
- Neon AI Gateway: document that the Claude Code harness runs the ``CLAUDE_*``
  ``NeonModel`` values (Neon's Anthropic Messages API). The default harness from
  ``infer_default_provider`` for ``neon/claude-*`` stays OpenCode.
- Add Claude Sonnet 5.5 and Claude Haiku 5.5 model constants for Claude Code,
  OpenRouter, Vercel AI Gateway, OpenCode/Zen, and Cursor, mirroring `@upstash/box`.
- Add Claude Fable 5.2 model constants for Claude Code, OpenRouter, Vercel AI
  Gateway, and OpenCode/Zen, mirroring `@upstash/box`.

## 0.4.0

- **Breaking:** `git.exec()` returns a `GitExecResult` with `output` and
  `exit_code` instead of the output string, matching `@upstash/box`. git's exit
  code was previously dropped, so a failing command looked like a success.
  Read `result.output` where you used the string.
- `list_public_urls()` returns `PublicURLListItem` entries with `id`, `port`,
  `url`, `created_at`, `basic_auth`, and `bearer_token`, instead of `PublicURL`
  objects whose list fields were untyped.
- Fix the `timeout` on `agent.run()` and `agent.stream()` being applied per
  socket read, so a run that kept streaming never timed out. It is now a total
  limit for the run, as in the JS SDK, and raises `BoxError("Run timed out")` or
  `BoxError("Stream timed out")` with the run's status set to `cancelled`. The
  limit covers opening the response, and a stream iterated after its deadline
  never submits the run.
- Fix `max_retries` retrying a run that timed out, which started a second
  billed run while the first could still be running. Timed-out and cancelled
  runs are no longer retried. A transport timeout now raises `BoxError` instead
  of a raw `httpx` exception. Without a run `timeout`, a read or write timeout
  raises a non-retryable `BoxError("Request timeout")`, because the run may
  already be executing; connect timeouts are still retried.
- Fix `StreamRun.cancel()` leaving the stream running and the status flipping
  back to `completed` when the stream ended. Cancel now closes the stream
  locally, the next iteration raises `BoxError("Run cancelled")`, and the status
  stays `cancelled`. Cancelling a stream before its first iteration never
  submits the run.
- `timeout=0` on `agent.run()` / `agent.stream()` means no timeout at all, as
  in the JS SDK, including no httpx request timeout. It previously made the
  request time out immediately. Omitting `timeout` keeps the box's default.
- `Tab.act()` accepts a pre-resolved action as a plain dict, as well as the
  `BrowserObserveElement` and `BrowserActAction` models.
- Type the remaining `BoxData` fields from the API (`customer_id`,
  `total_prompts`, `total_input_tokens`, `total_output_tokens`, `total_cpu_ns`,
  `total_compute_cost_usd`, `total_token_cost_usd`, `use_managed_key`,
  `last_activity_at`, `agent_id`, `clone_repo`).
- Export `GitExecResult`, `PublicURLListItem`, `WebhookPayload`,
  `CustomHarnessHandler`, `LabelsNamespace`, and `AsyncLabelsNamespace`.
- Document that Neon GPT-5.4 and newer (`GPT_6_ASTRA`, `GPT_5_6_*`, `GPT_5_5`,
  `GPT_5_4*`) run on Codex only: Neon refuses tool calls with reasoning for them
  on chat completions, which OpenCode needs.
- Add `NeonModel` (Neon AI Gateway, `neon/<neon-short-id>`). `infer_default_provider`
  routes `neon/gpt-*` to Codex, except `neon/gpt-oss-*`, and every other Neon model
  (GPT OSS, Claude, Gemini, Llama, Qwen, Kimi, GLM, Grok) to OpenCode.
  Neon's ``CLAUDE_*`` models run on OpenCode only (chat completions); Box does
  not run Claude Code with Neon. Neon credentials (token + branch base URL)
  must be stored via the console or agent-credentials API.
- Add GPT-6.1 Sol to `OpenAICodex`, `OpenRouterModel`, `VercelModel`, and
  `OpenCodeModel`.
- Init commands now work on every box, not only keep-alive ones. `create(init_command=...)`
  no longer requires `keep_alive=True`, and `get_init_command()`, `set_init_command()`
  and `delete_init_command()` no longer raise on a non-keep-alive box.
- Add Claude Opus 5.5 model constants for Claude Code, OpenRouter, Vercel AI
  Gateway, OpenCode/Zen, and Cursor, mirroring `@upstash/box`.
- Fix Vercel AI Gateway Grok identifiers: the gateway moved xAI models from the
  `xai/` to the `spacexai/` namespace, so `VercelModel.GROK_*` now resolve again.
  Add `VercelModel.GROK_4_7`, `GPT_6_SOL`, `GPT_6_LUNA`, and `GEMINI_3_8_FLASH`.
- Add GPT-6 Sol and GPT-6 Luna to `OpenAICodex`, `OpenRouterModel`, and
  `OpenCodeModel`.
- Fix `delete_boxes(box_ids=[])` deleting every box on the account. The API read
  an empty id list as "no filter". `delete_boxes` and `delete_snapshots` now raise
  `BoxError` before any request is made when the list is empty or contains a
  blank id.
- `delete_snapshots()` with no `snapshot_ids` still deletes every snapshot, and
  now says so explicitly by sending `?all=true`.
- Add `git.create_issue()`, which opens a GitHub issue from a box.
- Add `attach` to `git.create_pr()` and `git.create_issue()`. It takes image or
  video files, relative to the working directory, and uploads them to the new
  item. Alt text for an image is written as `shot.png#alt text`; a video cannot
  take alt text.
- Add `warning` to `PullRequest` and the new `Issue` model. It is set when `gh`
  exits non-zero but still returns a URL, which means the item exists while an
  attachment is missing, or the pull request was already open.
- Fix `git.update_config()` sending its request to `/v2/box/{id}/git-config`,
  which the coordinator does not serve. The identity endpoint is
  `/v2/box/{id}/config/git`, so every call returned 404 and no git identity was
  ever set through the SDK.
- Add `folder` to `git.clone()`, naming the directory the repository is cloned
  into. Unlike every other git operation, where the folder is an existing
  directory derived from `cd()`, clone's folder is the destination and does not
  exist yet, so it could not be expressed at all.

## 0.3.0

- `exec.session(...)` — live command sessions over a WebSocket, matching
  `@upstash/box`. Returns a handle once the process is running, with `pid`,
  `exec_id`, `write`, `end_stdin`, `resize`, `kill`, `terminate`, `wait`, and
  `close`. Pass `argv` to run a program without a shell or `cmd` to go through
  `bash -lc`, `tty=True` for a PTY (with `rows`/`cols`), plus `cwd` and `env`
  overlays. `on_stdout`/`on_stderr` receive `bytes` as they arrive. The handle
  owns the process: closing it, or losing the connection, kills the command.
  Available on both clients and usable as a context manager.
- Adds a `websockets>=13` dependency, imported lazily so it only loads when a
  session is opened.
- `files.stat(path, follow=...)`, `files.mkdir(path, parents=...)`,
  `files.rename(from_path, to_path)`, and `files.remove(path, recursive=...)` —
  filesystem metadata and mutation operations. `stat` returns the entry type
  (`file`/`directory`/`symlink`/`other`), size, mtime, inode, and an opaque
  `version` token for optimistic-concurrency guards; it defaults to lstat, so a
  symlink is reported as one unless `follow=True`.
- `files.read(path, offset=..., length=...)` — bounded byte-range read. Passing
  `length` selects the range (an explicit `length=0` reads zero bytes); the
  server rejects a length above 8 MiB. Mirrors `@upstash/box`.

- **Removed** `tab.run()` (the autonomous multi-step browser agent) and the
  `BrowserRunResult` / `BrowserRunStep` types. Stagehand v4 removed the agent
  primitive, so the browser exposes `observe` / `act` / `extract` only. For
  multi-step goals, drive `act` / `observe` from your own loop (replay a
  resolved step with `act(action)`), or drive Playwright / Puppeteer over CDP.
  Mirrors `@upstash/box`.
- `tab.act(action)` — replay a pre-resolved action from `observe()`
  deterministically, with no LLM call, no tokens, and no model provider key
  required (pass a `BrowserObserveElement` or `BrowserActAction` instead of a
  string; `model` is ignored in that form). `BrowserObserveElement` now also
  carries `method` and `arguments`. Mirrors `act(action)` in `@upstash/box`.
- `browser.recordings.download(recording_id, path=...)` — save a recording's
  video to a local file (streamed to disk, parent directories created as
  needed) and return the path written. Recordings download as MP4; recordings
  captured before MP4 support (or whose remux failed) download as raw MPEG-TS
  with a `.ts` extension. Adds `mp4_size_bytes` to `BrowserRecording`.
  Mirrors `recordings.download` in `@upstash/box`.
- `git.clone(depth=...)` — shallow clone support (`git clone --depth N`).
  `depth=1` fetches only the latest commit; omitting it keeps the current
  full-clone behavior. Mirrors `depth` in `@upstash/box` `git.clone`.
- Add Claude Opus 5 model constants for Claude Code, OpenRouter, Vercel AI
  Gateway, OpenCode/Zen, and Cursor, mirroring `@upstash/box`.
- `schedule.update(id, ...)` — partial schedule updates (PATCH). Omitted
  arguments keep their current value; explicitly empty values (`""` / `[]` /
  `{}`) clear the field, and `options=None` clears agent options. The
  schedule's type cannot be changed. Mirrors `schedule.update` in
  `@upstash/box`.
- `BoxData.browser` — surface the API's `browser` flag on box responses
  (create / get / list), matching `@upstash/box`.

## 0.2.0

- Browser API: create boxes with `browser=True` and drive a headless Chromium
  via `box.browser` — tab lifecycle (`tab.create` / `list_tabs` / `get_tab` /
  `close`), page ops (`goto`, `content`, `screenshot` with `full_page` and
  base64 encoding), AI ops (`extract` / `observe` / `act` / `run` with
  Pydantic-validated structured output), authenticated `cdp_url()` /
  `live_view_url()`, and session recordings (`recordings.start/stop/list/get`
  with HLS `playlist_url`). Mirrors `@upstash/box` BOX-186, including the
  auto-paginating recordings list, the stale-handle stop guard, and
  `expires_at` normalized to epoch ms.
- `browser=True` is also forwarded by `from_snapshot` (shared create body).

## 0.1.4

- Fix `exec.command()` and `exec.code()` discarding stdout whenever the process
  wrote anything to stderr: `run.result` returned stderr instead of stdout even
  on exit code 0, so a successful command that emitted a single warning lost its
  entire stdout. `run.result` is now stdout on success and stderr (falling back
  to stdout) on failure. Mirrors `@upstash/box` 0.5.5.
- Behavioral change on the success path: if a command exits 0 and writes only to
  stderr, `run.result` is now `""` instead of the stderr text — read
  `run.stderr` for it.
- Add `run.stdout` and `run.stderr` properties exposing the raw output streams
  of command and code runs.

## 0.1.3

- Add box labels: `labels` on `Box.create` / `Box.from_snapshot` /
  `EphemeralBox.create` / `EphemeralBox.from_snapshot`, a `label` filter on
  `Box.list`, `labels` on `BoxData`, and a `box.labels` namespace
  (`add` / `remove` / `list`) to manage labels on a running box. Mirrors
  `@upstash/box`.
- Add anonymous client telemetry, following the same header convention as the
  other Upstash SDKs: every API request carries `Upstash-Telemetry-Sdk`,
  `Upstash-Telemetry-Runtime`, and `Upstash-Telemetry-Platform` headers
  describing the SDK version, Python runtime, and deployment platform. No user
  data, request payloads, or identifiers are collected. Disable by setting the
  `UPSTASH_DISABLE_TELEMETRY` environment variable.
- `__version__` moved to `upstash_box/_version.py` (still re-exported from the
  package root).

## 0.1.2

- Add `ClaudeCode.FABLE_5` (`anthropic/claude-fable-5`) to the Claude Code model
  options, mirroring `@upstash/box` 0.5.2.

## 0.1.1

- Add Alpine runtime variants to the `Runtime` type: `node-alpine`,
  `python-alpine`, `golang-alpine`, `ruby-alpine`, `rust-alpine`. Defaults remain
  Debian (glibc); the `-alpine` suffix selects the smaller musl-based image.

## 0.1.0

Initial release — Python port of `@upstash/box`, at parity with the JS SDK as of
`@upstash/box` 0.5.0.

- Async (`AsyncBox`) and sync (`Box`) clients; the sync client is generated from
  the async source via `unasync`.
- Agent `run` / `stream` with streaming chunks, structured output (Pydantic model
  or raw JSON-schema dict), tool callbacks, `max_retries`, timeouts, and webhook
  (fire-and-forget) mode.
- Prompt file attachments: local paths (multipart) and base64 objects (JSON).
- `exec.command` / `code` / `stream` / `stream_code`.
- `files`, `git`, `schedule`, `skills` namespaces.
- Lifecycle: create (with polling), get, list, from_snapshot, delete, pause,
  resume, snapshots, init-command, public URLs, network policy, env management.
- `EphemeralBox` (exec/files/schedule + snapshots).
- Custom harness helper (`run_custom_harness`) emitting the `box-sse-v1` protocol.
- HTTP transport lifecycle: pooled httpx client per box, `close()`/`aclose()` and
  context-manager support.
- Tooling: `scripts/generate_sync.py` (sync codegen) and `scripts/check_parity.py`
  (JS↔Python public-surface parity enforcement).
