import { zodToJsonSchema as zodToJsonSchemaLib } from "zod-to-json-schema";
import { toJSONSchema as zod4ToJsonSchema } from "zod/v4/core";
import {
  type BoxConfig,
  type BoxConnectionOptions,
  type BoxData,
  type BoxGetOptions,
  type BoxRunData,
  type BoxSize,
  type ListOptions,
  type PromptFiles,
  type RunOptions,
  type StreamOptions,
  type Chunk,
  type RunStatus,
  type RunCost,
  type RunLog,
  type ExecResult,
  type CodeExecutionOptions,
  type CodeExecutionResult,
  type ExecStreamChunk,
  type ErrorResponse,
  type FileEntry,
  type FileStat,
  type ExecSessionOptions,
  type ExecSessionHandle,
  type GitCloneOptions,
  type GitExecOptions,
  type GitExecResult,
  type GitCheckoutOptions,
  type GitIssueOptions,
  type GitPROptions,
  type GitCommitOptions,
  type GitConfigUpdateOptions,
  type GitConfig,
  type GitCommitResult,
  type Issue,
  type PullRequest,
  type LogEntry,
  type UploadFileEntry,
  type Snapshot,
  type Preview,
  type PublicURLListItem,
  type PublicURL,
  type EphemeralBoxConfig,
  type EphemeralBoxData,
  type NetworkPolicy,
  type ExecScheduleOptions,
  type AgentScheduleOptions,
  type UpdateScheduleOptions,
  type Schedule,
  type ClaudeCodeAgentOptions,
  type CodexAgentOptions,
  type CursorAgentOptions,
  type AntigravityAgentOptions,
  type OpenCodeAgentOptions,
  type AgentConfig,
  type CustomHarnessConfig,
  type BrowserExtractOptions,
  type BrowserContent,
  type BrowserScreenshotOptions,
  type BrowserTabCreateOptions,
  type BrowserObserveResult,
  type BrowserActResult,
  type BrowserAction,
  type BrowserRecording,
  type BrowserRecordingHandle,
  type BrowserRecordingMarker,
  type BrowserRecordingOptions,
  Agent,
} from "./types.js";
import { telemetryHeaders } from "./telemetry.js";
import { pollDelay } from "./poll.js";

type BrowserExtractSchema<T> = {
  parse(data: unknown): T;
};

const DEFAULT_BASE_URL = "https://us-east-1.box.upstash.com";

function apiHeaders(apiKey: string, enableTelemetry?: boolean): Record<string, string> {
  return { "X-Box-Api-Key": apiKey, ...telemetryHeaders(enableTelemetry) };
}

// IDs must stay in one URL segment. Encoding alone leaves "." and ".." intact.
function requirePathId(id: string): string {
  if (
    typeof id !== "string" ||
    !id ||
    id.trim() !== id ||
    id === "." ||
    id === ".." ||
    /[/\\?#%\x00-\x1f\x7f]/.test(id)
  ) {
    throw new BoxError("Invalid resource ID. Expected a single URL path segment.");
  }
  return id;
}

/**
 * Normalizes the ids for a bulk delete and rejects a list that names nothing.
 * The bulk endpoints delete whatever they are scoped to, so an empty or blank
 * scope must never reach them: it would read as "everything".
 */
function requireIds(value: string | string[], name: string): string[] {
  const ids = Array.isArray(value) ? value : [value];
  if (ids.length === 0 || ids.some((id) => typeof id !== "string" || id.trim() === "")) {
    throw new BoxError(`${name} must contain at least one non-empty id`);
  }
  return ids;
}

/** Decode base64 to bytes in both Node and edge runtimes. */
function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(b64, "base64"));
  if (typeof globalThis.atob !== "function") {
    throw new BoxError("base64ToBytes requires Buffer (Node) or atob (browser/edge)");
  }
  const bin = globalThis.atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/** Infer the default harness from a model string prefix. */
export function inferDefaultProvider(model: string): Agent {
  if (model.startsWith("custom/")) return Agent.Custom;
  if (model.startsWith("cursor/")) return Agent.Cursor;
  if (model.startsWith("google/")) return Agent.Antigravity;
  if (model.startsWith("vercel/openai/")) return Agent.Codex;
  if (model.startsWith("vercel/")) return Agent.ClaudeCode;
  // Default routing for Neon AI Gateway. GPT models default to Codex (Responses API).
  // Every other Neon model defaults to OpenCode (chat completions), which Neon serves
  // for every text model. Codex can also run Grok 4.6, and Claude Code can run the
  // Claude models (Anthropic Messages API), when chosen explicitly; this is only the
  // default.
  if (model.startsWith("neon/gpt-") && !model.startsWith("neon/gpt-oss-")) return Agent.Codex;
  if (model.startsWith("neon/")) return Agent.OpenCode;
  if (model.startsWith("openrouter/")) return Agent.ClaudeCode;
  if (model.startsWith("opencode/")) return Agent.OpenCode;
  if (model.startsWith("openai/")) return Agent.Codex;
  if (model.startsWith("anthropic/")) return Agent.ClaudeCode;
  return Agent.ClaudeCode;
}

/** @deprecated Use `inferDefaultProvider` instead. */
export const inferDefaultRunner = inferDefaultProvider;

/** Map of camelCase Codex option keys to their snake_case backend equivalents. */
const CODEX_KEY_MAP: Record<keyof CodexAgentOptions, string> = {
  modelReasoningEffort: "model_reasoning_effort",
  modelReasoningSummary: "model_reasoning_summary",
  personality: "personality",
  webSearch: "web_search",
};

/** Convert camelCase Codex agent options to the snake_case keys the backend expects. */
function toBackendAgentOptions(
  agent: Agent | string | undefined,
  options:
    | ClaudeCodeAgentOptions
    | CodexAgentOptions
    | CursorAgentOptions
    | AntigravityAgentOptions
    | OpenCodeAgentOptions
    | Record<string, unknown>,
): Record<string, unknown> {
  if (agent !== Agent.Codex) return options as Record<string, unknown>;
  const mapped: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(options)) {
    mapped[CODEX_KEY_MAP[key as keyof CodexAgentOptions] ?? key] = value;
  }
  return mapped;
}

function resolveToolCallId(parsed: Record<string, unknown>): string | undefined {
  if (typeof parsed.tool_call_id === "string") return parsed.tool_call_id;
  if (typeof parsed.tool_use_id === "string") return parsed.tool_use_id;
  if (typeof parsed.toolCallId === "string") return parsed.toolCallId;
  if (typeof parsed.id === "string") return parsed.id;
  return undefined;
}

const EXEC_STREAM_EVENT_PREFIXES = ["event: exit\n", "event: error\n"] as const;

function safeExecOutputLength(buffer: string): number {
  const maxPrefixLength = Math.max(...EXEC_STREAM_EVENT_PREFIXES.map((prefix) => prefix.length));
  const maxSuffixLength = Math.min(buffer.length, maxPrefixLength - 1);

  for (let length = maxSuffixLength; length > 0; length--) {
    const suffix = buffer.slice(-length);
    if (EXEC_STREAM_EVENT_PREFIXES.some((prefix) => prefix.startsWith(suffix))) {
      return buffer.length - length;
    }
  }

  return buffer.length;
}

/**
 * Minimal structural type for a `ws` WebSocket, so the public API and its
 * generated `.d.ts` do not depend on `@types/ws`.
 */
interface WsLike {
  send(data: string): void;
  close(): void;
  on(event: "open", cb: () => void): void;
  on(event: "message", cb: (data: { toString(): string }) => void): void;
  on(event: "close", cb: () => void): void;
  on(event: "error", cb: (err: Error) => void): void;
}

/** Signals an exec session accepts, mirroring the backend allowlist. */
const EXEC_SESSION_SIGNALS = new Set([
  "TERM",
  "KILL",
  "INT",
  "HUP",
  "TSTP",
  "QUIT",
  "USR1",
  "USR2",
]);

/**
 * Returns true when `error` represents an abort/cancellation (e.g. Fetch abort in Node/browser),
 * including one that a `BoxError` wraps to report a timeout. Runtimes differ on whether that error
 * is an `Error`, a `DOMException`, or a plain object, so this matches on `name` and follows the
 * `cause` chain rather than the type.
 */
function isAbortError(error: unknown, depth = 3): boolean {
  if (!error || typeof error !== "object") return false;
  if ((error as { name?: string }).name === "AbortError") return true;
  if (depth <= 0) return false;
  return isAbortError((error as { cause?: unknown }).cause, depth - 1);
}

/** Keeps a rejection an `Error`, carrying the original `name` and value for a non-Error throw. */
function asError(value: unknown): Error {
  if (value instanceof Error) return value;
  const name = (value as { name?: string } | null)?.name;
  const message = (value as { message?: string } | null)?.message ?? String(value);
  const error = new Error(message, { cause: value });
  if (typeof name === "string") error.name = name;
  return error;
}

/**
 * Error thrown by the Box SDK
 */
export class BoxError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "BoxError";
  }
}

function isCustomAgentHarness(agent: AgentConfig | undefined): boolean {
  if (!agent) return false;
  return (agent.harness ?? agent.provider ?? agent.runner) === Agent.Custom;
}

function isCustomAgentConfig(
  agent: AgentConfig | undefined,
): agent is AgentConfig & { customHarness: CustomHarnessConfig } {
  return Boolean(
    isCustomAgentHarness(agent) && agent && "customHarness" in agent && agent.customHarness,
  );
}

function resolveAgentModel(agent: AgentConfig): string {
  if (isCustomAgentHarness(agent)) return agent.model || "custom";
  if (!agent.model) throw new BoxError("agent.model is required when agent is configured");
  return agent.model;
}

function appendAgentConfigToBody(body: Record<string, unknown>, agent: AgentConfig): void {
  body.model = resolveAgentModel(agent);
  body.agent = resolveAgentHarness(agent);
  if (isCustomAgentHarness(agent)) {
    if (!isCustomAgentConfig(agent)) {
      throw new BoxError("agent.customHarness is required when agent.harness is custom");
    }
    body.custom_runner = agent.customHarness;
  } else {
    body.agent_api_key = agent.apiKey;
  }
}
function resolveAgentHarness(
  agent:
    | {
        harness?: string;
        provider?: string;
        runner?: string;
        model?: string;
      }
    | undefined,
): string | undefined {
  if (!agent) return undefined;
  const harness = agent.harness ?? agent.provider ?? agent.runner;
  if (!harness) {
    throw new BoxError(
      "agent.harness is required. Deprecated aliases agent.provider and agent.runner are still accepted.",
    );
  }
  return harness;
}

/**
 * A run represents a single agent or shell execution.
 * Returned by box.agent.run() and box.exec.command().
 */
export class Run<T = string> {
  readonly type: "agent" | "command" | "code";

  private _id: string;
  private _result: T | null = null;
  private _status: RunStatus = "running";
  private _exitCode: number | null = null;
  private _stdout = "";
  private _stderr = "";
  private _inputTokens = 0;
  private _outputTokens = 0;
  private _cachedInputTokens = 0;
  private _totalUsd = 0;
  private _computeMs = 0;
  private _box: Box;
  private _abortController?: AbortController;
  private _startTime: number;

  /** The run ID. Initially a local UUID, replaced by backend run_id from run_start event. */
  get id(): string {
    return this._id;
  }

  /** @internal */
  constructor(box: Box, type: "agent" | "command" | "code", id?: string) {
    this._id = id ?? crypto.randomUUID();
    this.type = type;
    this._box = box;
    this._startTime = Date.now();
  }

  /**
   * Final status of the run.
   */
  get status(): RunStatus {
    return this._status;
  }

  /**
   * The run result. Returns the typed output when responseSchema was provided.
   * For command and code runs: stdout on success, stderr (or stdout) on failure.
   * Use `stdout`/`stderr` for the raw streams.
   */
  get result(): T {
    if (this._result === null) {
      return "" as T;
    }
    return this._result;
  }

  /**
   * Process exit code. Only present for command and code runs — null for agent runs.
   */
  get exitCode(): number | null {
    return this._exitCode;
  }

  /**
   * Raw stdout of the process. Only set for command and code runs — empty for agent runs.
   */
  get stdout(): string {
    return this._stdout;
  }

  /**
   * Raw stderr of the process. Only set for command and code runs — empty for agent runs.
   */
  get stderr(): string {
    return this._stderr;
  }

  /**
   * Token usage and cost information.
   */
  get cost(): RunCost {
    return {
      inputTokens: this._inputTokens,
      outputTokens: this._outputTokens,
      cachedInputTokens: this._cachedInputTokens,
      computeMs: this._computeMs || Date.now() - this._startTime,
      totalUsd: this._totalUsd,
    };
  }

  /**
   * Cancel a running execution.
   *
   * @see node_modules/@upstash/box/docs/overall/shell.mdx
   */
  async cancel(): Promise<void> {
    const id = requirePathId(this._id);
    this._abortController?.abort();
    await this._box._request("POST", `/v2/box/${this._box.id}/runs/${id}/cancel`).catch(() => {});
    this._status = "cancelled";
  }

  /**
   * Retrieve logs for this run.
   *
   * @see node_modules/@upstash/box/docs/overall/shell.mdx
   */
  async logs(): Promise<RunLog[]> {
    const allLogs = await this._box.logs();
    // Filter logs around this run's time window
    const startSec = Math.floor(this._startTime / 1000);
    return allLogs
      .filter((l) => l.timestamp >= startSec)
      .map((l) => ({
        timestamp: new Date(l.timestamp * 1000).toISOString(),
        level: l.level,
        message: l.message,
      }));
  }

  /** @internal — Set internal fields from Box methods. */
  static _update<T>(
    run: Run<T>,
    data: {
      id?: string;
      result?: T | null;
      status?: RunStatus;
      exitCode?: number;
      stdout?: string;
      stderr?: string;
      inputTokens?: number;
      outputTokens?: number;
      cachedInputTokens?: number;
      totalUsd?: number;
      computeMs?: number;
      abortController?: AbortController;
    },
  ): void {
    if (data.id !== undefined) run._id = data.id;
    if (data.result !== undefined) run._result = data.result;
    if (data.status !== undefined) run._status = data.status;
    if (data.exitCode !== undefined) run._exitCode = data.exitCode;
    if (data.stdout !== undefined) run._stdout = data.stdout;
    if (data.stderr !== undefined) run._stderr = data.stderr;
    if (data.inputTokens !== undefined) run._inputTokens = data.inputTokens;
    if (data.outputTokens !== undefined) run._outputTokens = data.outputTokens;
    if (data.cachedInputTokens !== undefined) run._cachedInputTokens = data.cachedInputTokens;
    if (data.totalUsd !== undefined) run._totalUsd = data.totalUsd;
    if (data.computeMs !== undefined) run._computeMs = data.computeMs;
    if (data.abortController !== undefined) run._abortController = data.abortController;
  }
}

/**
 * A streaming run that can be iterated to receive chunks in real time.
 * Returned by box.agent.stream(), box.exec.stream(), and box.exec.streamCode().
 */
export class StreamRun<T = string, C = Chunk> extends Run<T> implements AsyncIterable<C> {
  private _iterator!: AsyncIterableIterator<C>;

  [Symbol.asyncIterator](): AsyncIterableIterator<C> {
    return this._iterator;
  }

  /** @internal — Set the async iterator from Box streaming methods. */
  static _setIterator<T, C>(run: StreamRun<T, C>, iterator: AsyncIterableIterator<C>): void {
    run._iterator = iterator;
  }
}

/**
 * A sandboxed AI coding environment.
 *
 * @example
 * ```ts
 * import { Box, ClaudeCode } from "@upstash/box";
 *
 * const box = await Box.create({
 *   runtime: "node",
 *   agent: { harness: Agent.ClaudeCode, model: ClaudeCode.Sonnet_5_5, apiKey: process.env.CLAUDE_KEY! },
 * });
 *
 * // Non-streaming
 * const run = await box.agent.run({ prompt: "Fix the bug in auth.ts" });
 * console.log(run.result);
 *
 * // Streaming
 * const stream = await box.agent.stream({ prompt: "Add tests" });
 * for await (const chunk of stream) {
 *   if (chunk.type === "text-delta") process.stdout.write(chunk.text);
 * }
 *
 * await box.delete();
 * ```
 */
/**
 * A single browser tab in a box's Chromium, addressed by its CDP target id.
 *
 * Obtain one via {@link Box.browser}: `box.browser.tab.create(url)`,
 * `box.browser.listTabs()`, or `box.browser.getTab(id)`. All page operations
 * run against this specific tab. `screenshot`/`extract`/`observe`/`act`/`run`
 * all work headless, without a visible screen.
 *
 * @see node_modules/@upstash/box/docs/overall/browser/tabs.mdx
 */
export class Tab {
  /** CDP target id of this tab. */
  readonly id: string;
  /** Last known URL of this tab (from `tab.create`/`listTabs`; not live). */
  readonly url?: string;
  /** Last known title of this tab (from `tab.create`/`listTabs`; not live). */
  readonly title?: string;

  private readonly box: Box;

  constructor(box: Box, init: { id: string; url?: string; title?: string }) {
    this.box = box;
    this.id = requirePathId(init.id);
    this.url = init.url;
    this.title = init.title;
  }

  /**
   * Navigate this tab to a URL and return the page content.
   *
   * @see node_modules/@upstash/box/docs/overall/browser/tabs.mdx
   */
  goto(url: string): Promise<BrowserContent> {
    return this.box._request<BrowserContent>("POST", `/v2/box/${this.box.id}/browser/goto`, {
      body: { url, tab: this.id },
      timeout: 60000,
    });
  }

  /**
   * Read this tab's current title, URL, text, and links.
   *
   * @see node_modules/@upstash/box/docs/overall/browser/reading-pages.mdx
   */
  content(): Promise<BrowserContent> {
    return this.box._request<BrowserContent>(
      "GET",
      `/v2/box/${this.box.id}/browser/content?tab=${this.id}`,
      { timeout: 60000 },
    );
  }

  /**
   * Capture this tab as PNG bytes, or as a base64 string when requested.
   *
   * @see node_modules/@upstash/box/docs/overall/browser/reading-pages.mdx
   */
  screenshot(options: BrowserScreenshotOptions & { type: "base64" }): Promise<string>;
  screenshot(options?: BrowserScreenshotOptions & { type?: "png" }): Promise<Uint8Array>;
  screenshot(options: BrowserScreenshotOptions): Promise<Uint8Array | string>;
  async screenshot(options: BrowserScreenshotOptions = {}): Promise<Uint8Array | string> {
    const data = await this._screenshotData(Boolean(options.fullPage));
    return options.type === "base64" ? data : base64ToBytes(data);
  }

  private async _screenshotData(fullPage: boolean): Promise<string> {
    const params = new URLSearchParams({ encoding: "base64", tab: this.id });
    if (fullPage) params.set("full_page", "true");
    const resp = await this.box._request<{ data: string }>(
      "GET",
      `/v2/box/${this.box.id}/browser/screenshot?${params.toString()}`,
      { timeout: 60000 },
    );
    return resp.data;
  }

  /**
   * Extract schema-validated structured data from this tab (metered).
   *
   * @see node_modules/@upstash/box/docs/overall/browser/reading-pages.mdx
   */
  async extract<T>(
    instruction: string,
    schema: BrowserExtractSchema<T>,
    options?: BrowserExtractOptions,
  ): Promise<T> {
    const jsonSchema = toJsonSchema(schema);
    if (!jsonSchema) throw new BoxError("extract requires a Zod object schema");
    const resp = await this.box._request<{ data?: unknown }>(
      "POST",
      `/v2/box/${this.box.id}/browser/extract`,
      {
        body: {
          instruction,
          schema: jsonSchema,
          tab: this.id,
          ...(options?.model ? { model: options.model } : {}),
        },
        timeout: 180000,
      },
    );
    // Validate + type the result against the caller's schema.
    return schema.parse(resp.data);
  }

  /**
   * List actionable page elements matching an instruction (metered).
   *
   * @see node_modules/@upstash/box/docs/overall/browser/ai-actions.mdx
   */
  async observe(
    instruction: string,
    options?: BrowserExtractOptions,
  ): Promise<BrowserObserveResult> {
    const resp = await this.box._request<{ elements?: BrowserObserveResult["elements"] }>(
      "POST",
      `/v2/box/${this.box.id}/browser/observe`,
      {
        body: { instruction, tab: this.id, ...(options?.model ? { model: options.model } : {}) },
        timeout: 180000,
      },
    );
    return { elements: resp.elements ?? [] };
  }

  /**
   * Resolve and execute one natural-language action on this tab (metered).
   *
   * @see node_modules/@upstash/box/docs/overall/browser/ai-actions.mdx
   */
  async act(instruction: string, options?: BrowserExtractOptions): Promise<BrowserActResult>;
  /**
   * Replay a pre-resolved `observe()` action with no LLM call and no key (`model` ignored).
   *
   * @see node_modules/@upstash/box/docs/overall/browser/ai-actions.mdx
   */
  async act(action: BrowserAction): Promise<BrowserActResult>;
  async act(
    instructionOrAction: string | BrowserAction,
    options?: BrowserExtractOptions,
  ): Promise<BrowserActResult> {
    if (typeof instructionOrAction !== "string" && !instructionOrAction.selector) {
      throw new BoxError("act(action) requires a selector; observe() did not resolve one");
    }
    const body =
      typeof instructionOrAction === "string"
        ? {
            instruction: instructionOrAction,
            tab: this.id,
            ...(options?.model ? { model: options.model } : {}),
          }
        : { action: instructionOrAction, tab: this.id };
    const resp = await this.box._request<{
      success?: boolean;
      message?: string;
      action_description?: string;
      actions?: BrowserActResult["actions"];
      cache_status?: "HIT" | "MISS";
      input_tokens?: number;
      output_tokens?: number;
    }>("POST", `/v2/box/${this.box.id}/browser/act`, {
      body,
      timeout: 180000,
    });
    return {
      success: Boolean(resp.success),
      message: resp.message ?? "",
      actionDescription: resp.action_description ?? "",
      actions: resp.actions ?? [],
      cacheStatus: resp.cache_status,
      inputTokens: resp.input_tokens ?? 0,
      outputTokens: resp.output_tokens ?? 0,
    };
  }

  /**
   * Live-view URL for this tab (authenticated via a token in the URL). Open it
   * directly or embed it in an iframe — the page renders the tab live via CDP
   * screencast. View-only: frames flow out, no input goes in.
   *
   * @see node_modules/@upstash/box/docs/overall/browser/live-view.mdx
   */
  liveViewUrl(): Promise<string> {
    return this.box._browserLiveViewUrl(this.id);
  }

  /**
   * Close this tab.
   *
   * @see node_modules/@upstash/box/docs/overall/browser/tabs.mdx
   */
  async close(): Promise<void> {
    await this.box._request("DELETE", `/v2/box/${this.box.id}/browser/tabs/${this.id}`);
  }
}

/**
 * @see node_modules/@upstash/box/docs/overall/how-it-works.mdx
 */
export class Box<TProvider = unknown> {
  readonly id: string;

  /** Resource size of this box (`"small"`, `"medium"`, or `"large"`). */
  readonly size: BoxSize;

  /** Whether this box is configured as keep-alive. */
  readonly keepAlive: boolean;

  /**
   * Current network access policy for this box.
   *
   * @see node_modules/@upstash/box/docs/overall/network-policy.mdx
   */
  get networkPolicy(): NetworkPolicy {
    return this._networkPolicy;
  }

  /**
   * Agent operations namespace
   *
   * @see node_modules/@upstash/box/docs/overall/agent.mdx
   */
  readonly agent: {
    /**
     * @see node_modules/@upstash/box/docs/overall/agent.mdx
     */
    run<T>(
      options: RunOptions<T, TProvider> & {
        responseSchema: RunOptions<T, TProvider>["responseSchema"];
      },
    ): Promise<Run<T>>;
    /**
     * @see node_modules/@upstash/box/docs/overall/agent.mdx
     */
    run(options: RunOptions<undefined, TProvider>): Promise<Run<string>>;
    /**
     * @see node_modules/@upstash/box/docs/overall/agent.mdx
     */
    stream(options: StreamOptions<TProvider>): Promise<StreamRun<string, Chunk>>;
  };

  /**
   * File operations namespace
   *
   * @see node_modules/@upstash/box/docs/overall/files.mdx
   */
  readonly files: {
    /**
     * Read a file. Passing `length` reads a bounded byte range starting at
     * `offset` (default 0) instead of the whole file; the server rejects a
     * `length` above 8 MiB.
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    read: (
      path: string,
      options?: { encoding?: "base64"; offset?: number; length?: number },
    ) => Promise<string>;
    /**
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    write: (options: { path: string; content: string; encoding?: "base64" }) => Promise<void>;
    /**
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    list: (path?: string) => Promise<FileEntry[]>;
    /**
     * Return filesystem metadata for a path. `follow` dereferences a final symlink (default: lstat).
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    stat: (path: string, options?: { follow?: boolean }) => Promise<FileStat>;
    /**
     * Create a directory. `parents` mirrors `mkdir -p`.
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    mkdir: (path: string, options?: { parents?: boolean }) => Promise<void>;
    /**
     * Move/rename a path.
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    rename: (from: string, to: string) => Promise<void>;
    /**
     * Remove a path. `recursive` is required to remove a directory.
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    remove: (path: string, options?: { recursive?: boolean }) => Promise<void>;
    /**
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    upload: (files: UploadFileEntry[]) => Promise<void>;
    /**
     * Download files from the box to the local filesystem.
     *
     * The `folder` option must point to a directory, not a single file.
     * When omitted, the entire workspace is downloaded.
     *
     * @example
     * ```ts
     * // Download a specific directory
     * await box.files.download({ folder: "src" });
     *
     * // Download the entire workspace
     * await box.files.download();
     * ```
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    download: (options?: { folder?: string }) => Promise<void>;
  };

  /**
   * Execution namespace — shell commands and inline code
   *
   * @see node_modules/@upstash/box/docs/overall/shell.mdx
   */
  readonly exec: {
    /**
     * @see node_modules/@upstash/box/docs/overall/shell.mdx
     */
    command: (command: string) => Promise<Run<string>>;
    /**
     * @see node_modules/@upstash/box/docs/overall/shell.mdx
     */
    code: (options: CodeExecutionOptions) => Promise<Run<string>>;
    /**
     * @see node_modules/@upstash/box/docs/overall/live-sessions.mdx
     */
    stream: (command: string) => Promise<StreamRun<string, ExecStreamChunk>>;
    /**
     * @see node_modules/@upstash/box/docs/overall/live-sessions.mdx
     */
    streamCode: (options: CodeExecutionOptions) => Promise<StreamRun<string, ExecStreamChunk>>;
    /**
     * Open a live, interactive command session over a WebSocket: stdin,
     * streamed stdout/stderr, resize, and signals. Node-only. See
     * {@link ExecSessionOptions}.
     *
     * @see node_modules/@upstash/box/docs/overall/live-sessions.mdx
     */
    session: (options: ExecSessionOptions) => Promise<ExecSessionHandle>;
  };

  /**
   * Schedule operations namespace
   *
   * @see node_modules/@upstash/box/docs/overall/schedules.mdx
   */
  readonly schedule: {
    /**
     * @see node_modules/@upstash/box/docs/overall/schedules.mdx
     */
    exec: (options: ExecScheduleOptions) => Promise<Schedule>;
    /**
     * @see node_modules/@upstash/box/docs/overall/schedules.mdx
     */
    agent: (options: AgentScheduleOptions<TProvider>) => Promise<Schedule>;
    /**
     * @see node_modules/@upstash/box/docs/overall/schedules.mdx
     */
    list: () => Promise<Schedule[]>;
    /**
     * @see node_modules/@upstash/box/docs/overall/schedules.mdx
     */
    get: (id: string) => Promise<Schedule>;
    /**
     * @see node_modules/@upstash/box/docs/overall/schedules.mdx
     */
    update: (id: string, options: UpdateScheduleOptions<TProvider>) => Promise<Schedule>;
    /**
     * @see node_modules/@upstash/box/docs/overall/schedules.mdx
     */
    pause: (id: string) => Promise<void>;
    /**
     * @see node_modules/@upstash/box/docs/overall/schedules.mdx
     */
    resume: (id: string) => Promise<void>;
    /**
     * @see node_modules/@upstash/box/docs/overall/schedules.mdx
     */
    delete: (id: string) => Promise<void>;
  };

  /**
   * Git operations namespace
   *
   * @see node_modules/@upstash/box/docs/overall/git.mdx
   */
  readonly git: {
    /**
     * @see node_modules/@upstash/box/docs/overall/git.mdx
     */
    clone: (options: GitCloneOptions) => Promise<void>;
    /**
     * @see node_modules/@upstash/box/docs/overall/git.mdx
     */
    diff: () => Promise<string>;
    /**
     * @see node_modules/@upstash/box/docs/overall/git.mdx
     */
    status: () => Promise<string>;
    /**
     * @see node_modules/@upstash/box/docs/overall/git.mdx
     */
    commit: (options: GitCommitOptions) => Promise<GitCommitResult>;
    /**
     * @see node_modules/@upstash/box/docs/overall/git.mdx
     */
    updateConfig: (options: GitConfigUpdateOptions) => Promise<GitConfig>;
    /**
     * @see node_modules/@upstash/box/docs/overall/git.mdx
     */
    push: (options?: { branch?: string }) => Promise<void>;
    /**
     * @see node_modules/@upstash/box/docs/overall/git.mdx
     */
    createPR: (options: GitPROptions) => Promise<PullRequest>;
    /**
     * @see node_modules/@upstash/box/docs/overall/git.mdx
     */
    createIssue: (options: GitIssueOptions) => Promise<Issue>;
    /**
     * @see node_modules/@upstash/box/docs/overall/git.mdx
     */
    exec: (options: GitExecOptions) => Promise<GitExecResult>;
    /**
     * @see node_modules/@upstash/box/docs/overall/git.mdx
     */
    checkout: (options: GitCheckoutOptions) => Promise<void>;
  };

  /** Skills namespace — manage platform skills from the Context7 registry */
  readonly skills: {
    /** Add a skill. Format: `owner/repo/skill-name`. */
    add: (skillId: string) => Promise<void>;
    /** Remove a skill. Format: `owner/repo/skill-name`. */
    remove: (skillId: string) => Promise<void>;
    /** List enabled skills for this box. */
    list: () => Promise<string[]>;
  };

  /** Labels namespace — tag this box for organization and filtering */
  readonly labels: {
    /** Add a label. Returns the box's updated label set. */
    add: (label: string) => Promise<string[]>;
    /** Remove a label. Returns the box's updated label set. */
    remove: (label: string) => Promise<string[]>;
    /** List this box's labels. */
    list: () => Promise<string[]>;
  };

  /**
   * Browser namespace — DOM-aware control of Chromium via CDP. Requires a box
   * created with `browser: true`. Tab management only: open, list, and address
   * tabs. All page operations (`goto`, `content`, `screenshot`, `extract`,
   * `observe`, `act`, `run`, `close`) live on the {@link Tab} handle returned
   * here.
   *
   * @see node_modules/@upstash/box/docs/overall/browser/overview.mdx
   */
  readonly browser: {
    tab: {
      /**
       * Open a tab, navigate it, and wait for the requested lifecycle state.
       *
       * @see node_modules/@upstash/box/docs/overall/browser/tabs.mdx
       */
      create: (url: string, options?: BrowserTabCreateOptions) => Promise<Tab>;
    };
    /**
     * List the box's open tabs as handles.
     *
     * @see node_modules/@upstash/box/docs/overall/browser/tabs.mdx
     */
    listTabs: () => Promise<Tab[]>;
    /**
     * Address an existing tab by its CDP target id — no network call.
     *
     * @see node_modules/@upstash/box/docs/overall/browser/tabs.mdx
     */
    getTab: (id: string) => Tab;
    /**
     * Return an authenticated CDP WebSocket URL for Playwright, Puppeteer, or Stagehand.
     *
     * @see node_modules/@upstash/box/docs/overall/browser/connect.mdx
     */
    cdpUrl: () => Promise<string>;
    /**
     * Session recordings — capture the browser (all tabs, follows the
     * foreground) to a replayable HLS video with run/tab-switch chapters.
     * Recordings auto-stop after `maxDurationSeconds` (max 10 minutes) or
     * after 3 minutes of no on-screen activity.
     *
     * @see node_modules/@upstash/box/docs/overall/browser/recordings.mdx
     */
    recordings: {
      /**
       * Start capturing. One active recording per box.
       *
       * @see node_modules/@upstash/box/docs/overall/browser/recordings.mdx
       */
      start: (options?: BrowserRecordingOptions) => Promise<BrowserRecordingHandle>;
      /**
       * Stop the active recording and return its metadata.
       *
       * @see node_modules/@upstash/box/docs/overall/browser/recordings.mdx
       */
      stop: () => Promise<BrowserRecording>;
      /**
       * List this box's recordings, newest first.
       *
       * @see node_modules/@upstash/box/docs/overall/browser/recordings.mdx
       */
      list: () => Promise<BrowserRecording[]>;
      /**
       * Fetch one recording's metadata.
       *
       * @see node_modules/@upstash/box/docs/overall/browser/recordings.mdx
       */
      get: (recordingId: string) => Promise<BrowserRecording>;
      /**
       * Download a recording's video (MP4, or MPEG-TS for pre-MP4 recordings) to a local file; returns the path written.
       *
       * @see node_modules/@upstash/box/docs/overall/browser/recordings.mdx
       */
      download: (recordingId: string, options?: { path?: string }) => Promise<string>;
    };
  };

  /**
   * The current working directory tracked in the SDK (not in the box).
   * Every new session starts at /workspace/home.
   */
  get cwd(): string {
    return this._cwd;
  }

  /** Current harness and model configured for this box. */
  get modelConfig(): {
    harness: Agent | string | undefined;
    /** @deprecated Use `harness`. */
    provider: Agent | string | undefined;
    /** @deprecated Use `harness`. */
    runner: Agent | string | undefined;
    model: string | undefined;
  } {
    return { harness: this._agent, provider: this._agent, runner: this._agent, model: this._model };
  }

  private _cwd: string;
  private _networkPolicy: NetworkPolicy;
  private _model: string | undefined;
  private _agent: Agent | string | undefined;
  private _baseUrl: string;
  private _headers: Record<string, string>;
  private _timeout: number;
  private _debug: boolean;
  private _gitToken?: string;
  private _isAgentConfigured: boolean;

  private _fs?: typeof import("node:fs/promises");
  private _path?: typeof import("node:path");

  private async _getFs() {
    if (!this._fs) {
      this._fs = await import("node:fs/promises");
    }
    return this._fs;
  }

  private async _getPath() {
    if (!this._path) {
      this._path = await import("node:path");
    }
    return this._path;
  }

  constructor(
    data: BoxData,
    config: {
      baseUrl: string;
      headers: Record<string, string>;
      timeout: number;
      debug: boolean;
      gitToken?: string;
      isAgentConfigured?: boolean;
    },
  ) {
    this.id = requirePathId(data.id);
    this.size = data.size ?? "small";
    this.keepAlive = Boolean(data.keep_alive);
    this._cwd = Box.WORKSPACE;
    this._networkPolicy = deserializeNetworkPolicy(data.network_policy);
    this._model = data.model;
    this._agent = data.agent;
    this._baseUrl = config.baseUrl;
    this._headers = config.headers;
    this._timeout = config.timeout;
    this._debug = config.debug;
    this._gitToken = config.gitToken;
    this._isAgentConfigured = config.isAgentConfigured ?? false;

    const self = this;
    this.agent = {
      run<T>(options: RunOptions<T>): Promise<Run<T | string>> {
        if (!self._isAgentConfigured) {
          throw new BoxError(
            'No agent configured. Pass an `agent` option to Box.create() to use box.agent.run().\n\nExample:\n  await Box.create({ agent: { harness: Agent.ClaudeCode, model: ClaudeCode.Sonnet_5_5, apiKey: "sk-..." } })',
          );
        }
        return self._run(options);
      },
      stream(options: StreamOptions): Promise<StreamRun<string, Chunk>> {
        if (!self._isAgentConfigured) {
          throw new BoxError(
            'No agent configured. Pass an `agent` option to Box.create() to use box.agent.stream().\n\nExample:\n  await Box.create({ agent: { harness: Agent.ClaudeCode, model: ClaudeCode.Sonnet_5_5, apiKey: "sk-..." } })',
          );
        }
        return self._stream(options);
      },
    } as this["agent"];

    this.exec = {
      command: (command) => this._execCommand(command),
      code: (options) => this._execCode(options),
      stream: (command) => this._execStream(command),
      streamCode: (options) => this._execStreamCode(options),
      session: (options) => this._execSession(options),
    };

    this.files = {
      read: (path, options) => this._readFile(path, options),
      write: (opts) => this._writeFile(opts.path, opts.content, opts.encoding),
      list: (path) => this._listFiles(path),
      stat: (path, options) => this._statFile(path, options?.follow),
      mkdir: (path, options) => this._makeDir(path, options?.parents),
      rename: (from, to) => this._renameFile(from, to),
      remove: (path, options) => this._removeFile(path, options?.recursive),
      upload: (files) => this._uploadFiles(files),
      download: (opts) => this._downloadFiles(opts?.folder),
    };

    this.schedule = {
      exec: (options) => this._scheduleExec(options),
      agent: (options) => this._scheduleAgent(options),
      list: () => this._scheduleList(),
      get: (id) => this._scheduleGet(id),
      update: (id, options) => this._scheduleUpdate(id, options),
      pause: (id) => this._schedulePause(id),
      resume: (id) => this._scheduleResume(id),
      delete: (id) => this._scheduleDelete(id),
    };

    this.git = {
      clone: (options) => this._gitClone(options),
      diff: () => this._gitDiff(),
      status: () => this._gitStatus(),
      commit: (options) => this._gitCommit(options),
      updateConfig: (options) => this._gitUpdateConfig(options),
      push: (options) => this._gitPush(options),
      createPR: (options) => this._gitCreatePR(options),
      createIssue: (options) => this._gitCreateIssue(options),
      exec: (options) => this._gitExec(options),
      checkout: (options) => this._gitCheckout(options),
    };

    this.skills = {
      add: (skillId) => this._skillAdd(skillId),
      remove: (skillId) => this._skillRemove(skillId),
      list: () => this._skillList(),
    };

    this.labels = {
      add: (label) => this._labelAdd(label),
      remove: (label) => this._labelRemove(label),
      list: () => this._labelList(),
    };

    this.browser = {
      tab: {
        create: (url, options) => this._browserCreateTab(url, options),
      },
      listTabs: () => this._browserListTabs(),
      getTab: (id) => new Tab(this, { id }),
      cdpUrl: () => this._browserCDPUrl(),
      recordings: {
        start: (options) => this._recordingStart(options),
        stop: () => this._recordingStop(),
        list: () => this._recordingList(),
        get: (recordingId) => this._recordingGet(recordingId),
        download: (recordingId, options) => this._recordingDownload(recordingId, options),
      },
    };
  }

  /**
   * Create a new sandboxed box.
   *
   * @see node_modules/@upstash/box/docs/overall/how-it-works.mdx
   */
  static async create<TProvider = unknown>(config?: BoxConfig): Promise<Box<TProvider>> {
    const apiKey = config?.apiKey ?? process.env.UPSTASH_BOX_API_KEY;
    if (!apiKey) {
      throw new BoxError(
        "apiKey is required. Pass it in config or set UPSTASH_BOX_API_KEY env var.",
      );
    }
    if (config?.agent) resolveAgentModel(config.agent);
    const baseUrl = (
      config?.baseUrl ??
      process.env.UPSTASH_BOX_BASE_URL ??
      DEFAULT_BASE_URL
    ).replace(/\/$/, "");
    const headers: Record<string, string> = apiHeaders(apiKey, config?.enableTelemetry);
    const timeout = config?.timeout ?? 600000;
    const debug = config?.debug ?? false;

    const body: Record<string, unknown> = {};
    if (config?.name) body.name = config.name;
    if (config?.labels?.length) body.labels = config.labels;
    if (config?.size) body.size = config.size;
    if (config?.keepAlive) body.keep_alive = true;
    if (config?.initCommand !== undefined) body.init_command = config.initCommand;
    if (config?.agent) appendAgentConfigToBody(body, config.agent);
    if (config?.runtime) body.runtime = config.runtime;
    if (config?.browser) body.browser = true;
    if (config?.git?.token) body.github_token = config.git.token;
    if (config?.git?.userName) body.git_user_name = config.git.userName;
    if (config?.git?.userEmail) body.git_user_email = config.git.userEmail;
    if (config?.env) body.env_vars = config.env;
    if (config?.attachHeaders) body.attach_headers = config.attachHeaders;
    if (config?.networkPolicy) body.network_policy = serializeNetworkPolicy(config.networkPolicy);
    if (config?.skills?.length) body.skills = config.skills;
    if (config?.mcpServers?.length) {
      body.mcp_servers = config.mcpServers.map((s) => ({
        name: s.name,
        ...("package" in s
          ? { source: "npm", package_or_url: s.package, args: s.args }
          : { source: "url", package_or_url: s.url, headers: s.headers }),
      }));
    }

    const response = await fetch(`${baseUrl}/v2/box`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const msg = await parseErrorResponse(response);
      throw new BoxError(msg, response.status);
    }

    let data = (await response.json()) as BoxData;

    // Poll until ready
    const maxWait = 300000;
    const start = Date.now();
    let attempt = 0;

    while (data.status === "creating" && Date.now() - start < maxWait) {
      await new Promise((resolve) => setTimeout(resolve, pollDelay(attempt++)));
      const pollResponse = await fetch(`${baseUrl}/v2/box/${requirePathId(data.id)}`, { headers });
      if (pollResponse.ok) {
        data = (await pollResponse.json()) as BoxData;
      }
    }

    if (data.status === "creating") {
      throw new BoxError("Box creation timed out");
    }
    if (data.status === "error") {
      throw new BoxError("Box creation failed");
    }

    return new Box(data, {
      baseUrl,
      headers,
      timeout,
      debug,
      gitToken: config?.git?.token,
      isAgentConfigured: Boolean(data.agent),
    });
  }

  /**
   * List all boxes for the authenticated user.
   *
   * @see node_modules/@upstash/box/docs/overall/how-it-works.mdx
   */
  static async list(options?: ListOptions): Promise<BoxData[]> {
    const apiKey = options?.apiKey ?? process.env.UPSTASH_BOX_API_KEY;
    if (!apiKey) {
      throw new BoxError(
        "apiKey is required. Pass it in options or set UPSTASH_BOX_API_KEY env var.",
      );
    }

    const baseUrl = (
      options?.baseUrl ??
      process.env.UPSTASH_BOX_BASE_URL ??
      DEFAULT_BASE_URL
    ).replace(/\/$/, "");
    const headers: Record<string, string> = apiHeaders(apiKey, options?.enableTelemetry);

    const query = options?.label ? `?label=${encodeURIComponent(options.label)}` : "";
    const response = await fetch(`${baseUrl}/v2/box${query}`, { headers });
    if (!response.ok) {
      const msg = await parseErrorResponse(response);
      throw new BoxError(msg, response.status);
    }

    return (await response.json()) as BoxData[];
  }

  /**
   * Delete snapshots for the authenticated user.
   * Omit snapshotIds to delete all snapshots, or pass a single ID / array of IDs to delete specific ones.
   * An empty snapshotIds is rejected rather than read as "all".
   */
  static async deleteSnapshots(
    options?: BoxConnectionOptions & { snapshotIds?: string | string[] },
  ): Promise<{ deleted: number }> {
    const apiKey = options?.apiKey ?? process.env.UPSTASH_BOX_API_KEY;
    if (!apiKey) {
      throw new BoxError(
        "apiKey is required. Pass it in options or set UPSTASH_BOX_API_KEY env var.",
      );
    }

    const baseUrl = (
      options?.baseUrl ??
      process.env.UPSTASH_BOX_BASE_URL ??
      DEFAULT_BASE_URL
    ).replace(/\/$/, "");
    const headers: Record<string, string> = {
      ...apiHeaders(apiKey, options?.enableTelemetry),
      "Content-Type": "application/json",
    };

    // Deleting everything is asked for explicitly, never implied by a missing list.
    const body: { ids?: string[] } = {};
    let url = `${baseUrl}/v2/box/snapshots`;
    if (options?.snapshotIds === undefined) {
      url += "?all=true";
    } else {
      body.ids = requireIds(options.snapshotIds, "snapshotIds");
    }

    const response = await fetch(url, {
      method: "DELETE",
      headers,
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const msg = await parseErrorResponse(response);
      throw new BoxError(msg, response.status);
    }
    return response.json() as Promise<{ deleted: number }>;
  }

  /**
   * Delete specific boxes by ID.
   */
  static async delete(
    options: BoxConnectionOptions & { boxIds: string | string[] },
  ): Promise<void> {
    const apiKey = options.apiKey ?? process.env.UPSTASH_BOX_API_KEY;
    if (!apiKey) {
      throw new BoxError(
        "apiKey is required. Pass it in options or set UPSTASH_BOX_API_KEY env var.",
      );
    }

    const baseUrl = (
      options.baseUrl ??
      process.env.UPSTASH_BOX_BASE_URL ??
      DEFAULT_BASE_URL
    ).replace(/\/$/, "");
    const headers: Record<string, string> = {
      ...apiHeaders(apiKey, options?.enableTelemetry),
      "Content-Type": "application/json",
    };

    const ids = requireIds(options.boxIds, "boxIds");
    const response = await fetch(`${baseUrl}/v2/box`, {
      method: "DELETE",
      headers,
      body: JSON.stringify({ ids }),
    });
    if (!response.ok) {
      const msg = await parseErrorResponse(response);
      throw new BoxError(msg, response.status);
    }
  }

  /**
   * Get an existing box by ID
   *
   * @see node_modules/@upstash/box/docs/overall/how-it-works.mdx
   */
  static async get<TProvider = unknown>(
    boxId: string,
    options?: BoxGetOptions,
  ): Promise<Box<TProvider>> {
    const apiKey = options?.apiKey ?? process.env.UPSTASH_BOX_API_KEY;
    if (!apiKey) {
      throw new BoxError(
        "apiKey is required. Pass it in options or set UPSTASH_BOX_API_KEY env var.",
      );
    }

    const baseUrl = (
      options?.baseUrl ??
      process.env.UPSTASH_BOX_BASE_URL ??
      DEFAULT_BASE_URL
    ).replace(/\/$/, "");
    const headers: Record<string, string> = apiHeaders(apiKey, options?.enableTelemetry);
    const timeout = options?.timeout ?? 600000;
    const debug = options?.debug ?? false;

    const response = await fetch(`${baseUrl}/v2/box/${requirePathId(boxId)}`, { headers });
    if (!response.ok) {
      const msg = await parseErrorResponse(response);
      throw new BoxError(msg, response.status);
    }

    const data = (await response.json()) as BoxData;
    return new Box(data, {
      baseUrl,
      headers,
      timeout,
      debug,
      gitToken: options?.gitToken,
      isAgentConfigured: Boolean(data.model),
    });
  }

  /**
   * Get an existing box by name
   *
   * @see node_modules/@upstash/box/docs/overall/how-it-works.mdx
   */
  static getByName = Box.get;

  /** Upsert a single user-level env var. */
  static async setEnv(key: string, value: string, options?: BoxConnectionOptions): Promise<void> {
    const apiKey = options?.apiKey ?? process.env.UPSTASH_BOX_API_KEY;
    if (!apiKey)
      throw new BoxError(
        "apiKey is required. Pass it in options or set UPSTASH_BOX_API_KEY env var.",
      );
    const baseUrl = (
      options?.baseUrl ??
      process.env.UPSTASH_BOX_BASE_URL ??
      DEFAULT_BASE_URL
    ).replace(/\/$/, "");
    const headers = apiHeaders(apiKey, options?.enableTelemetry);
    const response = await fetch(`${baseUrl}/v2/box/settings/env/${encodeURIComponent(key)}`, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ value }),
    });
    if (!response.ok) throw new BoxError(await parseErrorResponse(response), response.status);
  }

  /** List all user-level env vars. Values are masked. */
  static async listEnv(options?: BoxConnectionOptions): Promise<Record<string, string>> {
    const apiKey = options?.apiKey ?? process.env.UPSTASH_BOX_API_KEY;
    if (!apiKey)
      throw new BoxError(
        "apiKey is required. Pass it in options or set UPSTASH_BOX_API_KEY env var.",
      );
    const baseUrl = (
      options?.baseUrl ??
      process.env.UPSTASH_BOX_BASE_URL ??
      DEFAULT_BASE_URL
    ).replace(/\/$/, "");
    const headers = apiHeaders(apiKey, options?.enableTelemetry);
    const response = await fetch(`${baseUrl}/v2/box/settings/env`, { headers });
    if (!response.ok) throw new BoxError(await parseErrorResponse(response), response.status);
    const data = (await response.json()) as { env_vars?: Record<string, string> };
    return data.env_vars ?? (data as unknown as Record<string, string>);
  }

  /** Delete a single user-level env var. */
  static async deleteEnv(key: string, options?: BoxConnectionOptions): Promise<void> {
    const apiKey = options?.apiKey ?? process.env.UPSTASH_BOX_API_KEY;
    if (!apiKey)
      throw new BoxError(
        "apiKey is required. Pass it in options or set UPSTASH_BOX_API_KEY env var.",
      );
    const baseUrl = (
      options?.baseUrl ??
      process.env.UPSTASH_BOX_BASE_URL ??
      DEFAULT_BASE_URL
    ).replace(/\/$/, "");
    const headers = apiHeaders(apiKey, options?.enableTelemetry);
    const response = await fetch(`${baseUrl}/v2/box/settings/env/${encodeURIComponent(key)}`, {
      method: "DELETE",
      headers,
    });
    if (!response.ok) throw new BoxError(await parseErrorResponse(response), response.status);
  }

  /** Full-replace all user-level env vars. Any key not listed will be removed. */
  static async setAllEnv(
    vars: Record<string, string>,
    options?: BoxConnectionOptions,
  ): Promise<void> {
    const apiKey = options?.apiKey ?? process.env.UPSTASH_BOX_API_KEY;
    if (!apiKey)
      throw new BoxError(
        "apiKey is required. Pass it in options or set UPSTASH_BOX_API_KEY env var.",
      );
    const baseUrl = (
      options?.baseUrl ??
      process.env.UPSTASH_BOX_BASE_URL ??
      DEFAULT_BASE_URL
    ).replace(/\/$/, "");
    const headers = apiHeaders(apiKey, options?.enableTelemetry);
    const response = await fetch(`${baseUrl}/v2/box/settings/env`, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ env_vars: vars }),
    });
    if (!response.ok) throw new BoxError(await parseErrorResponse(response), response.status);
  }

  // ==================== Run ====================

  /** @internal */
  private async _run<T>(options: RunOptions<T>): Promise<Run<T | string>> {
    if (!options.prompt) throw new BoxError("prompt is required");

    // Webhook mode: pass webhook to backend, which returns immediately
    if (options.webhook) {
      return this._executeWebhookRun(options);
    }

    return this._runWithRetries(options);
  }

  /** @internal — Webhook run: sends webhook config to backend, returns immediately with accepted response. */
  private async _executeWebhookRun<T>(options: RunOptions<T>): Promise<Run<T | string>> {
    if (!options.webhook) {
      throw new BoxError("webhook is required for webhook runs");
    }

    const run = new Run<T | string>(this, "agent");

    const requestBody: Record<string, unknown> = { prompt: options.prompt };
    const folder = this._getFolder();
    if (folder) requestBody.folder = folder;
    if (options.responseSchema) {
      const jsonSchema = toJsonSchema(options.responseSchema);
      if (jsonSchema) {
        requestBody.json_schema = jsonSchema;
      }
    }
    if (options.options)
      requestBody.agent_options = toBackendAgentOptions(this._agent, options.options);
    requestBody.webhook = options.webhook.headers
      ? { url: options.webhook.url, headers: options.webhook.headers }
      : { url: options.webhook.url };

    const url = `${this._baseUrl}/v2/box/${this.id}/run`;
    const { body: fetchBody, headers: fetchHeaders } = await buildRunRequest(
      this._headers,
      requestBody,
      options.files,
    );

    const response = await fetch(url, {
      method: "POST",
      headers: fetchHeaders,
      body: fetchBody,
    });

    if (!response.ok) {
      const msg = await parseErrorResponse(response);
      throw new BoxError(msg, response.status);
    }

    const data = (await response.json()) as { status: string; run_id: string };
    Run._update(run, { id: data.run_id, status: "running" });

    return run;
  }

  private async _runWithRetries<T>(options: RunOptions<T>): Promise<Run<T | string>> {
    const maxRetries = options.maxRetries ?? 0;
    let lastError: Error | undefined;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await this._executeRun(options, attempt);
      } catch (e) {
        // A cancelled or timed-out run must not be retried: the caller asked for it to stop, and
        // a retry starts a second billed run they never see. Checked before wrapping, because
        // wrapping a non-Error throw would hide the name this looks for.
        if (isAbortError(e)) throw asError(e);
        lastError = asError(e);
        if (attempt < maxRetries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 30000);
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError;
  }

  private async _executeRun<T>(options: RunOptions<T>, _attempt: number): Promise<Run<T | string>> {
    const start = Date.now();
    const run = new Run<T | string>(this, "agent");
    const abortController = new AbortController();
    Run._update(run, { abortController });

    const requestBody: Record<string, unknown> = { prompt: options.prompt };
    const folder = this._getFolder();
    if (folder) requestBody.folder = folder;
    if (options.responseSchema) {
      const jsonSchema = toJsonSchema(options.responseSchema);
      if (jsonSchema) {
        requestBody.json_schema = jsonSchema;
      }
    }
    if (options.options)
      requestBody.agent_options = toBackendAgentOptions(this._agent, options.options);

    const url = `${this._baseUrl}/v2/box/${this.id}/run/stream`;
    const { body: fetchBody, headers: fetchHeaders } = await buildRunRequest(
      this._headers,
      requestBody,
      options.files,
    );

    // Only the timeout may report itself as one: Run.cancel() aborts the same controller.
    let timedOut = false;
    const timeoutId = options.timeout
      ? setTimeout(() => {
          timedOut = true;
          abortController.abort();
        }, options.timeout)
      : undefined;
    timeoutId?.unref?.();
    const clearRunTimeout = () => {
      if (timeoutId) clearTimeout(timeoutId);
    };

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: fetchHeaders,
        body: fetchBody,
        signal: abortController.signal,
      });
    } catch (error) {
      clearRunTimeout();
      throw error;
    }

    if (!response.ok) {
      try {
        const msg = await parseErrorResponse(response);
        throw new BoxError(msg, response.status);
      } finally {
        clearRunTimeout();
      }
    }

    const reader = response.body?.getReader();
    if (!reader) {
      clearRunTimeout();
      throw new BoxError("Streaming not supported");
    }

    const decoder = new TextDecoder();
    let buffer = "";
    let eventType = "";
    let eventData = "";
    let rawOutput = "";

    const processEvent = (type: string, data: string) => {
      try {
        const parsed = JSON.parse(data);
        switch (type) {
          case "run_start": {
            if (parsed.run_id) Run._update(run, { id: parsed.run_id });
            break;
          }
          case "text": {
            const text = parsed.text ?? "";
            if (text) {
              rawOutput += text;
            }
            break;
          }
          case "tool": {
            const toolCallId = resolveToolCallId(parsed);
            options.onToolUse?.({
              toolCallId,
              name: parsed.name ?? "",
              input: parsed.input ?? {},
            });
            break;
          }
          case "tool_result": {
            const toolCallId = resolveToolCallId(parsed);
            options.onToolResult?.({
              toolCallId,
              output: parsed.output,
            });
            break;
          }
          case "done": {
            Run._update(run, {
              inputTokens: parsed.input_tokens ?? 0,
              outputTokens: parsed.output_tokens ?? 0,
              cachedInputTokens: parsed.cached_input_tokens ?? 0,
              totalUsd: parsed.total_cost_usd ?? 0,
            });
            if (parsed.output) rawOutput = parsed.output;
            break;
          }
          case "error":
            throw new BoxError(parsed.error ?? "Stream error");
        }
      } catch (e) {
        if (e instanceof BoxError) throw e;
      }
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        let chunk = decoder.decode(value, { stream: true });
        chunk = chunk.replace(/\x1B\[[0-9;]*[A-Za-z]/g, "");
        buffer += chunk;

        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (let line of lines) {
          line = line.replace(/\r$/, "").replace(/^[\\\|\/\-\s]*/, "");

          if (line.startsWith("event: ")) {
            eventType = line.slice(7).trim();
          } else if (line.startsWith("data: ")) {
            eventData = line.slice(6);
          } else if ((line === "" || line.trim() === "") && eventType && eventData) {
            processEvent(eventType, eventData);
            eventType = "";
            eventData = "";
          }
        }

        if (eventType && eventData && (buffer === "" || buffer.trim() === "")) {
          processEvent(eventType, eventData);
          eventType = "";
          eventData = "";
        }
      }

      // Process remaining buffer
      if (eventType && eventData) {
        processEvent(eventType, eventData);
      }
    } catch (e) {
      if (isAbortError(e)) {
        Run._update(run, { status: "cancelled", computeMs: Date.now() - start });
        if (timedOut) throw new BoxError("Run timed out", undefined, { cause: e });
      }
      throw e;
    } finally {
      clearRunTimeout();
    }

    // Parse structured output if schema provided
    let output: T | string = rawOutput.trim();
    if (options.responseSchema) {
      try {
        const parsed = JSON.parse(output);
        output = options.responseSchema.parse(parsed);
      } catch (e) {
        throw new BoxError(
          `Failed to parse structured output: ${e instanceof Error ? e.message : e}\n\nRaw output: ${(output as string).slice(0, 500)}`,
        );
      }
    }

    Run._update(run, { result: output, status: "completed", computeMs: Date.now() - start });

    return run;
  }

  private async _stream(options: StreamOptions): Promise<StreamRun<string, Chunk>> {
    if (!options.prompt) throw new BoxError("prompt is required");

    const start = Date.now();
    const run = new StreamRun<string, Chunk>(this, "agent");
    const abortController = new AbortController();
    Run._update(run, { abortController });

    // Only the timeout may report itself as one: StreamRun.cancel() aborts the same controller.
    let timedOut = false;
    const timeoutId = options.timeout
      ? setTimeout(() => {
          timedOut = true;
          abortController.abort();
        }, options.timeout)
      : undefined;
    timeoutId?.unref?.();
    const clearStreamTimeout = () => {
      if (timeoutId) clearTimeout(timeoutId);
    };

    const folder = this._getFolder();
    const requestBody: Record<string, unknown> = { prompt: options.prompt };
    if (folder) requestBody.folder = folder;
    if (options.options)
      requestBody.agent_options = toBackendAgentOptions(this._agent, options.options);

    const url = `${this._baseUrl}/v2/box/${this.id}/run/stream`;
    let reader: ReadableStreamDefaultReader<Uint8Array>;
    try {
      const { body: fetchBody, headers: fetchHeaders } = await buildRunRequest(
        this._headers,
        requestBody,
        options.files,
      );

      const response = await fetch(url, {
        method: "POST",
        headers: fetchHeaders,
        body: fetchBody,
        signal: abortController.signal,
      });

      if (!response.ok) {
        const msg = await parseErrorResponse(response);
        throw new BoxError(msg, response.status);
      }

      const bodyReader = response.body?.getReader();
      if (!bodyReader) throw new BoxError("Streaming not supported");
      reader = bodyReader;
    } catch (e) {
      // Failing here means iterate() is never created, so its finally never clears the timeout.
      clearStreamTimeout();
      throw asError(e);
    }

    let rawOutput = "";

    const processEvent = (type: string, data: string): Chunk | null => {
      try {
        const parsed = JSON.parse(data);
        switch (type) {
          case "run_start": {
            if (parsed.run_id) Run._update(run, { id: parsed.run_id });
            const chunk: Chunk = { type: "start", runId: parsed.run_id ?? "" };
            return chunk;
          }
          case "text": {
            const text = parsed.text ?? "";
            if (text) {
              rawOutput += text;
              const chunk: Chunk = { type: "text-delta", text };
              return chunk;
            }
            return null;
          }
          case "thinking": {
            const text = parsed.text ?? "";
            if (text) {
              const chunk: Chunk = { type: "reasoning", text };
              return chunk;
            }
            return null;
          }
          case "tool": {
            const toolCallId = resolveToolCallId(parsed);
            const chunk: Chunk = {
              type: "tool-call",
              toolCallId,
              toolName: parsed.name ?? "",
              input: parsed.input ?? {},
            };
            options.onToolUse?.({
              toolCallId,
              name: parsed.name ?? "",
              input: parsed.input ?? {},
            });
            return chunk;
          }
          case "tool_result": {
            const toolCallId = resolveToolCallId(parsed);
            const chunk: Chunk = {
              type: "tool-result",
              toolCallId,
              output: parsed.output,
            };
            options.onToolResult?.({
              toolCallId,
              output: parsed.output,
            });
            return chunk;
          }
          case "done": {
            Run._update(run, {
              inputTokens: parsed.input_tokens ?? 0,
              outputTokens: parsed.output_tokens ?? 0,
              cachedInputTokens: parsed.cached_input_tokens ?? 0,
              totalUsd: parsed.total_cost_usd ?? 0,
            });
            if (parsed.output) rawOutput = parsed.output;
            const chunk: Chunk = {
              type: "finish",
              output: parsed.output ?? "",
              usage: {
                inputTokens: parsed.input_tokens ?? 0,
                outputTokens: parsed.output_tokens ?? 0,
                cachedInputTokens: parsed.cached_input_tokens ?? 0,
              },
              sessionId: parsed.session_id ?? "",
            };
            return chunk;
          }
          case "stats": {
            const chunk: Chunk = {
              type: "stats",
              cpuNs: parsed.cpu_ns ?? 0,
              memoryPeakBytes: parsed.memory_peak_bytes ?? 0,
            };
            return chunk;
          }
          case "error":
            throw new BoxError(parsed.error ?? "Stream error");
          default: {
            const chunk: Chunk = { type: "unknown", event: type, data: parsed };
            return chunk;
          }
        }
      } catch (e) {
        if (e instanceof BoxError) throw e;
        return null;
      }
    };

    async function* iterate(): AsyncGenerator<Chunk> {
      const decoder = new TextDecoder();
      let buffer = "";
      let eventType = "";
      let eventData = "";
      let finished = false;

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          let chunk = decoder.decode(value, { stream: true });
          chunk = chunk.replace(/\x1B\[[0-9;]*[A-Za-z]/g, "");
          buffer += chunk;

          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (let line of lines) {
            line = line.replace(/\r$/, "").replace(/^[\\\|\/\-\s]*/, "");

            if (line.startsWith("event: ")) {
              eventType = line.slice(7).trim();
            } else if (line.startsWith("data: ")) {
              eventData = line.slice(6);
            } else if ((line === "" || line.trim() === "") && eventType && eventData) {
              const parsed = processEvent(eventType, eventData);
              if (parsed !== null) yield parsed;
              eventType = "";
              eventData = "";
            }
          }

          if (eventType && eventData && (buffer === "" || buffer.trim() === "")) {
            const parsed = processEvent(eventType, eventData);
            if (parsed !== null) yield parsed;
            eventType = "";
            eventData = "";
          }
        }

        if (eventType && eventData) {
          const parsed = processEvent(eventType, eventData);
          if (parsed !== null) yield parsed;
        }

        finished = true;
        Run._update(run, {
          result: rawOutput.trim(),
          status: "completed",
          computeMs: Date.now() - start,
        });
      } catch (e) {
        if (isAbortError(e)) {
          Run._update(run, { status: "cancelled", computeMs: Date.now() - start });
          if (timedOut) throw new BoxError("Stream timed out", undefined, { cause: e });
          throw asError(e);
        }
        Run._update(run, {
          result: rawOutput.trim(),
          status: "failed",
          computeMs: Date.now() - start,
        });
        throw asError(e);
      } finally {
        clearStreamTimeout();
        if (!finished) {
          // Early termination (consumer break/return) — run may still be executing server-side
          if (run.status === "running") {
            Run._update(run, {
              result: rawOutput.trim(),
              status: "detached",
              computeMs: Date.now() - start,
            });
          }
        }
        // Rejects rather than throws when the stream already errored, e.g. after a cancel.
        void reader.cancel().catch(() => {});
      }
    }

    StreamRun._setIterator(run, iterate());
    return run;
  }

  // ==================== Execution ====================

  /**
   * Execute an OS-level command in the box.
   */
  private async _execCommand(command: string): Promise<Run<string>> {
    const start = Date.now();
    const folder = this._getFolder();
    const result = await this._request<ExecResult>("POST", `/v2/box/${this.id}/exec`, {
      body: { command: ["sh", "-c", command], ...(folder ? { folder } : {}) },
    });

    const run = new Run<string>(this, "command");
    Run._update(run, {
      // stderr must not shadow stdout on success (commands often emit warnings on stderr)
      result: result.exit_code === 0 ? result.output : result.error || result.output,
      stdout: result.output,
      stderr: result.error ?? "",
      status: result.exit_code === 0 ? "completed" : "failed",
      exitCode: result.exit_code,
      computeMs: Date.now() - start,
    });
    return run;
  }

  /**
   * Execute inline code (JS, TS, or Python) inside the box.
   */
  private async _execCode(options: CodeExecutionOptions): Promise<Run<string>> {
    const start = Date.now();
    const folder = this._getFolder();
    const result = await this._request<CodeExecutionResult>("POST", `/v2/box/${this.id}/code`, {
      body: {
        code: options.code,
        language: options.lang,
        ...(options.timeout !== undefined && { timeout: options.timeout }),
        ...(folder ? { folder } : {}),
      },
    });

    const run = new Run<string>(this, "code");
    Run._update(run, {
      result: result.exit_code === 0 ? result.output : result.error || result.output,
      stdout: result.output,
      stderr: result.error ?? "",
      status: result.exit_code === 0 ? "completed" : "failed",
      exitCode: result.exit_code,
      computeMs: Date.now() - start,
    });
    return run;
  }

  /**
   * Stream output from a shell command executed in the box.
   */
  private async _execStream(command: string): Promise<StreamRun<string, ExecStreamChunk>> {
    const run = new StreamRun<string, ExecStreamChunk>(this, "command");
    const start = Date.now();

    const folder = this._getFolder();
    const url = `${this._baseUrl}/v2/box/${this.id}/exec-stream`;
    const response = await fetch(url, {
      method: "POST",
      headers: { ...this._headers, "Content-Type": "application/json" },
      body: JSON.stringify({ command: ["sh", "-c", command], ...(folder ? { folder } : {}) }),
    });

    if (!response.ok) {
      const msg = await parseErrorResponse(response);
      throw new BoxError(msg, response.status);
    }

    const self = this;
    let fullOutput = "";

    async function* iterate(): AsyncGenerator<ExecStreamChunk> {
      let finished = false;
      try {
        for await (const chunk of self._parseExecStream(response)) {
          if (chunk.type === "output") {
            fullOutput += chunk.data;
          } else if (chunk.type === "exit") {
            Run._update(run, {
              exitCode: chunk.exitCode,
              status: chunk.exitCode === 0 ? "completed" : "failed",
            });
          }
          yield chunk;
        }
        finished = true;
        Run._update(run, { result: fullOutput, computeMs: Date.now() - start });
        if (run.status === "running") Run._update(run, { status: "completed" });
      } catch (e) {
        Run._update(run, {
          result: fullOutput,
          status: "failed",
          computeMs: Date.now() - start,
        });
        throw e;
      } finally {
        if (!finished && run.status === "running") {
          Run._update(run, {
            result: fullOutput,
            status: "detached",
            computeMs: Date.now() - start,
          });
        }
      }
    }

    StreamRun._setIterator(run, iterate());
    return run;
  }

  /**
   * Open a live, interactive command session over a WebSocket. Resolves once the
   * process has started (so {@link ExecSessionHandle.pid} is available); output
   * flows to the `onStdout`/`onStderr` callbacks. Node-only: the auth header is
   * set on the WebSocket handshake, which browsers cannot do.
   */
  private async _execSession(options: ExecSessionOptions): Promise<ExecSessionHandle> {
    const hasArgv = !!options.argv && options.argv.length > 0;
    if (!hasArgv && !options.cmd) {
      throw new BoxError("exec.session requires cmd or argv");
    }

    const start: Record<string, unknown> = { type: "start" };
    if (hasArgv) start.argv = options.argv;
    else start.cmd = options.cmd;
    if (options.tty) start.tty = true;
    // Default to the box's current directory (honoring cd()), matching exec.command.
    start.cwd = options.cwd ? this._resolvePath(options.cwd) : this._cwd;
    if (options.rows) start.rows = options.rows;
    if (options.cols) start.cols = options.cols;
    if (options.env) start.env = options.env;

    const wsModule = await import("ws");
    const WsCtor = (wsModule.default ??
      (wsModule as unknown as { WebSocket: unknown }).WebSocket) as new (
      url: string,
      opts: { headers: Record<string, string> },
    ) => WsLike;

    const wsUrl = this._baseUrl.replace(/^http/, "ws") + `/v2/box/${this.id}/exec-session`;
    const socket = new WsCtor(wsUrl, { headers: { ...this._headers } });

    let resolveExit!: (code: number) => void;
    const exitPromise = new Promise<number>((r) => (resolveExit = r));
    let exited = false;
    const settleExit = (code: number) => {
      if (!exited) {
        exited = true;
        resolveExit(code);
      }
    };

    const send = (obj: unknown) => socket.send(JSON.stringify(obj));

    // Output callbacks run inside the socket's "message" listener, so a throw
    // would escape the emitter as an uncaught exception and could take down the
    // host process. End the session instead, matching the Python handles.
    const dispatch = (cb: ((data: Uint8Array) => void) | undefined, data: unknown) => {
      if (!cb) return;
      try {
        cb(new Uint8Array(Buffer.from(String(data), "base64")));
      } catch {
        settleExit(-1);
        socket.close();
      }
    };

    return await new Promise<ExecSessionHandle>((resolve, reject) => {
      let started = false;
      const timer = setTimeout(() => {
        if (!started) {
          reject(new BoxError("exec.session handshake timed out"));
          try {
            socket.close();
          } catch {
            // already closing
          }
        }
      }, this._timeout);
      const failStart = (message: string) => {
        if (!started) {
          clearTimeout(timer);
          reject(new BoxError(message));
        }
      };

      socket.on("open", () => send(start));
      socket.on("error", (err: Error) => {
        failStart(`exec-session connection failed: ${err.message}`);
        settleExit(-1);
      });
      socket.on("close", () => {
        failStart("exec-session closed before start");
        settleExit(-1);
      });
      socket.on("message", (raw) => {
        let frame: Record<string, unknown>;
        try {
          frame = JSON.parse(raw.toString()) as Record<string, unknown>;
        } catch {
          return;
        }
        switch (frame.type) {
          case "started": {
            // A session whose process cannot be signaled is useless, so a
            // missing or non-positive pid fails the handshake rather than
            // handing back a handle whose kill()/terminate() go nowhere.
            const pid = typeof frame.pid === "number" ? frame.pid : 0;
            if (pid <= 0) {
              failStart("exec-session started without a usable pid");
              try {
                socket.close();
              } catch {
                // already closing
              }
              break;
            }
            started = true;
            clearTimeout(timer);
            const handle: ExecSessionHandle = {
              pid,
              execId: typeof frame.execId === "string" ? frame.execId : "",
              write: (data) => {
                if (exited) return;
                const bytes =
                  typeof data === "string" ? Buffer.from(data, "utf8") : Buffer.from(data);
                send({ type: "stdin", data: bytes.toString("base64") });
              },
              endStdin: () => {
                if (exited) return;
                send({ type: "stdin_close" });
              },
              resize: (rows, cols) => {
                if (exited) return;
                send({ type: "resize", rows, cols });
              },
              kill: (signal) => {
                if (exited) return;
                const sig = (signal ?? "TERM").trim().toUpperCase().replace(/^SIG/, "");
                if (!EXEC_SESSION_SIGNALS.has(sig)) {
                  throw new BoxError(`unsupported signal: ${signal}`);
                }
                send({ type: "signal", signal: sig });
              },
              terminate: (graceMs) => {
                if (exited) return;
                send({ type: "terminate", ...(graceMs && graceMs > 0 ? { graceMs } : {}) });
              },
              wait: () => exitPromise,
              close: () => {
                try {
                  socket.close();
                } catch {
                  // already closing
                }
              },
            };
            resolve(handle);
            break;
          }
          case "stdout":
            dispatch(options.onStdout, frame.data);
            break;
          case "stderr":
            dispatch(options.onStderr, frame.data);
            break;
          case "exit":
            settleExit(typeof frame.code === "number" ? frame.code : -1);
            socket.close();
            break;
          case "error":
            // Before start: reject session(). After start: end wait() with -1.
            if (!started) failStart(`exec-session error: ${String(frame.message)}`);
            else settleExit(-1);
            // Hang up either way. A rejected session must not leak its socket,
            // and once wait() has settled the caller considers the session over,
            // so leaving the connection open would keep the process alive.
            socket.close();
            break;
        }
      });
    });
  }

  /**
   * Stream output from inline code execution in the box.
   */
  private async _execStreamCode(
    options: CodeExecutionOptions,
  ): Promise<StreamRun<string, ExecStreamChunk>> {
    const run = new StreamRun<string, ExecStreamChunk>(this, "code");
    const start = Date.now();

    const folder = this._getFolder();
    const url = `${this._baseUrl}/v2/box/${this.id}/code-stream`;
    const response = await fetch(url, {
      method: "POST",
      headers: { ...this._headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        code: options.code,
        language: options.lang,
        ...(options.timeout !== undefined && { timeout: options.timeout }),
        ...(folder ? { folder } : {}),
      }),
    });

    if (!response.ok) {
      const msg = await parseErrorResponse(response);
      throw new BoxError(msg, response.status);
    }

    const self = this;
    let fullOutput = "";

    async function* iterate(): AsyncGenerator<ExecStreamChunk> {
      let finished = false;
      try {
        for await (const chunk of self._parseExecStream(response)) {
          if (chunk.type === "output") {
            fullOutput += chunk.data;
          } else if (chunk.type === "exit") {
            Run._update(run, {
              exitCode: chunk.exitCode,
              status: chunk.exitCode === 0 ? "completed" : "failed",
            });
          }
          yield chunk;
        }
        finished = true;
        Run._update(run, { result: fullOutput, computeMs: Date.now() - start });
        if (run.status === "running") Run._update(run, { status: "completed" });
      } catch (e) {
        Run._update(run, {
          result: fullOutput,
          status: "failed",
          computeMs: Date.now() - start,
        });
        throw e;
      } finally {
        if (!finished && run.status === "running") {
          Run._update(run, {
            result: fullOutput,
            status: "detached",
            computeMs: Date.now() - start,
          });
        }
      }
    }

    StreamRun._setIterator(run, iterate());
    return run;
  }

  /**
   * Shared parser for exec-stream / code-stream responses.
   * Reads raw text chunks and detects the trailing SSE `event: exit` boundary.
   */
  private async *_parseExecStream(response: Response): AsyncGenerator<ExecStreamChunk> {
    const reader = response.body?.getReader();
    if (!reader) throw new BoxError("Streaming not supported");

    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Check for SSE error event
        const errorIndex = buffer.indexOf("event: error\n");
        if (errorIndex !== -1) {
          const afterEvent = buffer.slice(errorIndex + "event: error\n".length);
          const dataMatch = afterEvent.match(/^data:\s*(.+)/m);
          if (dataMatch) {
            try {
              const parsed = JSON.parse(dataMatch[1]!);
              throw new BoxError(parsed.error ?? "Stream error");
            } catch (e) {
              if (e instanceof BoxError) throw e;
              throw new BoxError("Stream error");
            }
          }
          throw new BoxError("Stream error");
        }

        const exitIndex = buffer.indexOf("event: exit\n");
        if (exitIndex === -1) {
          // No complete event yet. Keep a small suffix so markers split across
          // network chunks (`event: ex` + `it\n...`) are not emitted as output.
          const outputLength = safeExecOutputLength(buffer);
          if (outputLength > 0) {
            yield { type: "output", data: buffer.slice(0, outputLength) };
            buffer = buffer.slice(outputLength);
          }
          continue;
        }

        // Yield any raw output before the exit event, keeping the marker at
        // the head of the buffer in case the event itself is still arriving.
        if (exitIndex > 0) {
          yield { type: "output", data: buffer.slice(0, exitIndex) };
          buffer = buffer.slice(exitIndex);
        }

        // The marker and its payload can land in separate network reads. A
        // complete line is required here so that a half-arrived one is not
        // parsed; returning at that point would end the stream with no exit
        // chunk at all, which is what a caller uses to learn the exit status.
        const afterEvent = buffer.slice("event: exit\n".length);
        const dataMatch = afterEvent.match(/^data:\s*(.+)\r?\n/m);
        if (!dataMatch) continue;

        try {
          const parsed = JSON.parse(dataMatch[1]!);
          yield {
            type: "exit",
            exitCode: parsed.exit_code ?? 0,
            cpuNs: parsed.cpu_ns ?? 0,
          };
        } catch {
          yield { type: "exit", exitCode: 0, cpuNs: 0 };
        }
        return;
      }

      // Stream ended — flush any remaining buffer
      if (buffer.length > 0) {
        yield* this._flushExecStreamBuffer(buffer);
      }
    } finally {
      reader.releaseLock();
    }
  }

  private *_flushExecStreamBuffer(buffer: string): Generator<ExecStreamChunk> {
    // Check for error event
    const errorIndex = buffer.indexOf("event: error\n");
    if (errorIndex !== -1) {
      const afterEvent = buffer.slice(errorIndex + "event: error\n".length);
      const dataMatch = afterEvent.match(/^data:\s*(.+)/m);
      if (dataMatch) {
        try {
          const parsed = JSON.parse(dataMatch[1]!);
          throw new BoxError(parsed.error ?? "Stream error");
        } catch (e) {
          if (e instanceof BoxError) throw e;
          throw new BoxError("Stream error");
        }
      }
      throw new BoxError("Stream error");
    }

    // Check for exit event
    const exitIndex = buffer.indexOf("event: exit\n");
    if (exitIndex !== -1) {
      if (exitIndex > 0) {
        yield { type: "output", data: buffer.slice(0, exitIndex) };
      }
      const afterEvent = buffer.slice(exitIndex + "event: exit\n".length);
      const dataMatch = afterEvent.match(/^data:\s*(.+)/m);
      if (dataMatch) {
        try {
          const parsed = JSON.parse(dataMatch[1]!);
          yield {
            type: "exit",
            exitCode: parsed.exit_code ?? 0,
            cpuNs: parsed.cpu_ns ?? 0,
          };
        } catch {
          yield { type: "exit", exitCode: 0, cpuNs: 0 };
        }
      }
    } else {
      yield { type: "output", data: buffer };
    }
  }

  // ==================== File Operations ====================

  private static readonly WORKSPACE = "/workspace/home";

  /**
   * Change the in-memory working directory.
   *
   * The cwd is tracked in the SDK, not in the box itself.
   * Every new session starts at `/workspace/home`. Calling `cd` updates the
   * path used by all subsequent file, exec, git, and agent operations.
   *
   * Verifies the target directory exists by running `ls` on the box.
   * Throws if the path does not exist.
   */
  async cd(path: string): Promise<void> {
    let newPath: string;
    if (path.startsWith("/")) {
      newPath = Box._normalizePath(path);
    } else {
      newPath = Box._normalizePath(`${this._cwd}/${path}`);
    }

    const result = await this._request<ExecResult>("POST", `/v2/box/${this.id}/exec`, {
      body: { command: ["ls", newPath] },
    });

    if (result.exit_code !== 0) {
      throw new BoxError(`cd: ${path}: No such file or directory`);
    }

    this._cwd = newPath;
  }

  /** Normalize a path by resolving `.` and `..` segments. */
  private static _normalizePath(p: string): string {
    const parts = p.split("/");
    const resolved: string[] = [];
    for (const part of parts) {
      if (part === "" || part === ".") continue;
      if (part === "..") {
        resolved.pop();
      } else {
        resolved.push(part);
      }
    }
    return "/" + resolved.join("/");
  }

  /**
   * Derive the `folder` parameter (relative to WORKSPACE) from the current working directory.
   * Returns an empty string when cwd is at the workspace root.
   */
  private _getFolder(): string {
    const prefix = Box.WORKSPACE + "/";
    if (this._cwd === Box.WORKSPACE) return "";
    if (this._cwd.startsWith(prefix)) return this._cwd.slice(prefix.length);
    // Outside workspace — pass absolute path
    return this._cwd;
  }

  private _resolvePath(p: string): string {
    if (p.startsWith("/")) return p;
    return `${this._cwd}/${p}`;
  }

  private async _readFile(
    path: string,
    options?: { encoding?: "base64"; offset?: number; length?: number },
  ): Promise<string> {
    const resolved = this._resolvePath(path);
    let url = `/v2/box/${this.id}/files/read?path=${encodeURIComponent(resolved)}`;
    if (options?.encoding) url += `&encoding=${encodeURIComponent(options.encoding)}`;
    // Presence of `length` (not its value) selects a bounded range starting at
    // offset, so an explicit length: 0 reads zero bytes rather than the whole file.
    if (options?.length !== undefined) {
      url += `&offset=${options.offset ?? 0}&length=${options.length}`;
    }
    const data = await this._request<{ content: string }>("GET", url);
    return data.content;
  }

  private async _writeFile(path: string, content: string, encoding?: "base64"): Promise<void> {
    const resolved = this._resolvePath(path);
    await this._request("POST", `/v2/box/${this.id}/files/write`, {
      body: { path: resolved, content, ...(encoding && { encoding }) },
    });
  }

  private async _listFiles(path?: string): Promise<FileEntry[]> {
    let qs = "";
    if (path) {
      const resolved = this._resolvePath(path);
      qs = `?folder=${encodeURIComponent(resolved)}`;
    } else {
      const folder = this._getFolder();
      if (folder) qs = `?folder=${encodeURIComponent(folder)}`;
    }
    const data = await this._request<{ files: FileEntry[] | null }>(
      "GET",
      `/v2/box/${this.id}/files/list${qs}`,
    );
    return data.files ?? [];
  }

  private async _statFile(path: string, follow?: boolean): Promise<FileStat> {
    const resolved = this._resolvePath(path);
    let url = `/v2/box/${this.id}/files/stat?path=${encodeURIComponent(resolved)}`;
    if (follow) url += `&follow=true`;
    return this._request<FileStat>("GET", url);
  }

  private async _makeDir(path: string, parents?: boolean): Promise<void> {
    const resolved = this._resolvePath(path);
    await this._request("POST", `/v2/box/${this.id}/files/mkdir`, {
      body: { path: resolved, parents: parents ?? false },
    });
  }

  private async _renameFile(from: string, to: string): Promise<void> {
    await this._request("POST", `/v2/box/${this.id}/files/rename`, {
      body: { from: this._resolvePath(from), to: this._resolvePath(to) },
    });
  }

  private async _removeFile(path: string, recursive?: boolean): Promise<void> {
    const resolved = this._resolvePath(path);
    await this._request("POST", `/v2/box/${this.id}/files/remove`, {
      body: { path: resolved, recursive: recursive ?? false },
    });
  }

  private async _uploadFiles(files: UploadFileEntry[]): Promise<void> {
    const fs = await this._getFs();

    const formData = new FormData();
    for (const file of files) {
      const resolved = this._resolvePath(file.destination);
      const buffer = await fs.readFile(file.path);
      formData.append("paths", resolved);
      formData.append("files", new Blob([buffer]), file.destination);
    }

    const url = `${this._baseUrl}/v2/box/${this.id}/files/upload`;
    this.log(`POST ${url}`);
    const response = await fetch(url, {
      method: "POST",
      headers: this._headers,
      body: formData,
    });

    if (!response.ok) {
      const msg = await parseErrorResponse(response);
      throw new BoxError(msg, response.status);
    }
  }

  private async _downloadFiles(remotePath?: string): Promise<void> {
    const fs = await this._getFs();
    const path = await this._getPath();

    const resolved = remotePath ? this._resolvePath(remotePath) : this._cwd;
    const dest = remotePath
      ? `./${path.basename(resolved)}`
      : this._cwd === Box.WORKSPACE
        ? "./workspace"
        : `./${path.basename(this._cwd)}`;

    const files = await this._listFiles(resolved);
    await fs.mkdir(dest, { recursive: true });

    for (const file of files) {
      if (file.is_dir) continue;
      const url = `${this._baseUrl}/v2/box/${this.id}/files/download?folder=${encodeURIComponent(file.path)}`;
      const response = await fetch(url, { headers: this._headers });
      if (!response.ok) {
        throw new BoxError(`Failed to download ${file.path}`, response.status);
      }
      const buf = Buffer.from(await response.arrayBuffer());
      await fs.writeFile(path.join(dest, file.name), buf);
    }
  }

  // ==================== Lifecycle ====================

  /**
   * Get the current box status.
   *
   * @see node_modules/@upstash/box/docs/overall/how-it-works.mdx
   */
  async getStatus(): Promise<{ status: string }> {
    return this._request<{ status: string }>("GET", `/v2/box/${this.id}/status`);
  }

  /**
   * Update the AI model configured for this box.
   */
  async configureModel(model: string): Promise<void> {
    await this._request("PUT", `/v2/box/${this.id}/config/model`, {
      body: { model },
    });
    this._model = model;
    this._isAgentConfigured = true;
  }

  /**
   * Update the custom harness configured for this box.
   *
   * The box must have been created with `agent.harness: Agent.Custom`.
   *
   * @see node_modules/@upstash/box/docs/overall/custom-agent.mdx
   */
  async configureCustomHarness(customHarness: CustomHarnessConfig): Promise<void> {
    if (this._agent !== Agent.Custom) {
      throw new BoxError("Custom harness can only be configured on custom agent boxes");
    }
    await this._request("PUT", `/v2/box/${this.id}/config/custom-runner`, {
      body: { custom_runner: customHarness },
    });
    this._isAgentConfigured = true;
  }

  /**
   * Update the network access policy for this box.
   *
   * @see node_modules/@upstash/box/docs/overall/network-policy.mdx
   */
  async updateNetworkPolicy(policy: NetworkPolicy): Promise<void> {
    await this._request("PUT", `/v2/box/${this.id}/config/network-policy`, {
      body: serializeNetworkPolicy(policy),
    });
    this._networkPolicy = policy;
  }

  /**
   * Read the current init command.
   *
   * @see node_modules/@upstash/box/docs/overall/quickstart.mdx
   */
  async getInitCommand(): Promise<string> {
    const data = await this._request<{ init_command?: string }>(
      "GET",
      `/v2/box/${this.id}/startup`,
    );
    return data.init_command ?? "";
  }

  /**
   * Set or replace the init command. On a paused box the change is stored and
   * applied on the next resume.
   *
   * @see node_modules/@upstash/box/docs/overall/quickstart.mdx
   */
  async setInitCommand(initCommand: string): Promise<void> {
    if (!initCommand) {
      throw new BoxError("initCommand is required");
    }
    await this._request("PUT", `/v2/box/${this.id}/startup`, {
      body: { init_command: initCommand },
    });
  }

  /**
   * Delete the init command.
   *
   * @see node_modules/@upstash/box/docs/overall/quickstart.mdx
   */
  async deleteInitCommand(): Promise<void> {
    await this._request("DELETE", `/v2/box/${this.id}/startup`);
  }

  /**
   * Pause the box (release compute, preserve state).
   *
   * @see node_modules/@upstash/box/docs/overall/how-it-works.mdx
   */
  async pause(): Promise<void> {
    if (this.keepAlive) {
      throw new BoxError("Keep-alive boxes cannot be paused");
    }
    await this._request("POST", `/v2/box/${this.id}/pause`);
  }

  /**
   * Resume a paused box.
   *
   * @see node_modules/@upstash/box/docs/overall/how-it-works.mdx
   */
  async resume(): Promise<void> {
    await this._request("POST", `/v2/box/${this.id}/resume`);
  }

  /**
   * Delete this box permanently.
   *
   * @see node_modules/@upstash/box/docs/overall/how-it-works.mdx
   */
  async delete(): Promise<void> {
    await this._request("DELETE", `/v2/box/${this.id}`);
  }

  /**
   * Save workspace state as a snapshot for later restore.
   * Creates the snapshot asynchronously and polls until ready.
   *
   * @see node_modules/@upstash/box/docs/overall/snapshots.mdx
   */
  async snapshot(options: { name: string }): Promise<Snapshot> {
    const data = await this._request<Snapshot>("POST", `/v2/box/${this.id}/snapshots`, {
      body: { name: options.name },
    });

    // Poll until snapshot is ready
    const maxWait = 300000;
    const start = Date.now();
    let snapshot = data;
    let attempt = 0;

    while (snapshot.status === "creating" && Date.now() - start < maxWait) {
      await new Promise((resolve) => setTimeout(resolve, pollDelay(attempt++)));
      const snapshots = await this.listSnapshots();
      const found = snapshots.find((s) => s.id === snapshot.id);
      if (found) snapshot = found;
    }

    if (snapshot.status === "creating") {
      throw new BoxError("Snapshot creation timed out");
    }
    if (snapshot.status === "error") {
      throw new BoxError("Snapshot creation failed");
    }

    return snapshot;
  }

  /**
   * List all snapshots for this box.
   *
   * @see node_modules/@upstash/box/docs/overall/snapshots.mdx
   */
  async listSnapshots(): Promise<Snapshot[]> {
    const data = await this._request<{ snapshots: Snapshot[] }>(
      "GET",
      `/v2/box/${this.id}/snapshots`,
    );
    return data.snapshots ?? [];
  }

  /**
   * Delete a snapshot.
   *
   * @see node_modules/@upstash/box/docs/overall/snapshots.mdx
   */
  async deleteSnapshot(snapshotId: string): Promise<void> {
    await this._request("DELETE", `/v2/box/${this.id}/snapshots/${requirePathId(snapshotId)}`);
  }

  /**
   * Create a new box from a saved snapshot.
   *
   * @see node_modules/@upstash/box/docs/overall/snapshots.mdx
   */
  static async fromSnapshot<TProvider = unknown>(
    snapshotId: string,
    config?: BoxConfig,
  ): Promise<Box<TProvider>> {
    const apiKey = config?.apiKey ?? process.env.UPSTASH_BOX_API_KEY;
    if (!apiKey) {
      throw new BoxError(
        "apiKey is required. Pass it in config or set UPSTASH_BOX_API_KEY env var.",
      );
    }
    const baseUrl = (
      config?.baseUrl ??
      process.env.UPSTASH_BOX_BASE_URL ??
      DEFAULT_BASE_URL
    ).replace(/\/$/, "");
    const headers: Record<string, string> = apiHeaders(apiKey, config?.enableTelemetry);
    const timeout = config?.timeout ?? 600000;
    const debug = config?.debug ?? false;

    const body: Record<string, unknown> = {
      snapshot_id: snapshotId,
    };
    if (config?.name) body.name = config.name;
    if (config?.labels?.length) body.labels = config.labels;
    if (config?.size) body.size = config.size;
    if (config?.keepAlive) body.keep_alive = true;
    if (config?.initCommand !== undefined) body.init_command = config.initCommand;
    if (config?.agent) appendAgentConfigToBody(body, config.agent);
    if (config?.runtime) body.runtime = config.runtime;
    if (config?.git?.token) body.github_token = config.git.token;
    if (config?.git?.userName) body.git_user_name = config.git.userName;
    if (config?.git?.userEmail) body.git_user_email = config.git.userEmail;
    if (config?.env) body.env_vars = config.env;
    if (config?.attachHeaders) body.attach_headers = config.attachHeaders;
    if (config?.networkPolicy) body.network_policy = serializeNetworkPolicy(config.networkPolicy);

    const response = await fetch(`${baseUrl}/v2/box/from-snapshot`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const msg = await parseErrorResponse(response);
      throw new BoxError(msg, response.status);
    }

    let data = (await response.json()) as BoxData;

    // Poll until ready
    const maxWait = 300000;
    const start = Date.now();
    let attempt = 0;

    while (data.status === "creating" && Date.now() - start < maxWait) {
      await new Promise((resolve) => setTimeout(resolve, pollDelay(attempt++)));
      const pollResponse = await fetch(`${baseUrl}/v2/box/${requirePathId(data.id)}`, { headers });
      if (pollResponse.ok) {
        data = (await pollResponse.json()) as BoxData;
      }
    }

    if (data.status === "creating") {
      throw new BoxError("Box creation from snapshot timed out");
    }
    if (data.status === "error") {
      throw new BoxError("Box creation from snapshot failed");
    }

    return new Box(data, {
      baseUrl,
      headers,
      timeout,
      debug,
      gitToken: config?.git?.token,
      isAgentConfigured: Boolean(data.model),
    });
  }

  /**
   * Get structured logs for this box.
   *
   * @see node_modules/@upstash/box/docs/overall/how-it-works.mdx
   */
  async logs(options?: { offset?: number; limit?: number }): Promise<LogEntry[]> {
    const params = new URLSearchParams();
    if (options?.offset) params.set("offset", String(options.offset));
    if (options?.limit) params.set("limit", String(options.limit));
    const qs = params.toString() ? `?${params.toString()}` : "";
    const data = await this._request<{ logs: LogEntry[] }>("GET", `/v2/box/${this.id}/logs${qs}`);
    return data.logs;
  }

  /**
   * List all runs for this box, newest first.
   *
   * @see node_modules/@upstash/box/docs/overall/how-it-works.mdx
   */
  async listRuns(): Promise<BoxRunData[]> {
    const data = await this._request<{ runs: BoxRunData[] }>("GET", `/v2/box/${this.id}/runs`);
    return data.runs;
  }

  // ==================== Internal ====================

  private log(...args: unknown[]) {
    if (this._debug) console.log("[Box]", ...args);
  }

  private async _browserCreateTab(url: string, options?: BrowserTabCreateOptions): Promise<Tab> {
    const operationTimeout = options?.timeout === 0 ? 2_147_000_000 : options?.timeout;
    const resp = await this._request<{ id: string; url?: string; title?: string }>(
      "POST",
      `/v2/box/${this.id}/browser/tabs`,
      {
        body: {
          url,
          ...(options?.waitUntil ? { wait_until: options.waitUntil } : {}),
          ...(options?.timeout !== undefined ? { timeout: options.timeout } : {}),
        },
        timeout: operationTimeout === undefined ? 60000 : Math.max(60000, operationTimeout + 5000),
      },
    );
    return new Tab(this, { id: resp.id, url: resp.url, title: resp.title });
  }

  private async _browserListTabs(): Promise<Tab[]> {
    const resp = await this._request<{ tabs?: { id: string; url?: string; title?: string }[] }>(
      "GET",
      `/v2/box/${this.id}/browser/tabs`,
      { timeout: 60000 },
    );
    return (resp.tabs ?? []).map((t) => new Tab(this, t));
  }

  private async _browserCDPUrl(): Promise<string> {
    const resp = await this._request<{ cdp_url?: string }>(
      "POST",
      `/v2/box/${this.id}/browser/connect`,
      { timeout: 60000 },
    );
    if (!resp.cdp_url) throw new BoxError("Browser connect did not return a CDP URL");
    return resp.cdp_url;
  }

  private _mapRecording(raw: Record<string, unknown>): BrowserRecording {
    const markers = Array.isArray(raw.markers) ? (raw.markers as Record<string, unknown>[]) : [];
    const id = requirePathId(String(raw.id ?? ""));
    const num = (v: unknown): number | undefined => (v == null ? undefined : Number(v));
    const expiresAtSeconds = num(raw.expires_at);
    return {
      id,
      boxId: String(raw.box_id ?? this.id),
      status: (raw.status as BrowserRecording["status"]) ?? "recording",
      startedAt: Number(raw.started_at ?? 0),
      // The API reports expires_at in epoch seconds; normalize to ms like the rest.
      expiresAt: expiresAtSeconds === undefined ? undefined : expiresAtSeconds * 1000,
      endedAt: num(raw.ended_at),
      durationMs: num(raw.duration_ms),
      sizeBytes: num(raw.size_bytes),
      segmentCount: num(raw.segment_count),
      mp4SizeBytes: num(raw.mp4_size_bytes),
      stoppedReason: raw.stopped_reason ? String(raw.stopped_reason) : undefined,
      maxDurationSeconds: num(raw.max_duration_seconds),
      markers: markers.map((m) => ({
        type: (m.type as BrowserRecordingMarker["type"]) ?? "tab_switch",
        atMs: Number(m.at_ms ?? 0),
        endMs: num(m.end_ms),
        label: m.label ? String(m.label) : undefined,
        tabId: m.tab_id ? String(m.tab_id) : undefined,
      })),
      playlistUrl: `${this._baseUrl}/v2/box/${this.id}/browser/recordings/${id}/playlist`,
    };
  }

  private async _recordingStart(
    options?: BrowserRecordingOptions,
  ): Promise<BrowserRecordingHandle> {
    const resp = await this._request<Record<string, unknown>>(
      "POST",
      `/v2/box/${this.id}/browser/recordings`,
      {
        body: options?.maxDurationSeconds
          ? { max_duration_seconds: options.maxDurationSeconds }
          : {},
        timeout: 60000,
      },
    );
    const rec = this._mapRecording(resp);
    return {
      id: rec.id,
      stop: async () => {
        // The stop endpoint is box-wide; guard so a stale handle (its recording
        // already auto-stopped) can't stop a newer recording on the same box.
        const current = await this._recordingGet(rec.id);
        if (current.status !== "recording") return current;
        return this._recordingStop();
      },
    };
  }

  private async _recordingStop(): Promise<BrowserRecording> {
    // Stopping flushes the encoder and uploads the HLS artifacts.
    const resp = await this._request<Record<string, unknown>>(
      "POST",
      `/v2/box/${this.id}/browser/recordings/stop`,
      { timeout: 180000 },
    );
    return this._mapRecording(resp);
  }

  private async _recordingList(): Promise<BrowserRecording[]> {
    const all: BrowserRecording[] = [];
    let cursor: string | undefined;
    do {
      const params = new URLSearchParams({ limit: "100" });
      if (cursor) params.set("cursor", cursor);
      const resp = await this._request<{
        recordings?: Record<string, unknown>[];
        next_cursor?: string;
      }>("GET", `/v2/box/${this.id}/browser/recordings?${params.toString()}`);
      all.push(...(resp.recordings ?? []).map((r) => this._mapRecording(r)));
      cursor = resp.next_cursor || undefined;
    } while (cursor);
    return all;
  }

  private async _recordingGet(recordingId: string): Promise<BrowserRecording> {
    const resp = await this._request<Record<string, unknown>>(
      "GET",
      `/v2/box/${this.id}/browser/recordings/${requirePathId(recordingId)}`,
    );
    return this._mapRecording(resp);
  }

  private async _recordingDownload(
    recordingId: string,
    options?: { path?: string },
  ): Promise<string> {
    const url = `${this._baseUrl}/v2/box/${this.id}/browser/recordings/${requirePathId(recordingId)}/download`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this._timeout);
    let response: Response;
    try {
      response = await fetch(url, { headers: this._headers, signal: controller.signal });
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === "AbortError") {
        throw new BoxError("Request timeout");
      }
      throw new BoxError(error instanceof Error ? error.message : "Unknown error");
    }
    try {
      if (!response.ok) {
        throw new BoxError(await parseErrorResponse(response), response.status);
      }
      // The backend serves only remuxed MP4 or legacy MPEG-TS; reject anything else.
      const contentType = (response.headers.get("content-type") ?? "")
        .split(";")[0]!
        .trim()
        .toLowerCase();
      const extension =
        contentType === "video/mp4" ? "mp4" : contentType === "video/mp2t" ? "ts" : null;
      if (!extension) {
        throw new BoxError(`Unexpected recording content type: ${contentType || "unknown"}`);
      }
      if (!response.body) {
        throw new BoxError("Streaming not supported in this environment");
      }
      const dest = options?.path ?? `./box-recording-${recordingId}.${extension}`;
      const fs = await this._getFs();
      const path = await this._getPath();
      const parent = path.dirname(dest);
      if (parent && parent !== ".") {
        await fs.mkdir(parent, { recursive: true });
      }
      // Stream to a sibling temp file, then atomically replace dest, so a failed
      // download never truncates or removes an existing file at dest.
      const tmp = `${dest}.${Math.random().toString(36).slice(2)}.tmp`;
      try {
        const [{ Readable }, { pipeline }, { createWriteStream }] = await Promise.all([
          import("node:stream"),
          import("node:stream/promises"),
          import("node:fs"),
        ]);
        await pipeline(
          Readable.fromWeb(response.body as import("node:stream/web").ReadableStream),
          createWriteStream(tmp),
        );
        await fs.rename(tmp, dest);
      } catch (err) {
        await fs.unlink(tmp).catch(() => {});
        throw new BoxError(
          `Failed to save recording ${recordingId}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
      return dest;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /** @internal — Authenticated live-view URL for a tab (used by Tab.liveViewUrl). */
  async _browserLiveViewUrl(tabId?: string): Promise<string> {
    const resp = await this._request<{ screencast_url?: string }>(
      "POST",
      `/v2/box/${this.id}/browser/screencast`,
      { body: tabId ? { tab: tabId } : {}, timeout: 60000 },
    );
    if (!resp.screencast_url) throw new BoxError("Browser screencast did not return a URL");
    return resp.screencast_url;
  }

  async _request<T>(
    method: string,
    path: string,
    options: { body?: unknown; timeout?: number } = {},
  ): Promise<T> {
    const url = `${this._baseUrl}${path}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options.timeout ?? this._timeout);

    try {
      const headers: Record<string, string> = { ...this._headers };
      let body: string | undefined;

      if (options.body) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(options.body);
      }

      this.log(`${method} ${url}`);
      const response = await fetch(url, {
        method,
        headers,
        body,
        signal: controller.signal,
      });

      this.log(`Response status: ${response.status}`);

      if (!response.ok) {
        const msg = await parseErrorResponse(response);
        throw new BoxError(msg, response.status);
      }

      const text = await response.text();
      if (!text) return {} as T;
      return JSON.parse(text) as T;
    } catch (error) {
      if (error instanceof BoxError) throw error;
      if (error instanceof Error && error.name === "AbortError") {
        throw new BoxError("Request timeout");
      }
      throw new BoxError(error instanceof Error ? error.message : "Unknown error");
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // ==================== Schedule (private, exposed via this.schedule) ====================

  private async _scheduleExec(options: ExecScheduleOptions): Promise<Schedule> {
    const body: Record<string, unknown> = {
      type: "exec",
      cron: options.cron,
      command: options.command,
      folder: options.folder ? this._resolvePath(options.folder) : this._cwd,
    };
    if (options.webhookUrl) body.webhook_url = options.webhookUrl;
    if (options.webhookHeaders) body.webhook_headers = options.webhookHeaders;
    return this._request<Schedule>("POST", `/v2/box/${this.id}/schedules`, { body });
  }

  private async _scheduleAgent(options: AgentScheduleOptions<TProvider>): Promise<Schedule> {
    const body: Record<string, unknown> = {
      type: "prompt",
      cron: options.cron,
      prompt: options.prompt,
      folder: options.folder ? this._resolvePath(options.folder) : this._cwd,
    };
    if (options.model) body.model = options.model;
    if (options.options) body.agent_options = toBackendAgentOptions(this._agent, options.options);
    if (options.timeout) body.timeout = options.timeout;
    if (options.webhookUrl) body.webhook_url = options.webhookUrl;
    if (options.webhookHeaders) body.webhook_headers = options.webhookHeaders;
    return this._request<Schedule>("POST", `/v2/box/${this.id}/schedules`, { body });
  }

  private async _scheduleList(): Promise<Schedule[]> {
    return this._request<Schedule[]>("GET", `/v2/box/${this.id}/schedules`);
  }

  private _schedulePath(id: string): string {
    return `/v2/box/${this.id}/schedules/${requirePathId(id)}`;
  }

  private async _scheduleGet(id: string): Promise<Schedule> {
    return this._request<Schedule>("GET", this._schedulePath(id));
  }

  private async _scheduleUpdate(
    id: string,
    options: UpdateScheduleOptions<TProvider>,
  ): Promise<Schedule> {
    // Partial update: only fields the caller set are sent; empty values
    // ("" / [] / {}) clear the field on the backend, null clears agent options.
    const body: Record<string, unknown> = {};
    if (options.cron !== undefined) body.cron = options.cron;
    if (options.command !== undefined) body.command = options.command;
    if (options.prompt !== undefined) body.prompt = options.prompt;
    if (options.folder !== undefined) {
      body.folder = options.folder ? this._resolvePath(options.folder) : "";
    }
    if (options.model !== undefined) body.model = options.model;
    if (options.options !== undefined) {
      body.agent_options =
        options.options === null ? null : toBackendAgentOptions(this._agent, options.options);
    }
    if (options.timeout !== undefined) body.timeout = options.timeout;
    if (options.webhookUrl !== undefined) body.webhook_url = options.webhookUrl;
    if (options.webhookHeaders !== undefined) body.webhook_headers = options.webhookHeaders;
    return this._request<Schedule>("PATCH", this._schedulePath(id), { body });
  }

  private async _schedulePause(id: string): Promise<void> {
    await this._request("POST", `${this._schedulePath(id)}/pause`);
  }

  private async _scheduleResume(id: string): Promise<void> {
    await this._request("POST", `${this._schedulePath(id)}/resume`);
  }

  private async _scheduleDelete(id: string): Promise<void> {
    await this._request("DELETE", this._schedulePath(id));
  }

  // ==================== Git (private, exposed via this.git) ====================

  private async _gitClone(options: GitCloneOptions): Promise<void> {
    // For clone the folder is the destination, so an explicit one wins over the
    // current directory; the directory does not exist yet by definition.
    const folder = options.folder ?? this._getFolder();
    await this._request("POST", `/v2/box/${this.id}/git/clone`, {
      body: {
        repo: options.repo,
        branch: options.branch,
        depth: options.depth,
        github_token: this._gitToken,
        ...(folder ? { folder } : {}),
      },
    });
  }

  private async _gitDiff(): Promise<string> {
    const folder = this._getFolder();
    const qs = folder ? `?folder=${encodeURIComponent(folder)}` : "";
    const data = await this._request<{ diff: string }>("GET", `/v2/box/${this.id}/git/diff${qs}`);
    return data.diff;
  }

  private async _gitStatus(): Promise<string> {
    const folder = this._getFolder();
    const qs = folder ? `?folder=${encodeURIComponent(folder)}` : "";
    const data = await this._request<{ status: string }>(
      "GET",
      `/v2/box/${this.id}/git/status${qs}`,
    );
    return data.status;
  }

  private async _gitCommit(options: GitCommitOptions): Promise<GitCommitResult> {
    const folder = this._getFolder();
    return this._request<GitCommitResult>("POST", `/v2/box/${this.id}/git/commit`, {
      body: {
        message: options.message,
        author_name: options.authorName,
        author_email: options.authorEmail,
        ...(folder ? { folder } : {}),
      },
    });
  }

  private async _gitUpdateConfig(options: GitConfigUpdateOptions): Promise<GitConfig> {
    if (!options.userName && !options.userEmail) {
      throw new BoxError("At least one of userName or userEmail is required");
    }

    return this._request<GitConfig>("PUT", `/v2/box/${this.id}/config/git`, {
      body: {
        git_user_name: options.userName,
        git_user_email: options.userEmail,
      },
    });
  }

  private async _gitPush(options?: { branch?: string }): Promise<void> {
    const folder = this._getFolder();
    await this._request("POST", `/v2/box/${this.id}/git/push`, {
      body: { branch: options?.branch, ...(folder ? { folder } : {}) },
    });
  }

  private async _gitCreatePR(options: GitPROptions): Promise<PullRequest> {
    const folder = this._getFolder();
    return this._request<PullRequest>("POST", `/v2/box/${this.id}/git/create-pr`, {
      body: {
        title: options.title,
        body: options.body,
        base: options.base,
        ...(options.attach?.length ? { attach: options.attach } : {}),
        ...(folder ? { folder } : {}),
      },
    });
  }

  private async _gitCreateIssue(options: GitIssueOptions): Promise<Issue> {
    const folder = this._getFolder();
    return this._request<Issue>("POST", `/v2/box/${this.id}/git/create-issue`, {
      body: {
        title: options.title,
        body: options.body,
        ...(options.attach?.length ? { attach: options.attach } : {}),
        ...(folder ? { folder } : {}),
      },
    });
  }

  private async _gitExec(options: GitExecOptions): Promise<GitExecResult> {
    const folder = this._getFolder();
    return this._request<GitExecResult>("POST", `/v2/box/${this.id}/git/exec`, {
      body: { args: options.args, ...(folder ? { folder } : {}) },
    });
  }

  private async _gitCheckout(options: GitCheckoutOptions): Promise<void> {
    const folder = this._getFolder();
    await this._request("POST", `/v2/box/${this.id}/git/checkout`, {
      body: { branch: options.branch, ...(folder ? { folder } : {}) },
    });
  }

  // ==================== Skills ====================

  private async _skillAdd(skillId: string): Promise<void> {
    await this._request("POST", `/v2/box/${this.id}/config/skills`, {
      body: { skill_id: skillId },
    });
  }

  private async _skillRemove(skillId: string): Promise<void> {
    // skill_id format: owner/repo/skill-name
    const path = skillId.split("/").map(requirePathId).join("/");
    await this._request("DELETE", `/v2/box/${this.id}/config/skills/${path}`);
  }

  private async _skillList(): Promise<string[]> {
    const data = await this._request<BoxData>("GET", `/v2/box/${this.id}`);
    return data.enabled_skills ?? [];
  }

  // ==================== Labels ====================

  private async _labelAdd(label: string): Promise<string[]> {
    const data = await this._request<{ labels?: string[] }>(
      "POST",
      `/v2/box/${this.id}/config/labels`,
      { body: { label } },
    );
    return data.labels ?? [];
  }

  private async _labelRemove(label: string): Promise<string[]> {
    const data = await this._request<{ labels?: string[] }>(
      "DELETE",
      `/v2/box/${this.id}/config/labels/${encodeURIComponent(label)}`,
    );
    return data.labels ?? [];
  }

  private async _labelList(): Promise<string[]> {
    const data = await this._request<BoxData>("GET", `/v2/box/${this.id}`);
    return data.labels ?? [];
  }

  // ==================== Public URLs ====================

  /**
   * Expose a port on a public URL. A request to the URL resumes the box if it
   * is paused and is held until the port is listening.
   *
   * @see node_modules/@upstash/box/docs/overall/preview.mdx
   */
  async getPublicURL(
    port: number,
    options?: { bearerToken?: boolean; basicAuth?: boolean },
  ): Promise<PublicURL> {
    return this._request<PublicURL>("POST", `/v2/box/${this.id}/preview`, {
      body: {
        port,
        ...(options?.bearerToken !== undefined && { bearer_token: options.bearerToken }),
        ...(options?.basicAuth !== undefined && { basic_auth: options.basicAuth }),
      },
    });
  }

  /**
   * @see node_modules/@upstash/box/docs/overall/preview.mdx
   */
  async listPublicURLs(): Promise<{ publicURLs: PublicURLListItem[] }> {
    const data = await this._request<{ previews: PublicURLListItem[] }>(
      "GET",
      `/v2/box/${this.id}/preview`,
    );
    return { publicURLs: data.previews };
  }

  /**
   * @see node_modules/@upstash/box/docs/overall/preview.mdx
   */
  async deletePublicURL(port: number): Promise<void> {
    await this._request("DELETE", `/v2/box/${this.id}/preview/${requirePathId(String(port))}`);
  }

  /**
   * @deprecated Use `getPublicURL` instead.
   *
   * @see node_modules/@upstash/box/docs/overall/preview.mdx
   */
  async getPreviewUrl(
    port: number,
    options?: { bearerToken?: boolean; basicAuth?: boolean },
  ): Promise<Preview> {
    return this.getPublicURL(port, options);
  }

  /**
   * @deprecated Use `listPublicURLs` instead.
   *
   * @see node_modules/@upstash/box/docs/overall/preview.mdx
   */
  async listPreviews(): Promise<{ previews: PublicURLListItem[] }> {
    const data = await this.listPublicURLs();
    return { previews: data.publicURLs };
  }

  /**
   * @deprecated Use `deletePublicURL` instead.
   *
   * @see node_modules/@upstash/box/docs/overall/preview.mdx
   */
  async deletePreview(port: number): Promise<void> {
    await this.deletePublicURL(port);
  }
}

// ==================== Ephemeral Box ====================

/**
 * A lightweight, short-lived box that supports only exec and file operations.
 *
 * Ephemeral boxes are created synchronously (no polling) and auto-delete after
 * the configured TTL. They do not support agent, git, or snapshot
 * operations.
 *
 * @example
 * ```ts
 * const box = await EphemeralBox.create({ runtime: "node", ttl: 3600 });
 * const run = await box.exec.command("echo hello");
 * console.log(run.result); // "hello"
 * await box.delete();
 * ```
 *
 * @see node_modules/@upstash/box/docs/overall/ephemeral-box.mdx
 */
export class EphemeralBox {
  readonly id: string;

  /** Unix timestamp (seconds) when this box will be auto-deleted. */
  readonly expiresAt: number;

  /**
   * File operations namespace
   *
   * @see node_modules/@upstash/box/docs/overall/files.mdx
   */
  readonly files: {
    /**
     * Read a file from the box. Passing `length` reads a bounded byte range
     * starting at `offset` (default 0) instead of the whole file; the server
     * rejects a `length` above 8 MiB.
     *
     * @example
     * ```ts
     * const content = await box.files.read("index.js");
     * const b64 = await box.files.read("image.png", { encoding: "base64" });
     * const head = await box.files.read("big.log", { length: 64 * 1024 });
     * ```
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    read: (
      path: string,
      options?: { encoding?: "base64"; offset?: number; length?: number },
    ) => Promise<string>;
    /**
     * Write a file to the box.
     *
     * @example
     * ```ts
     * await box.files.write({ path: "hello.txt", content: "Hello!" });
     * ```
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    write: (options: { path: string; content: string; encoding?: "base64" }) => Promise<void>;
    /**
     * List files in a directory.
     *
     * @example
     * ```ts
     * const files = await box.files.list("src");
     * ```
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    list: (path?: string) => Promise<FileEntry[]>;
    /**
     * Return filesystem metadata for a path. `follow` dereferences a final symlink (default: lstat).
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    stat: (path: string, options?: { follow?: boolean }) => Promise<FileStat>;
    /**
     * Create a directory. `parents` mirrors `mkdir -p`.
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    mkdir: (path: string, options?: { parents?: boolean }) => Promise<void>;
    /**
     * Move/rename a path.
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    rename: (from: string, to: string) => Promise<void>;
    /**
     * Remove a path. `recursive` is required to remove a directory.
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    remove: (path: string, options?: { recursive?: boolean }) => Promise<void>;
    /**
     * Upload local files to the box.
     *
     * @example
     * ```ts
     * await box.files.upload([{ path: "./local.txt", destination: "remote.txt" }]);
     * ```
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    upload: (files: UploadFileEntry[]) => Promise<void>;
    /**
     * Download files from the box to the local filesystem.
     *
     * @example
     * ```ts
     * await box.files.download({ folder: "src" });
     * ```
     *
     * @see node_modules/@upstash/box/docs/overall/files.mdx
     */
    download: (options?: { folder?: string }) => Promise<void>;
  };

  /**
   * Execution namespace — shell commands and inline code
   *
   * @see node_modules/@upstash/box/docs/overall/shell.mdx
   */
  readonly exec: {
    /**
     * @see node_modules/@upstash/box/docs/overall/shell.mdx
     */
    command: (command: string) => Promise<Run<string>>;
    /**
     * @see node_modules/@upstash/box/docs/overall/shell.mdx
     */
    code: (options: CodeExecutionOptions) => Promise<Run<string>>;
    /**
     * @see node_modules/@upstash/box/docs/overall/live-sessions.mdx
     */
    stream: (command: string) => Promise<StreamRun<string, ExecStreamChunk>>;
    /**
     * @see node_modules/@upstash/box/docs/overall/live-sessions.mdx
     */
    streamCode: (options: CodeExecutionOptions) => Promise<StreamRun<string, ExecStreamChunk>>;
    /**
     * Open a live, interactive command session over a WebSocket: stdin,
     * streamed stdout/stderr, resize, and signals. Node-only. See
     * {@link ExecSessionOptions}.
     *
     * @see node_modules/@upstash/box/docs/overall/live-sessions.mdx
     */
    session: (options: ExecSessionOptions) => Promise<ExecSessionHandle>;
  };

  /**
   * Schedule operations namespace
   *
   * @see node_modules/@upstash/box/docs/overall/schedules.mdx
   */
  readonly schedule: Box["schedule"];

  private _box: Box;

  /** @internal */
  constructor(box: Box, expiresAt: number) {
    this._box = box;
    this.id = box.id;
    this.expiresAt = expiresAt;
    this.exec = box.exec;
    this.files = box.files;
    this.schedule = box.schedule;
  }

  /**
   * The current working directory tracked in the SDK.
   * Every new session starts at `/workspace/home`.
   */
  /**
   * Current network access policy for this box.
   *
   * @see node_modules/@upstash/box/docs/overall/network-policy.mdx
   */
  get networkPolicy(): NetworkPolicy {
    return this._box.networkPolicy;
  }

  get cwd(): string {
    return this._box.cwd;
  }

  /**
   * Change the in-memory working directory.
   *
   * The cwd is tracked in the SDK, not in the box itself.
   * Verifies the target directory exists by running `ls` on the box.
   * Throws if the path does not exist.
   */
  async cd(path: string): Promise<void> {
    return this._box.cd(path);
  }

  /**
   * Get the current box status.
   *
   * @see node_modules/@upstash/box/docs/overall/ephemeral-box.mdx
   */
  async getStatus(): Promise<{ status: string }> {
    return this._box.getStatus();
  }

  /**
   * Delete this ephemeral box before its TTL expires.
   *
   * @see node_modules/@upstash/box/docs/overall/ephemeral-box.mdx
   */
  async delete(): Promise<void> {
    return this._box.delete();
  }

  /**
   * Save workspace state as a snapshot for later restore.
   * Creates the snapshot asynchronously and polls until ready.
   *
   * @see node_modules/@upstash/box/docs/overall/snapshots.mdx
   */
  async snapshot(options: { name: string }): Promise<Snapshot> {
    return this._box.snapshot(options);
  }

  /**
   * List all snapshots for this box.
   *
   * @see node_modules/@upstash/box/docs/overall/snapshots.mdx
   */
  async listSnapshots(): Promise<Snapshot[]> {
    return this._box.listSnapshots();
  }

  /**
   * Delete a snapshot.
   *
   * @see node_modules/@upstash/box/docs/overall/snapshots.mdx
   */
  async deleteSnapshot(snapshotId: string): Promise<void> {
    return this._box.deleteSnapshot(snapshotId);
  }

  /**
   * Create a new ephemeral box.
   *
   * Ephemeral boxes are ready immediately — no polling required.
   * They auto-delete after the configured TTL (default: 3 days).
   *
   * @example
   * ```ts
   * // Node.js runtime with 1 hour TTL
   * const box = await EphemeralBox.create({ runtime: "node", ttl: 3600 });
   *
   * // Python runtime with 30 min TTL
   * const box = await EphemeralBox.create({ runtime: "python", ttl: 1800 });
   *
   * // Default runtime and max TTL
   * const box = await EphemeralBox.create();
   * ```
   *
   * @see node_modules/@upstash/box/docs/overall/ephemeral-box.mdx
   */
  static async create(config?: EphemeralBoxConfig): Promise<EphemeralBox> {
    const apiKey = config?.apiKey ?? process.env.UPSTASH_BOX_API_KEY;
    if (!apiKey) {
      throw new BoxError(
        "apiKey is required. Pass it in config or set UPSTASH_BOX_API_KEY env var.",
      );
    }

    const baseUrl = (
      config?.baseUrl ??
      process.env.UPSTASH_BOX_BASE_URL ??
      DEFAULT_BASE_URL
    ).replace(/\/$/, "");
    const headers: Record<string, string> = apiHeaders(apiKey, config?.enableTelemetry);
    const timeout = config?.timeout ?? 600000;
    const debug = config?.debug ?? false;

    const body: Record<string, unknown> = { ephemeral: true };
    if (config?.name) body.name = config.name;
    if (config?.labels?.length) body.labels = config.labels;
    if (config?.size) body.size = config.size;
    if (config?.ttl !== undefined) body.ttl = config.ttl;
    if (config?.runtime) body.runtime = config.runtime;
    if (config?.env) body.env_vars = config.env;
    if (config?.attachHeaders) body.attach_headers = config.attachHeaders;
    if (config?.networkPolicy) body.network_policy = serializeNetworkPolicy(config.networkPolicy);

    const response = await fetch(`${baseUrl}/v2/box`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const msg = await parseErrorResponse(response);
      throw new BoxError(msg, response.status);
    }

    const data = (await response.json()) as EphemeralBoxData;

    const box = new Box(data, {
      baseUrl,
      headers,
      timeout,
      debug,
    });

    return new EphemeralBox(box, data.expires_at);
  }

  /**
   * Create an ephemeral box from a snapshot.
   *
   * Ephemeral boxes are ready immediately — no polling required.
   * They auto-delete after the configured TTL (default: 3 days).
   *
   * @example
   * ```ts
   * const box = await EphemeralBox.fromSnapshot("snap-abc123", { ttl: 3600 });
   * ```
   *
   * @see node_modules/@upstash/box/docs/overall/ephemeral-box.mdx
   */
  static async fromSnapshot(
    snapshotId: string,
    config?: EphemeralBoxConfig,
  ): Promise<EphemeralBox> {
    const apiKey = config?.apiKey ?? process.env.UPSTASH_BOX_API_KEY;
    if (!apiKey) {
      throw new BoxError(
        "apiKey is required. Pass it in config or set UPSTASH_BOX_API_KEY env var.",
      );
    }

    const baseUrl = (
      config?.baseUrl ??
      process.env.UPSTASH_BOX_BASE_URL ??
      DEFAULT_BASE_URL
    ).replace(/\/$/, "");
    const headers: Record<string, string> = apiHeaders(apiKey, config?.enableTelemetry);
    const timeout = config?.timeout ?? 600000;
    const debug = config?.debug ?? false;

    const body: Record<string, unknown> = {
      snapshot_id: snapshotId,
      ephemeral: true,
    };
    if (config?.name) body.name = config.name;
    if (config?.labels?.length) body.labels = config.labels;
    if (config?.size) body.size = config.size;
    if (config?.ttl !== undefined) body.ttl = config.ttl;
    if (config?.runtime) body.runtime = config.runtime;
    if (config?.env) body.env_vars = config.env;
    if (config?.attachHeaders) body.attach_headers = config.attachHeaders;
    if (config?.networkPolicy) body.network_policy = serializeNetworkPolicy(config.networkPolicy);

    const response = await fetch(`${baseUrl}/v2/box/from-snapshot`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const msg = await parseErrorResponse(response);
      throw new BoxError(msg, response.status);
    }

    const data = (await response.json()) as EphemeralBoxData;

    const box = new Box(data, {
      baseUrl,
      headers,
      timeout,
      debug,
    });

    return new EphemeralBox(box, data.expires_at);
  }

  /**
   * Get an existing ephemeral box by name
   *
   * @see node_modules/@upstash/box/docs/overall/how-it-works.mdx
   */
  static getByName = Box.get;

  /**
   * Delete specific boxes by ID.
   */
  static delete = Box.delete;

  /**
   * Delete snapshots for the authenticated user.
   */
  static deleteSnapshots = Box.deleteSnapshots;
}

// ==================== Helpers ====================

/** @internal — Convert a Zod schema to a JSON Schema object for the API's json_schema parameter */
export function toJsonSchema(
  schema: BrowserExtractSchema<unknown>,
): Record<string, unknown> | null {
  try {
    const result =
      "_zod" in schema
        ? (zod4ToJsonSchema as (schema: unknown) => unknown)(schema)
        : zodToJsonSchemaLib(schema as Parameters<typeof zodToJsonSchemaLib>[0]);
    // Strip the $schema meta key — the API only needs the schema body
    const { $schema: _, ...jsonSchema } = result as Record<string, unknown>;
    return Object.keys(jsonSchema).length > 0 ? jsonSchema : null;
  } catch {
    // Not a Zod schema or conversion failed
  }
  return null;
}

/** Serialize a NetworkPolicy into the API wire format. */
function serializeNetworkPolicy(policy: NetworkPolicy): Record<string, unknown> {
  if (policy.mode === "custom") {
    return {
      mode: policy.mode,
      allowed_domains: policy.allowedDomains,
      allowed_cidrs: policy.allowedCidrs,
      denied_cidrs: policy.deniedCidrs,
    };
  }
  return { mode: policy.mode };
}

/** Deserialize the API wire format into a NetworkPolicy. */
function deserializeNetworkPolicy(raw: BoxData["network_policy"]): NetworkPolicy {
  if (!raw) {
    return { mode: "allow-all" };
  }
  if (raw.mode === "custom") {
    return {
      mode: "custom",
      allowedDomains: raw.allowed_domains,
      allowedCidrs: raw.allowed_cidrs,
      deniedCidrs: raw.denied_cidrs,
    };
  }
  return { mode: raw.mode };
}

/** Check whether PromptFiles are local file paths (string[]) or base64 data objects. */
function isFilePaths(files: PromptFiles): files is string[] {
  return typeof files[0] === "string";
}

const MIME_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".csv": "text/csv",
  ".txt": "text/plain",
  ".json": "application/json",
  ".xml": "application/xml",
  ".html": "text/html",
  ".md": "text/markdown",
  ".ts": "text/plain",
  ".js": "text/plain",
  ".py": "text/plain",
};

/**
 * Build a multipart FormData body from run options + local file paths.
 * All options are sent as form fields; files as binary parts.
 */
async function buildMultipartBody(
  requestBody: Record<string, unknown>,
  filePaths: string[],
): Promise<FormData> {
  const [fs, path] = await Promise.all([import("node:fs/promises"), import("node:path")]);

  const formData = new FormData();

  // Add all scalar fields
  for (const [key, value] of Object.entries(requestBody)) {
    if (value === undefined) continue;
    if (typeof value === "string") {
      formData.append(key, value);
    } else {
      formData.append(key, JSON.stringify(value));
    }
  }

  // Add files as binary parts
  for (const filePath of filePaths) {
    const buffer = await fs.readFile(filePath);
    const filename = path.basename(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const mimeType = MIME_TYPES[ext] ?? "application/octet-stream";
    formData.append("files", new Blob([buffer], { type: mimeType }), filename);
  }

  return formData;
}

/**
 * Build the fetch body + headers for a run request.
 * - file paths → multipart FormData
 * - base64 objects → JSON with `files` array
 * - no files → plain JSON
 */
async function buildRunRequest(
  baseHeaders: Record<string, string>,
  requestBody: Record<string, unknown>,
  files?: PromptFiles,
): Promise<{ body: string | FormData; headers: Record<string, string> }> {
  if (files?.length) {
    if (isFilePaths(files)) {
      return {
        body: await buildMultipartBody(requestBody, files),
        headers: { ...baseHeaders },
      };
    }
    requestBody.files = files.map((f) => ({
      data: f.data,
      media_type: f.mediaType,
      filename: f.filename,
    }));
  }
  return {
    body: JSON.stringify(requestBody),
    headers: { ...baseHeaders, "Content-Type": "application/json" },
  };
}

/** @internal */
export async function parseErrorResponse(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as ErrorResponse;
    return data.error ?? `Request failed with status ${response.status}`;
  } catch {
    return `Request failed with status ${response.status}`;
  }
}
