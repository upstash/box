import { Agent, Box } from "@upstash/box";

// Freehand custom agent harness (github.com/microsoft/FreeHand)
//
// Freehand is an open-source coding agent CLI from Microsoft Research. It gives
// the model one bash tool and lets it manage its own context. The harness runs
// `freehand -p --json` and translates its JSON events into box-sse-v1 events.
// Box sessions map to Freehand sessions (`--resume`). A Freehand session stays
// in the folder it started in, so a follow-up after box.cd() still runs there.
//
// Pass only the API key for the provider you use:
//   Anthropic → ANTHROPIC_API_KEY  (model "anthropic/claude-sonnet-5-5")
//   OpenAI    → OPENAI_API_KEY     (model "openai/gpt-6.1-sol")
//
// MCP servers are written to Freehand's config; the model reaches them with
// `freehand mcp` commands. Text files are inlined into the prompt, other files
// are saved under /workspace/home/.box-attachments. AGENT_OPTIONS are merged
// into Freehand's config.json, e.g. {"reasoning_effort": "medium"}.
//
// Freehand passes the keys in its environment on to the commands the model runs.

const FREEHAND_VERSION = "0.1.5";

const agentSource = String.raw`
import { spawn } from "child_process";
import { randomUUID } from "crypto";
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "fs";
import { basename } from "path";
import { createInterface } from "readline";

// Box starts the harness in the directory chosen with box.cd()
const WORK_DIR = process.env.WORK_DIR || process.cwd();
const HOME_DIR = "/workspace/home";
const FREEHAND_BIN = "/home/boxuser/.local/bin/freehand";
const FREEHAND_HOME = "/home/boxuser/.freehand";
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
const isText = (mime) => mime.startsWith("text/") || TEXT_TYPES.includes(mime);

// Text files are inlined, other files are saved so Freehand can read them by path.
function buildPrompt(base) {
  const filesPath = process.env.PROMPT_FILES_PATH;
  if (!filesPath) return base;
  const files = JSON.parse(readFileSync(filesPath, "utf-8"));
  try { unlinkSync(filesPath); } catch {}
  const fence = String.fromCharCode(96, 96, 96);
  let text = base;
  files.forEach((f, i) => {
    const name = basename(f.filename || "file-" + i);
    const data = Buffer.from(f.data, "base64");
    if (isText(f.media_type.split(";")[0].trim().toLowerCase())) {
      text += "\n\nAttached file: " + name + "\n" + fence + "\n" + data.toString("utf-8") + "\n" + fence;
    } else {
      const dir = ATTACHMENTS_DIR + "/" + randomUUID();
      mkdirSync(dir, { recursive: true });
      writeFileSync(dir + "/" + name, data);
      text += "\n\nAttached file: " + dir + "/" + name;
    }
  });
  return text;
}

// "anthropic/<id>" → Anthropic Messages, "openai/<id>" → OpenAI Responses
function providerConfig() {
  if (!model || model === "custom") return {};
  const slash = model.indexOf("/");
  const prefix = slash === -1 ? "anthropic" : model.slice(0, slash);
  const id = slash === -1 ? model : model.slice(slash + 1);
  const provider = { anthropic: "anthropic", openai: "openai-responses" }[prefix];
  if (!provider) throw new Error("Unsupported Freehand provider: " + prefix);
  return { provider, model: id, auth: "api_key" };
}

// Box's MCP config in Freehand's shape: a process for npm packages, HTTP for URLs.
function mcpServers() {
  let servers;
  try { servers = JSON.parse(readFileSync(MCP_CONFIG_PATH, "utf-8")); } catch { return undefined; }
  const out = {};
  for (const s of servers) {
    out[s.name] = s.source === "npm"
      ? { command: "npx", args: ["-y", s.package_or_url, ...(s.args ?? [])], env: s.headers ?? {} }
      : { url: s.package_or_url, headers: s.headers ?? {} };
  }
  return out;
}

function agentOptions() {
  if (!process.env.AGENT_OPTIONS) return {};
  try {
    return JSON.parse(process.env.AGENT_OPTIONS);
  } catch (e) {
    console.error("[freehand] Warning: Failed to parse AGENT_OPTIONS: " + e.message);
    return {};
  }
}

function sessionTotals(id) {
  try { return JSON.parse(readFileSync(FREEHAND_HOME + "/sessions/" + id + "/.state/meta.json", "utf-8")); } catch { return {}; }
}

if (process.env.JSON_SCHEMA) console.error("[freehand] Warning: JSON_SCHEMA is not supported by the Freehand harness");

const usage = { input_tokens: 0, output_tokens: 0, cached_input_tokens: 0, total_cost_usd: 0 };
let sessionId = resume ?? "";

try {
  // Freehand has no project config; each run writes the user config it needs
  mkdirSync(FREEHAND_HOME, { recursive: true });
  const options = agentOptions();
  writeFileSync(FREEHAND_HOME + "/config.json", JSON.stringify({
    ...providerConfig(),
    mcp_servers: mcpServers(),
    ...options,
  }, null, 2));

  // Freehand reports the session's running totals; remember them to report this run only
  const before = resume ? sessionTotals(resume) : {};

  // A resumed session keeps its own config, but takes --effort from the command line.
  // The prompt goes through stdin: it can be larger than one argument may be, or look like a flag.
  const args = ["--json", ...(resume ? ["--resume", resume] : []),
    ...(options.reasoning_effort ? ["--effort", options.reasoning_effort] : []), "-p", "-"];
  const fh = spawn(FREEHAND_BIN, args, { cwd: WORK_DIR, stdio: ["pipe", "pipe", "pipe"] });
  fh.stdin.on("error", () => {});
  fh.stdin.end(buildPrompt(prompt));

  let stderr = "";
  fh.stderr.on("data", (d) => { stderr = (stderr + d).slice(-4000); });
  process.on("SIGTERM", () => fh.kill("SIGTERM"));

  let result;
  // Freehand's tool events carry no id; tool_end closes the oldest open call of that name
  const open = [];

  createInterface({ input: fh.stdout }).on("line", (line) => {
    let e;
    try { e = JSON.parse(line); } catch { return; }
    if (e.type === "session") {
      sessionId = e.id;
    } else if (e.type === "text") {
      emit("text", { text: e.delta });
    } else if (e.type === "reasoning" && e.delta) {
      emit("thinking", { text: e.delta });
    } else if (e.type === "tool_start") {
      const toolCallId = randomUUID();
      open.push({ name: e.name, toolCallId });
      emit("tool", { name: e.name, toolCallId, input: e.args ?? {} });
    } else if (e.type === "tool_end") {
      const i = open.findIndex((t) => t.name === e.name);
      if (i === -1) return;
      const [{ toolCallId }] = open.splice(i, 1);
      emit("tool_result", { toolCallId, output: String(e.result ?? ""), is_error: !/\[exit 0,/.test(String(e.result ?? "")) });
    } else if (e.type === "result") {
      result = e;
    }
  });

  const code = await new Promise((resolve, reject) => {
    fh.on("error", (err) => reject(new Error("Freehand failed to start: " + err.message)));
    fh.on("close", resolve);
  });

  // Freehand's input_tokens include cache reads and writes; Box counts reads separately
  const u = result?.usage ?? {};
  const delta = (k) => Math.max(0, (u[k] ?? 0) - (before[k] ?? 0));
  usage.cached_input_tokens = delta("cached_tokens");
  usage.input_tokens = Math.max(0, delta("input_tokens") - usage.cached_input_tokens);
  usage.output_tokens = delta("output_tokens");
  usage.total_cost_usd = delta("cost_usd");

  // "done" (a new session) and "replied" (a resumed one) end with an answer; any
  // other status (error, stopped_max_turns, stopped_refusal...) is a stop
  const ok = result && (result.status === "done" || result.status === "replied");
  if (!ok || code !== 0) {
    const reason = result?.summary || stderr.trim().split("\n").slice(-5).join("\n");
    throw new Error("Freehand stopped (" + (result?.status ?? "exit " + code) + "): " + reason);
  }
  // The summary is Freehand's final reply; streamed text can include attempts it retried
  await emit("done", { output: (result.summary ?? "").trim(), ...usage, session_id: sessionId });
  process.exit(0);
} catch (error) {
  await emit("error", { error: error instanceof Error ? error.message : String(error), ...usage, session_id: sessionId });
  process.exit(1);
}
`;

const box = await Box.create({
  apiKey: process.env.UPSTASH_BOX_API_KEY!,
  baseUrl: process.env.UPSTASH_BOX_BASE_URL,
  runtime: "node",
  agent: {
    harness: Agent.Custom,
    model: "anthropic/claude-sonnet-5-5",
    customHarness: {
      command: "node",
      args: ["/workspace/home/custom-freehand-agent.mjs"],
      protocol: "box-sse-v1",
    },
  },
  // Only the selected provider's key: Freehand passes its keys on to the model's commands
  env: {
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY!,
  },
});

console.log(`Created box: ${box.id}`);

try {
  // uv installs Freehand with its own Python 3.12
  console.log("Installing Freehand...");
  const install = await box.exec.command(
    `curl -LsSf https://astral.sh/uv/install.sh | sh && ~/.local/bin/uv tool install --python 3.12 freehand-ai==${FREEHAND_VERSION}`,
  );
  if (install.exitCode !== 0) throw new Error(`Freehand install failed: ${install.result}`);

  await box.files.write({
    path: "custom-freehand-agent.mjs",
    content: agentSource,
  });

  console.log("\n=== Turn 1 ===");
  const run1 = await box.agent.run({
    prompt: "Create a file called hello.txt with the content 'Hello from Freehand!'",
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
