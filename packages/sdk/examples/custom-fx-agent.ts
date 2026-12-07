import { Agent, Box } from "@upstash/box";

// fx custom agent harness (fx.sh)
//
// fx is an open-source coding agent CLI from Vercel Labs, shipped as one
// native binary. The harness runs `fx acp` (fx's Agent Client Protocol server
// over stdio) and translates its session updates into box-sse-v1 events.
// Box sessions map to fx sessions. MCP servers are passed to fx's session,
// images go to fx as image content, text files are inlined, and other files
// are saved under /workspace/home/.box-attachments.
//
// Needs AI_GATEWAY_API_KEY, a Vercel AI Gateway key. The model is a gateway
// model id, e.g. "anthropic/claude-sonnet-5.5" or "openai/gpt-6.2-sol".
//
// Cost is reported as 0: fx reports token counts but no price. Gateway spend
// is in the Vercel dashboard or `fx usage`.

const FX_VERSION = "v0.0.18";

const agentSource = String.raw`
import { spawn } from "child_process";
import { randomUUID } from "crypto";
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "fs";
import { basename, dirname } from "path";
import { createInterface } from "readline";

// Box starts the harness in the directory chosen with box.cd()
const WORK_DIR = process.env.WORK_DIR || process.cwd();
const HOME_DIR = "/workspace/home";
const FX_BIN = "/home/boxuser/.local/bin/fx";
const ATTACHMENTS_DIR = HOME_DIR + "/.box-attachments";
const MCP_CONFIG_PATH = HOME_DIR + "/.box-internal/mcp-config.json";

// Box calls: <command> <args> -p <prompt> --model <model> --stream [--session <id>]
// Read in order, so a prompt like "--session" stays a prompt.
const opts = {};
for (let i = 2; i < process.argv.length; i++) {
  const arg = process.argv[i];
  if (arg === "-p" || arg === "--model" || arg === "--session") opts[arg] = process.argv[++i];
}
const prompt = opts["-p"] ?? "";
const model = opts["--model"];
const resume = opts["--session"];

// Resolves once the event is written, so it isn't cut off by process.exit()
const emit = (event, data) =>
  new Promise((resolve) => process.stdout.write("event: " + event + "\ndata: " + JSON.stringify(data) + "\n\n", resolve));

const TEXT_TYPES = ["application/json", "application/javascript", "application/typescript",
  "application/xml", "application/yaml", "application/toml", "application/sql", "image/svg+xml"];
// The image types fx accepts as image blocks
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];
const isText = (mime) => mime.startsWith("text/") || TEXT_TYPES.includes(mime);

// PNG, JPEG, GIF and WebP go to fx as ACP image blocks, text files (and SVG)
// are inlined, other files (PDFs, other images) are saved so fx can read them by path.
function buildPrompt(base) {
  const filesPath = process.env.PROMPT_FILES_PATH;
  if (!filesPath) return [{ type: "text", text: base }];
  const files = JSON.parse(readFileSync(filesPath, "utf-8"));
  try { unlinkSync(filesPath); } catch {}
  const fence = String.fromCharCode(96, 96, 96);
  let text = base;
  const images = [];
  files.forEach((f, i) => {
    const name = basename(f.filename || "file-" + i);
    const data = Buffer.from(f.data, "base64");
    // fx checks mimeType against the bytes, so drop parameters like "; name=x"
    const mime = f.media_type.split(";")[0].trim().toLowerCase();
    if (IMAGE_TYPES.includes(mime)) {
      images.push({ type: "image", data: f.data, mimeType: mime });
    } else if (isText(mime)) {
      text += "\n\nAttached file: " + name + "\n" + fence + "\n" + data.toString("utf-8") + "\n" + fence;
    } else {
      const dir = ATTACHMENTS_DIR + "/" + randomUUID();
      mkdirSync(dir, { recursive: true });
      writeFileSync(dir + "/" + name, data);
      text += "\n\nAttached file: " + dir + "/" + name;
    }
  });
  return [{ type: "text", text }, ...images];
}

// fx needs an absolute path for stdio MCP servers; npx sits next to node
const NPX = [dirname(process.execPath) + "/npx", "/usr/local/bin/npx", "/usr/bin/npx"].find(existsSync) ?? "npx";

// Box's MCP config in ACP's shape: stdio servers for npm packages, http for URLs.
function mcpServers() {
  let servers;
  try { servers = JSON.parse(readFileSync(MCP_CONFIG_PATH, "utf-8")); } catch { return []; }
  const pairs = (obj) => Object.entries(obj ?? {}).map(([name, value]) => ({ name, value }));
  return servers.map((s) => s.source === "npm"
    ? { name: s.name, command: NPX, args: ["-y", s.package_or_url, ...(s.args ?? [])], env: pairs(s.headers) }
    : { type: "http", name: s.name, url: s.package_or_url, headers: pairs(s.headers) });
}

if (process.env.JSON_SCHEMA) console.error("[fx] Warning: JSON_SCHEMA is not supported by the fx harness");
if (process.env.AGENT_OPTIONS) console.error("[fx] Warning: AGENT_OPTIONS are not supported by the fx harness");

// The box is the sandbox, so fx runs with its own permission checks off.
const fx = spawn(FX_BIN, ["acp", "--full-access", ...(model && model !== "custom" ? ["--model", model] : [])], {
  cwd: WORK_DIR,
  stdio: ["pipe", "pipe", "pipe"],
});

let stderr = "";
fx.stderr.on("data", (d) => { stderr = (stderr + d).slice(-4000); });

// Minimal JSON-RPC client over fx's stdin/stdout
let nextId = 0;
const pending = new Map();
const send = (msg) => fx.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...msg }) + "\n");
const request = (method, params) => new Promise((resolve, reject) => {
  if (fxError) return reject(fxError);
  const id = ++nextId;
  pending.set(id, { resolve, reject });
  send({ id, method, params });
});
const rejectAll = (error) => {
  for (const { reject } of pending.values()) reject(error);
  pending.clear();
};

let sessionId = resume ?? "";
let output = "";
const tools = new Map();

const toolText = (content) => (content ?? [])
  .map((c) => (c.type === "content" && c.content?.type === "text" ? c.content.text : c.type === "diff" ? "edited " + c.path : ""))
  .filter(Boolean).join("\n");

function onUpdate(u) {
  if (u.sessionUpdate === "agent_message_chunk" && u.content?.type === "text") {
    output += u.content.text;
    emit("text", { text: u.content.text });
  } else if (u.sessionUpdate === "notice") {
    // fx's own notices (e.g. skill discovery warnings), kept out of the answer
    console.error("[fx] " + u.severity + ": " + u.title);
  } else if (u.sessionUpdate === "agent_thought_chunk" && u.content?.type === "text") {
    emit("thinking", { text: u.content.text });
  } else if (u.sessionUpdate === "tool_call") {
    // Keep only the text after the last tool call as the run's output
    output = "";
    tools.set(u.toolCallId, u);
    emit("tool", { name: u.name ?? u.title ?? u.kind, toolCallId: u.toolCallId, input: u.rawInput ?? {} });
  } else if (u.sessionUpdate === "tool_call_update" && (u.status === "completed" || u.status === "failed")) {
    if (!tools.has(u.toolCallId)) return;
    tools.delete(u.toolCallId);
    emit("tool_result", { toolCallId: u.toolCallId, output: toolText(u.content), is_error: u.status === "failed" });
  }
}

createInterface({ input: fx.stdout }).on("line", (line) => {
  let msg;
  try { msg = JSON.parse(line); } catch { return; }
  if (msg.method && msg.id != null) {
    // fx asks nothing of the client in --full-access mode
    send({ id: msg.id, error: { code: -32601, message: "Method not supported: " + msg.method } });
  } else if (msg.method === "session/update") {
    onUpdate(msg.params.update);
  } else if (msg.id != null && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(rpcError(msg.error));
    else resolve(msg.result);
  } else if (msg.id === null && msg.error) {
    // A connection-level error (e.g. a prompt over fx's 8 MiB limit) has no request id
    rejectAll(rpcError(msg.error));
  }
});

function rpcError(e) {
  return new Error(e.message + (e.data ? ": " + JSON.stringify(e.data) : ""));
}

// A failed spawn (e.g. fx not installed) emits "error", not "close"
let fxError;
const onFxError = (e) => {
  fxError ??= new Error("fx failed: " + e.message);
  rejectAll(fxError);
};
fx.on("error", onFxError);
fx.stdin.on("error", onFxError);

fx.on("close", (code) => {
  rejectAll(new Error("fx exited with code " + code + ": " + stderr.trim().split("\n").slice(-5).join("\n")));
});

process.on("SIGTERM", () => {
  if (sessionId) send({ method: "session/cancel", params: { sessionId } });
  setTimeout(() => fx.kill("SIGTERM"), 2000);
});

const usage = { input_tokens: 0, output_tokens: 0, cached_input_tokens: 0, total_cost_usd: 0 };

try {
  await request("initialize", {
    protocolVersion: 1,
    clientCapabilities: {
      fs: { readTextFile: false, writeTextFile: false },
      terminal: false,
      // fx sends its own notices as notice updates, not as assistant text
      session: { notices: {} },
    },
  });

  if (resume) {
    // session/resume restores the session without replaying its history (session/load would)
    await request("session/resume", { sessionId: resume, cwd: WORK_DIR, mcpServers: mcpServers() });
  } else {
    sessionId = (await request("session/new", { cwd: WORK_DIR, mcpServers: mcpServers() })).sessionId;
  }

  const result = await request("session/prompt", { sessionId, prompt: buildPrompt(prompt) });

  // fx's inputTokens include cache reads; Box counts them separately
  const u = result.usage ?? {};
  usage.cached_input_tokens = u.cacheReadTokens ?? 0;
  usage.input_tokens = Math.max(0, (u.inputTokens ?? 0) - usage.cached_input_tokens);
  usage.output_tokens = u.outputTokens ?? 0;

  // Anything but end_turn (refused, cancelled, max_output_tokens,
  // max_model_turns, yielded) is a declined or partial answer
  if (result.stopReason !== "end_turn") {
    throw new Error("fx stopped: " + result.stopReason + (output.trim() ? "\n\nPartial output:\n" + output.trim() : ""));
  }
  await emit("done", { output: output.trim(), ...usage, session_id: sessionId });
  fx.kill();
  process.exit(0);
} catch (error) {
  await emit("error", { error: error instanceof Error ? error.message : String(error), ...usage, session_id: sessionId });
  fx.kill();
  process.exit(1);
}
`;

const box = await Box.create({
  apiKey: process.env.UPSTASH_BOX_API_KEY!,
  baseUrl: process.env.UPSTASH_BOX_BASE_URL,
  runtime: "node",
  agent: {
    harness: Agent.Custom,
    model: "anthropic/claude-sonnet-5.5",
    customHarness: {
      command: "node",
      args: ["/workspace/home/custom-fx-agent.mjs"],
      protocol: "box-sse-v1",
    },
  },
  env: {
    AI_GATEWAY_API_KEY: process.env.AI_GATEWAY_API_KEY!,
  },
});

console.log(`Created box: ${box.id}`);

try {
  console.log("Installing fx...");
  const install = await box.exec.command(
    `curl -fsSL https://fx.sh/setup.sh -o /tmp/fx-setup.sh && bash /tmp/fx-setup.sh ${FX_VERSION}`,
  );
  if (install.exitCode !== 0) throw new Error(`fx install failed: ${install.result}`);

  await box.files.write({
    path: "custom-fx-agent.mjs",
    content: agentSource,
  });

  console.log("\n=== Turn 1 ===");
  const run1 = await box.agent.run({
    prompt: "Create a file called hello.txt with the content 'Hello from fx!'",
  });
  console.log(run1.result);

  console.log("\n=== Turn 2 (follow-up) ===");
  const stream = await box.agent.stream({
    prompt: "Now read back the file you just created.",
  });
  for await (const chunk of stream) {
    if (chunk.type === "text-delta") process.stdout.write(chunk.text);
  }
  console.log();
} finally {
  await box.delete();
  console.log("\nBox deleted.");
}
