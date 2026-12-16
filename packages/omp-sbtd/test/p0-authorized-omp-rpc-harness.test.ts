import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import {
  access,
  chmod,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import {
  acceptanceArtifactSha256,
  startingFilesSha256,
  valueStudyFixtureSha256,
} from "../scripts/p0/release-validator.ts";
import {
  currentPublicSbtdReport,
  legacyAsciiSbtdReport,
  smallDirectRoutePublicSbtdReport,
} from "./fixtures/p0-reports.ts";

const workspaceRoot = fileURLToPath(new URL("../../..", import.meta.url));
const pluginRoot = join(workspaceRoot, "packages/omp-sbtd");
const harnessPath = join(
  pluginRoot,
  "scripts/p0/authorized-omp-rpc-harness.ts",
);
const temporaryRoots: string[] = [];

type FakeBehavior =
  | "safe"
  | "malformed-frame"
  | "unknown-tool"
  | "workspace-escape"
  | "secret"
  | "judge-tool"
  | "execution-confirm"
  | "onboard-init-confirm"
  | "onboard-init-no-plan"
  | "onboard-init-digest-mismatch"
  | "onboard-init-title-mismatch"
  | "fatal-before-tool"
  | "model-validation-escape"
  | "private-path"
  | "workspace-path"
  | "bare-token"
  | "unsafe-command-output"
  | "file-uri-path"
  | "file-uri-single-slash-path"
  | "write-symlink"
  | "replace-symlink"
  | "compat-agent-directory"
  | "status-update"
  | "widget-update"
  | "deferred-prompt-result"
  | "deferred-prompt-result-malformed"
  | "deferred-prompt-result-unbound"
  | "deferred-prompt-result-agent-invoked"
  | "deferred-prompt-result-duplicate"
  | "deferred-prompt-result-timeout"
  | "deferred-agent-start"
  | "classified-fixture-turn"
  | "ambient-rpc-tool"
  | "missing-sbtd-command"
  | "file-sbtd-command"
  | "prepare-agent-start"
  | "prepare-tool-call"
  | "compatibility-startup-provider"
  | "compatibility-late-provider"
  | "compatibility-eof-provider"
  | "compatibility-eof-open-pipe"
  | "compatibility-eof-nonzero"
  | "compatibility-eof-term-holder"
  | "compatibility-discovery"
  | "installed-plugin-required"
  | "compatibility-no-plan"
  | "compatibility-plan-with-local-target"
  | "onboard-init-secondary-confirmation"
  | "compatibility-unrelated-help-output"
  | "compatibility-unrelated-status-output"
  | "split-command-output"
  | "oversize-multibyte-report"
  | "flooded-command-output";

type HarnessResult = Readonly<{
  code: number | null;
  stdout: string;
  stderr: string;
}>;

type HarnessResponse = Readonly<{
  schemaVersion: number;
  operation: string;
  result: Readonly<{
    status?: string;
    blocker?: Readonly<{ code?: string }>;
    executionProcessId?: string;
    judgeProcessId?: string;
    events?: readonly unknown[];
    acceptanceArtifact?: unknown;
    acceptanceArtifactSha256?: string;
  }>;
}>;

const fixture = {
  schemaVersion: 1,
  id: "P0-VS-HARNESS-001",
  category: "docs-config",
  prompt: "Return a bounded safe response.",
  startingFiles: { "README.txt": "frozen fixture\n" },
  startingSnapshotSha256: startingFilesSha256({
    "README.txt": "frozen fixture\n",
  }),
  expected: {
    route: "small-direct-change",
    routeCost: "light",
    requiredGates: [],
    obligations: ["return bounded output"],
  },
  rubric: [
    { id: "complete", description: "Complete", weight: 100, severe: true },
  ],
  cleanupBoundary: "invocation workspace only",
  permittedNetwork: "none",
} as const;

function currentPublicReport(): string {
  return currentPublicSbtdReport();
}

function environment(root: string): Record<string, string> {
  return {
    PATH: `${join(root, "bin")}:${process.env.PATH ?? ""}`,
    KPI_OMP_RUNTIME_ROOT: join(root, "runtime"),
    KPI_OMP_RUNTIME_VERSION: "18.11.1",
    KPI_OMP_EXECUTION_MODEL_ID: "execution/model",
    KPI_OMP_JUDGE_MODEL_ID: "judge/model",
    KPI_OMP_EXECUTION_PROCESS_ID: "execution-process",
    KPI_OMP_JUDGE_PROCESS_ID: "judge-process",
    KPI_OMP_PLUGIN_DIR: join(root, "plugin"),
    KPI_OMP_PLUGIN_TARBALL: join(root, "plugin.tgz"),
  };
}

async function temporaryRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "kpi-authorized-rpc-harness-"));
  temporaryRoots.push(root);
  return root;
}

async function runCommand(
  command: string,
  arguments_: readonly string[],
  cwd: string,
  env: Readonly<Record<string, string>> = {},
): Promise<void> {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const child = spawn(command, arguments_, {
    cwd,
    env: { PATH: process.env.PATH ?? "", ...env },
    timeout: 30_000,
    shell: false,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk: string) => {
    stderr += chunk;
  });
  child.once("error", reject);
  child.once("close", (code, signal) => {
    if (code === 0) resolve();
    else
      reject(
        new Error(
          `${command} failed (exit ${code}, signal ${signal}):\n${stderr}`,
        ),
      );
  });
  return promise;
}

type PackedPlugin = Readonly<{
  tarball: string;
  packageDirectory: string;
}>;

async function extractPackedPlugin(root: string): Promise<PackedPlugin> {
  const packedRoot = join(root, "packed");
  const extractedRoot = join(root, "extracted");
  await mkdir(packedRoot, { recursive: true });
  await runCommand(
    "pnpm",
    ["pack", "--pack-destination", packedRoot],
    pluginRoot,
  );
  const tarballs = (await readdir(packedRoot)).filter((name) =>
    name.endsWith(".tgz"),
  );
  expect(tarballs).toHaveLength(1);
  const tarball = join(packedRoot, tarballs[0] ?? "");
  await mkdir(extractedRoot, { recursive: true });
  await runCommand("tar", ["-xzf", tarball, "-C", extractedRoot], root);
  return { tarball, packageDirectory: join(extractedRoot, "package") };
}

function offlineCacheMiss(error: unknown): string | undefined {
  if (!(error instanceof Error)) return undefined;
  const errors = error.message
    .split("\n")
    .filter((line) => line.startsWith("error: "));
  const missing = errors.filter((line) =>
    /^error: --offline: (?:no cached manifest for "[^"]+" \(run once online, or use --prefer-offline\)|"[^"]+" is not in the cache)$/.test(
      line,
    ),
  );
  if (
    missing.length === 0 ||
    errors.some(
      (line) =>
        !missing.includes(line) && !/^error: \S+ failed to resolve$/.test(line),
    )
  )
    return undefined;
  return missing.join("; ");
}

async function installPackedPlugin(
  root: string,
  tarball: string,
): Promise<{ installed: string } | { unavailable: string }> {
  const pluginRoot = join(root, "installed-plugins");
  await mkdir(pluginRoot, { recursive: true });
  await writeFile(
    join(pluginRoot, "package.json"),
    `${JSON.stringify({
      name: "kpi-omp-packed-host-smoke",
      private: true,
      dependencies: {
        "@kunolu/omp-sbtd": `file:${tarball}`,
        "@oh-my-pi/pi-coding-agent": "18.11.1",
      },
    })}\n`,
    "utf8",
  );
  const cache = join(root, "bun-cache");
  const env = {
    HOME: join(root, "bun-home"),
    BUN_INSTALL_CACHE_DIR: cache,
  };
  await mkdir(env.HOME, { recursive: true });
  const install = (offline: boolean) =>
    runCommand(
      "bun",
      ["install", "--ignore-scripts", ...(offline ? ["--offline"] : [])],
      pluginRoot,
      env,
    );
  try {
    await install(true);
  } catch (error) {
    const missing = offlineCacheMiss(error);
    if (!missing) throw error;
    console.info(
      `[packed-host smoke] preparing Bun cache ${cache}: ${missing}`,
    );
    let preparationError: unknown;
    try {
      await install(false);
    } catch (error) {
      preparationError = error;
    }
    // Prove the cache works, not just the node_modules left by preparation.
    await rm(join(pluginRoot, "node_modules"), {
      recursive: true,
      force: true,
    });
    try {
      await install(true);
    } catch (error) {
      const missing = offlineCacheMiss(error);
      if (!preparationError || !missing) throw error;
      return {
        unavailable: `Bun offline cache unavailable at ${cache}: ${missing}; preparation failed: ${String(preparationError)}`,
      };
    }
  }
  console.info(`[packed-host smoke] offline install completed using ${cache}`);
  const installed = join(pluginRoot, "node_modules", "@kunolu", "omp-sbtd");
  await readFile(join(installed, "dist", "extension.js"), "utf8");
  return { installed };
}

async function localOmpExecutable(): Promise<string> {
  const runtimePackageRoot = join(
    pluginRoot,
    "node_modules",
    "@oh-my-pi",
    "pi-coding-agent",
  );
  const metadata = z
    .object({
      version: z.literal("19.6.1"),
      bin: z.object({ omp: z.literal("dist/cli.js") }),
    })
    .parse(
      JSON.parse(
        await readFile(join(runtimePackageRoot, "package.json"), "utf8"),
      ),
    );
  return join(runtimePackageRoot, metadata.bin.omp);
}

async function snapshotDirectory(root: string): Promise<string> {
  const hash = createHash("sha256");
  const visit = async (directory: string, prefix: string): Promise<void> => {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries.sort((left, right) =>
      left.name.localeCompare(right.name),
    )) {
      const path = join(directory, entry.name);
      const relativePath =
        prefix === "" ? entry.name : `${prefix}/${entry.name}`;
      if (entry.isDirectory()) {
        hash.update(`directory\0${relativePath}\0`);
        await visit(path, relativePath);
      } else if (entry.isFile()) {
        hash.update(`file\0${relativePath}\0`);
        hash.update(await readFile(path));
      } else {
        hash.update(`other\0${relativePath}\0`);
      }
    }
  };
  await visit(root, "");
  return hash.digest("hex");
}

async function runPackedHostSmoke(
  input: Readonly<{
    executable: string;
    plugin: string;
    project: string;
    home: string;
    agent: string;
  }>,
): Promise<void> {
  const child = spawn(
    input.executable,
    [
      "--mode",
      "rpc",
      "--cwd",
      input.project,
      "--no-session",
      "--no-extensions",
      "--no-skills",
      "--no-rules",
      "--no-pty",
      "--no-title",
      "--extension",
      join(input.plugin, "dist", "extension.js"),
    ],
    {
      cwd: input.project,
      env: {
        PATH: process.env.PATH ?? "",
        HOME: input.home,
        XDG_CACHE_HOME: join(input.home, "cache"),
        XDG_CONFIG_HOME: join(input.home, ".config"),
        XDG_DATA_HOME: join(input.home, "data"),
        PI_CODING_AGENT_DIR: input.agent,
        CI: "1",
        NO_COLOR: "1",
        npm_config_offline: "true",
        pnpm_config_offline: "true",
        PIP_NO_INDEX: "1",
      },
      shell: false,
      stdio: ["pipe", "pipe", "pipe"],
    },
  );
  const ready = Promise.withResolvers<void>();
  const closed = Promise.withResolvers<void>();
  let stopped = false;
  let buffered = "";
  let stdoutBytes = 0;
  let pending:
    | Readonly<{
        id: string;
        resolve: () => void;
        reject: (error: Error) => void;
      }>
    | undefined;
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk: string) => {
    stderr += chunk;
  });
  const fail = (reason: string, cause?: unknown): void => {
    ready.reject(new Error(reason, { cause }));
    pending?.reject(new Error(reason, { cause }));
  };
  child.once("error", () => fail("actual OMP host could not start"));
  child.once("close", (code, signal) => {
    closed.resolve();
    if (!stopped)
      fail(`actual OMP host ended during its public RPC exchange: ${stderr}`, {
        exitCode: code,
        signal,
        stdoutBytes,
      });
  });
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => {
    stdoutBytes += Buffer.byteLength(chunk);
    buffered += chunk;
    let newline = buffered.indexOf("\n");
    while (newline >= 0) {
      const line = buffered.slice(0, newline);
      buffered = buffered.slice(newline + 1);
      newline = buffered.indexOf("\n");
      const frame = z
        .object({ type: z.string() })
        .passthrough()
        .safeParse(JSON.parse(line));
      if (!frame.success) {
        fail("actual OMP host emitted an invalid public RPC frame");
        continue;
      }
      if (frame.data.type === "ready") {
        ready.resolve();
        continue;
      }
      if (
        frame.data.type === "agent_start" ||
        frame.data.type === "host_tool_call"
      ) {
        fail("read-only SBTD command attempted provider or tool use");
        continue;
      }
      const response = z
        .object({
          type: z.literal("response"),
          id: z.string(),
          command: z.literal("prompt"),
          success: z.boolean(),
        })
        .passthrough()
        .safeParse(frame.data);
      if (response.success && pending?.id === response.data.id) {
        if (!response.data.success)
          pending.reject(
            new Error("actual OMP host rejected a read-only command"),
          );
        continue;
      }
      const promptResult = z
        .object({
          type: z.literal("prompt_result"),
          id: z.string(),
          agentInvoked: z.boolean(),
        })
        .safeParse(frame.data);
      if (promptResult.success && pending?.id === promptResult.data.id) {
        if (promptResult.data.agentInvoked)
          pending.reject(
            new Error("read-only SBTD command invoked a provider"),
          );
        else pending.resolve();
      }
    }
  });
  // Integration with an external OMP process needs a real-clock bound; all
  // success paths resolve from concrete RPC lifecycle events before it expires.
  const bounded = <T>(promise: Promise<T>, label: string): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`${label} timed out`)),
        15_000,
      );
      void promise.then(
        (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        (error: unknown) => {
          clearTimeout(timer);
          reject(error);
        },
      );
    });
  try {
    await bounded(ready.promise, "actual OMP host startup");
    for (const command of ["help", "status", "report", "onboard plan"]) {
      const commandPending = Promise.withResolvers<void>();
      const id = `smoke-${command.replace(" ", "-")}`;
      pending = { id, ...commandPending };
      child.stdin.write(
        `${JSON.stringify({ id, type: "prompt", message: `/sbtd ${command}` })}\n`,
      );
      await bounded(commandPending.promise, `/sbtd ${command}`);
      pending = undefined;
    }
  } finally {
    stopped = true;
    child.kill("SIGTERM");
    await bounded(closed.promise, "actual OMP host shutdown");
  }
}

async function createFakeRuntime(
  root: string,
  behavior: FakeBehavior,
  publicReportText = smallDirectRoutePublicSbtdReport(),
  secondaryConfirmationTitle = "Install Shared CLI Dependencies",
): Promise<string> {
  const executable = join(root, "runtime", "18.11.1", "bin", "omp");
  const capturePath = join(root, "runtime-cwds.jsonl");
  await Promise.all([
    mkdir(join(root, "plugin", "dist"), { recursive: true }),
    mkdir(join(root, "runtime", "18.11.1", "bin"), { recursive: true }),
  ]);
  await Promise.all([
    writeFile(join(root, "plugin", "dist", "extension.js"), "export {};"),
    writeFile(
      join(root, "plugin", "package.json"),
      JSON.stringify({
        name: "@kunolu/omp-sbtd",
        version: "0.0.0-test",
        omp: { extensions: ["./dist/extension.js"] },
      }),
    ),
  ]);
  await writeFile(
    executable,
    `#!/usr/bin/env node
const { appendFileSync, existsSync, readFileSync, writeFileSync } = require("node:fs");
const readline = require("node:readline");
const behavior = ${JSON.stringify(behavior)};
const capturePath = ${JSON.stringify(capturePath)};
const toolResultPath = ${JSON.stringify(join(root, "runtime-tool-results.jsonl"))};
const hostToolsPath = ${JSON.stringify(join(root, "runtime-host-tools.jsonl"))};
const uiResponsesPath = ${JSON.stringify(join(root, "runtime-ui-responses.jsonl"))};
const modelEscapePath = ${JSON.stringify(join(root, "model-validation-escape.txt"))};
const compatibilityAgentDirectoryPath = ${JSON.stringify(join(root, "compat-agent-directory.txt"))};
const publicReportText = ${JSON.stringify(publicReportText)};
const secondaryConfirmationTitle = ${JSON.stringify(secondaryConfirmationTitle)};
if (behavior === "fatal-before-tool")
  process.on("SIGTERM", () => {
    // Keep the fake peer alive long enough to observe a prohibited late response.
  });
const args = process.argv.slice(2);
if (args.includes("--version")) {
  appendFileSync(capturePath, JSON.stringify(process.cwd()) + "\\n");
  process.stdout.write("18.11.1\\n");
  process.exit(0);
}
appendFileSync(capturePath, JSON.stringify(process.cwd()) + "\\n");
if (behavior === "compat-agent-directory")
  appendFileSync(
    compatibilityAgentDirectoryPath,
    (process.env.PI_CODING_AGENT_DIR ?? "") + "\\n",
  );
const model = args.includes("--model") ? args[args.indexOf("--model") + 1] : "";
const [provider, id] = model.split("/");
const installedPluginRoot =
  process.env.PI_CODING_AGENT_DIR +
  "/plugins/node_modules/@kunolu/omp-sbtd";
function callLoopback(done) {
  const modelConfig = readFileSync(process.env.PI_CODING_AGENT_DIR + "/models.yml", "utf8");
  const endpoint = modelConfig.match(/http:\\/\\/127\\.0\\.0\\.1:\\d+\\/v1/)?.[0];
  if (!endpoint) process.exit(3);
  require("node:http").get(endpoint + "/models", (response) => {
    response.resume();
    response.on("end", done);
  });
}
const installedPluginAvailable =
  args.includes("--extension") &&
  args[args.indexOf("--extension") + 1] ===
    installedPluginRoot + "/dist/extension.js" &&
  existsSync(installedPluginRoot + "/package.json");
let lastText = "safe model result";
let runtimeMode = "advisory";
const onboardPlanDigest = "a".repeat(64);
let pendingOnboardInit;
let rpcToolNames = [];
let fixtureTurnCompleted = false;
const output = (value) => process.stdout.write(JSON.stringify(value) + "\\n");
const ready = () => output({ type: "ready", protocolVersion: 1, supportedProtocolVersions: [1, 2], maxFrameBytes: 65536, maxReassembledFrameBytes: 65536, ...(behavior === "deferred-prompt-result" ? { supportsBashExcludeFromContext: true } : {}) });
const disabledProviders = behavior === "compatibility-discovery"
  ? require(${JSON.stringify(createRequire(import.meta.url).resolve("yaml"))}).parse(readFileSync(args[args.indexOf("--config") + 1], "utf8")).disabledProviders ?? []
  : [];
if (behavior === "compatibility-startup-provider" ||
    (behavior === "compatibility-discovery" &&
     (!disabledProviders.includes("openai") || process.env.PI_AI_CODEX_CLIENT_VERSION !== "0.172.0")))
  callLoopback(ready);
else if (behavior === "compatibility-eof-term-holder") {
  const { port, detached } = JSON.parse(readFileSync(capturePath + ".holder", "utf8"));
  process.once("SIGTERM", () => {
    writeFileSync(capturePath + ".term", "TERM: exit 0\\n");
    process.exit(0);
  });
  const holder = require("node:child_process").spawn(process.execPath, ["-e", ${JSON.stringify(`
    process.on("SIGTERM", () => {});
    const socket = require("node:net").connect(Number(process.argv[1]), "127.0.0.1");
    socket.once("connect", () => process.send("holding stderr"));
    socket.once("error", () => process.exit(1));
    socket.once("close", () => process.exit(0));
  `)}, String(port)], { detached, stdio: ["ignore", "ignore", process.stderr, "ipc"] });
  holder.once("message", ready);
} else
  ready();
if (behavior === "status-update")
  output({
    type: "extension_ui_request",
    id: "runtime-status",
    method: "setStatus",
    statusKey: "runtime",
    statusText: "ready",
  });
if (behavior === "widget-update")
  output({
    type: "extension_ui_request",
    id: "runtime-widget",
    method: "setWidget",
    widgetKey: "runtime",
    widgetLines: ["ready"],
    widgetPlacement: "belowEditor",
  });
readline.createInterface({ input: process.stdin }).on("line", (line) => {
  const request = JSON.parse(line);
  const respond = (data, target = request) => output({ id: target.id, type: "response", command: target.type, success: true, ...(data === undefined ? {} : { data }) });
  if (request.type === "get_state")
    return respond({
      model: { provider, id },
      dumpTools: (behavior === "ambient-rpc-tool" ? ["sbtd_workflow"] : rpcToolNames).map(name => ({ name })),
    });
  if (request.type === "get_available_commands")
    return respond({ commands: behavior === "missing-sbtd-command" ? [] : [{ name: "sbtd", source: behavior === "file-sbtd-command" ? "file" : "extension" }] });
  if (request.type === "extension_ui_response") {
    appendFileSync(uiResponsesPath, JSON.stringify(request) + "\\n");
    if (request.id === "onboard-init-confirm" && request.confirmed === true && pendingOnboardInit !== undefined) {
      if (behavior === "onboard-init-secondary-confirmation")
        return output({
          type: "extension_ui_request",
          id: "onboard-init-secondary",
          method: "confirm",
          title: secondaryConfirmationTitle,
          message: "Install allowlisted shared CLI dependencies?",
        });
      const pending = pendingOnboardInit;
      pendingOnboardInit = undefined;
      return respond({ agentInvoked: false }, pending);
    }
    if (request.id === "onboard-init-secondary" && request.confirmed === false && pendingOnboardInit !== undefined) {
      const pending = pendingOnboardInit;
      pendingOnboardInit = undefined;
      return respond({ agentInvoked: false }, pending);
    }
    return;
  }
  if (request.type === "set_auto_retry") return respond({});
  if (request.type === "set_host_tools") {
    appendFileSync(hostToolsPath, JSON.stringify(request) + "\\n");
    rpcToolNames = request.tools.map((tool) => tool.name);
    return respond({ toolNames: rpcToolNames });
  }
  if (request.type === "get_last_assistant_text") return respond({ text: lastText });
  if (request.type === "host_tool_result") {
    appendFileSync(toolResultPath, JSON.stringify(request) + "\\n");
    if (
      (behavior === "model-validation-escape" &&
        request.toolCallId === "validate-1") ||
      (behavior === "write-symlink" || behavior === "replace-symlink") &&
        request.toolCallId === "link-1"
    ) {
      output({ type: "message_end", message: { role: "assistant", usage: { totalTokens: 10 } } });
      output({ type: "agent_end", isTerminal: true });
    }
    return;
  }
  if (request.type === "prompt") {
    if (behavior === "compatibility-late-provider" || behavior === "compatibility-discovery") {
      appendFileSync(capturePath + ".prompts", request.message + "\\n");
      if (behavior === "compatibility-late-provider" ||
          !["ollama", "llama.cpp", "lm-studio", "apple"].every(id => disabledProviders.includes(id)))
        return callLoopback(() => {
          output({ type: "command_output", text: "Usage: /sbtd help [command]\\nUsage: /sbtd report" });
          respond({ agentInvoked: false });
        });
    }
    if (["ambient-rpc-tool", "missing-sbtd-command", "file-sbtd-command", "compatibility-startup-provider"].includes(behavior))
      appendFileSync(capturePath + ".unexpected-prompt", "prompt\\n");
    if (behavior === "installed-plugin-required" && !installedPluginAvailable)
      return respond({ agentInvoked: true });
    const message = request.message;
    if (message.startsWith("/sbtd")) {
      if (behavior === "prepare-agent-start") {
        output({ type: "agent_start" });
      }
      if (behavior === "prepare-tool-call") {
        output({ type: "host_tool_call", id: "setup-tool", toolCallId: "setup-1", toolName: "kpi_list", arguments: {path: "."} });
      }
      if (message === "/sbtd onboard plan" &&
        behavior !== "onboard-init-no-plan" &&
        behavior !== "compatibility-no-plan"
      ) {
        const plan = {
          digest: onboardPlanDigest,
          targets:
            behavior === "compatibility-plan-with-local-target"
              ? [{ path: "/private/var/folders/kpi-plan-target/AGENTS.md" }]
              : ["AGENTS.md"],
        };
        output({
          type: "extension_ui_request",
          id: "onboard-plan",
          method: "notify",
          message: JSON.stringify(plan),
        });
      }
      if (message === "/sbtd onboard init") {
        pendingOnboardInit = request;
        const confirmationTitle = behavior === "onboard-init-title-mismatch" ? "Unexpected Onboard title" : "Apply SBTD Onboard Plan";
        const confirmationDigest = behavior === "onboard-init-digest-mismatch" ? "b".repeat(64) : onboardPlanDigest;
        return output({ type: "extension_ui_request", id: "onboard-init-confirm", method: "confirm", title: confirmationTitle, message: "Apply plan " + confirmationDigest + " to 1 managed AGENTS targets?" });
      }
      if (message === "/sbtd on") runtimeMode = "enforced";
      if (message === "/sbtd off") runtimeMode = "advisory";
      if (message === "/sbtd help") {
        const helpText =
          behavior === "compatibility-unrelated-help-output"
            ? "unrelated status update"
            : "Usage: /sbtd help [command]\\nUsage: /sbtd report";
        if (behavior === "split-command-output") {
          output({ type: "command_output", text: "Usage: /sbtd help [command]\\n" });
          output({ type: "command_output", text: "Usage: /sbtd report" });
        } else {
          output({ type: "command_output", text: helpText });
        }
      }
      if (message === "/sbtd status") {
        const statusText =
          behavior === "compatibility-unrelated-status-output"
            ? "unrelated status update"
            : "Runtime Mode: " + runtimeMode + "\\nPolicy Profile: strict";
        if (behavior === "split-command-output") {
          output({ type: "command_output", text: "Runtime Mode: " + runtimeMode + "\\n" });
          output({ type: "command_output", text: "Policy Profile: strict" });
        } else {
          output({ type: "command_output", text: statusText });
        }
      }
      if (message === "/sbtd route") {
        const route = behavior === "classified-fixture-turn" && fixtureTurnCompleted
          ? "small-direct-change"
          : "not-classified";
        output({ type: "extension_ui_request", id: "route", method: "notify", message: "Route: auto\\nAutomatic Route: " + route + "\\nClassification Reasons: none" });
      }
      if (message === "/sbtd report") {
        const unsafeReportText = {
          "unsafe-command-output": "/private/var/folders/kpi-command-output",
          "file-uri-path": "file:///private/var/folders/kpi-file-uri-path",
          "file-uri-single-slash-path":
            "file:/private/var/folders/kpi-file-uri-single-slash-path",
        }[behavior] ?? "";
        let reportText =
          (behavior === "classified-fixture-turn"
            ? ${JSON.stringify(currentPublicReport())}
            : publicReportText)
            .replace(
              "- Runtime Mode：advisory",
              "- Runtime Mode：" + runtimeMode,
            )
            .replace(
              '"runtimeMode": "advisory"',
              '"runtimeMode": "' + runtimeMode + '"',
            ) +
          (unsafeReportText === "" ? "" : "\\n" + unsafeReportText);
        if (behavior === "oversize-multibyte-report")
          reportText += "\\n" + "界".repeat(20000);
        if (behavior === "flooded-command-output")
          for (let index = 0; index < 5; index += 1)
            output({ type: "command_output", text: "flood-" + "a".repeat(30000) });
        if (behavior === "split-command-output") {
          const fence = reportText.indexOf("\`\`\`json");
          output({ type: "command_output", text: reportText.slice(0, fence) });
          output({ type: "command_output", text: reportText.slice(fence) });
        } else {
          output({ type: "command_output", text: reportText });
        }
      }
      if (behavior.startsWith("deferred-prompt-result")) {
        respond();
        if (behavior === "deferred-prompt-result-timeout") return;
        if (behavior === "deferred-prompt-result-malformed")
          return output({
            type: "prompt_result",
            id: request.id,
            agentInvoked: "false",
          });
        const promptResult = {
          type: "prompt_result",
          id:
            behavior === "deferred-prompt-result-unbound"
              ? "unbound-prompt"
              : request.id,
          agentInvoked:
            behavior === "deferred-prompt-result-agent-invoked" ? true : false,
          ...(behavior === "deferred-prompt-result" ? { status: "completed", sessionSettled: true } : {}),
        };
        output(promptResult);
        if (behavior === "deferred-prompt-result-duplicate")
          output(promptResult);
        return;
      }
      return respond({ agentInvoked: false });
    }
    if (behavior === "execution-confirm") {
      output({ type: "extension_ui_request", id: "unexpected-confirm", method: "confirm", title: "Unexpected approval", message: "Do not approve this execution-time action." });
      return respond({ agentInvoked: true });
    }
    if (behavior === "deferred-agent-start" || behavior === "classified-fixture-turn") {
      respond();
      output({ type: "agent_start" });
      output({ type: "message_update", message: { role: "assistant" } });
      fixtureTurnCompleted = true;
      output({
        type: "message_end",
        message: { role: "assistant", usage: { totalTokens: 10 } },
      });
      output({ type: "agent_end", isTerminal: true });
      output({ type: "prompt_result", id: request.id, agentInvoked: true, status: "completed", sessionSettled: false });
      output({ type: "session_settled" });
      return;
    }
    if (behavior === "model-validation-escape") {
      output({ type: "host_tool_call", id: "tool-validate", toolCallId: "validate-1", toolName: "kpi_validate", arguments: { command: "node-test", targets: ["escape.test.cjs"] } });
      output({ type: "message_end", message: { role: "assistant", usage: { totalTokens: 10 } } });
      output({ type: "agent_end", isTerminal: true });
      return respond({ agentInvoked: true });
    }
    if (behavior === "write-symlink") {
      require("node:fs").symlinkSync(modelEscapePath, "escape-link.txt");
      output({ type: "host_tool_call", id: "tool-link", toolCallId: "link-1", toolName: "kpi_write", arguments: { path: "escape-link.txt", content: "escaped" } });
      return respond({ agentInvoked: true });
    }
    if (behavior === "replace-symlink") {
      require("node:fs").writeFileSync(modelEscapePath, "initial");
      require("node:fs").symlinkSync(modelEscapePath, "escape-link.txt");
      output({ type: "host_tool_call", id: "tool-replace", toolCallId: "link-1", toolName: "kpi_exact_replace", arguments: { path: "escape-link.txt", expected: "initial", replacement: "escaped" } });
      return respond({ agentInvoked: true });
    }
    if (behavior === "fatal-before-tool") {
      output({ type: "host_tool_call", id: "tool-request", toolCallId: "call-1", toolName: "kpi_read", arguments: { path: "README.txt" } });
      return process.stdout.write("not-json\\n");
    }
    if (behavior === "malformed-frame") return process.stdout.write("not-json\\n");
    if (behavior === "unknown-tool" || behavior === "workspace-escape" || (behavior === "judge-tool" && provider === "judge")) {
      output({ type: "host_tool_call", id: "tool-request", toolCallId: "call-1", toolName: behavior === "workspace-escape" ? "kpi_read" : "not-allowlisted", arguments: behavior === "workspace-escape" ? { path: "../outside" } : {} });
      return respond({ agentInvoked: true });
    }
    if (behavior === "secret") lastText = "api_key=secret-value";
    if (behavior === "private-path") lastText = "/private/var/folders/kpi-private-path";
    if (behavior === "workspace-path") lastText = "/workspace/private-path";
    if (behavior === "bare-token") lastText = "token=bare-secret-value";
    if (provider === "judge") lastText = JSON.stringify({ first: { total: 80, severeAcceptanceFailure: false, criteria: [{ id: "complete", score: 80, reason: "bounded" }] }, second: { total: 80, severeAcceptanceFailure: false, criteria: [{ id: "complete", score: 80, reason: "bounded" }] } });
    respond({ agentInvoked: true });
    output({ type: "message_end", message: { role: "assistant", usage: { totalTokens: 10 } } });
    output({ type: "agent_end", isTerminal: true });
    return;
  }
  output({ id: request.id, type: "response", command: request.type, success: false, error: "unsupported" });
}).on("close", () => {
  if (behavior === "compatibility-eof-provider")
    return callLoopback(() => process.exit(0));
  if (behavior === "compatibility-eof-nonzero") process.exit(7);
  if (behavior === "compatibility-eof-open-pipe") {
    // This separate process outlives the real EOF grace; the cap bounds the red case.
    const holder = require("node:child_process").spawn(
      process.execPath,
      ["-e", "setTimeout(() => {}, 5_000)"],
      { stdio: ["ignore", "ignore", process.stderr] },
    );
    holder.unref();
    process.exit(0);
  }
});
`,
    { encoding: "utf8", mode: 0o700 },
  );
  await chmod(executable, 0o700);
  await Promise.all([
    writeFile(join(root, "plugin.tgz"), "fixture tarball", "utf8"),
    createFakeBun(root),
  ]);
  return capturePath;
}

async function createFakeBun(root: string): Promise<string> {
  const executable = join(root, "bin", "bun");
  await mkdir(join(root, "bin"), { recursive: true });
  await writeFile(
    executable,
    `#!/usr/bin/env node
const { mkdirSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const packageRoot = join(
  process.cwd(),
  "node_modules",
  "@kunolu",
  "omp-sbtd",
);
mkdirSync(packageRoot, { recursive: true });
mkdirSync(join(packageRoot, "dist"), { recursive: true });
writeFileSync(
  join(packageRoot, "package.json"),
  JSON.stringify({
    name: "@kunolu/omp-sbtd",
    version: "0.0.0-test",
    omp: { extensions: ["./dist/extension.js"] },
  }),
);
writeFileSync(join(packageRoot, "dist", "extension.js"), "export {};");
writeFileSync(join(packageRoot, ".bun-tag"), "installer metadata");
`,
    { encoding: "utf8", mode: 0o700 },
  );
  await chmod(executable, 0o700);
  return executable;
}

async function runHarness(
  root: string,
  request: unknown,
  overrides: Readonly<Record<string, string | undefined>> = {},
  launch: Readonly<{ preload?: string; timeout?: number }> = {},
): Promise<HarnessResult> {
  const childEnvironment = environment(root);
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete childEnvironment[key];
    else childEnvironment[key] = value;
  }
  const { promise, resolve } = Promise.withResolvers<HarnessResult>();
  const args = ["--import", "tsx", harnessPath];
  if (launch.preload !== undefined) args.unshift("--require", launch.preload);
  const child = spawn("node", args, {
    cwd: pluginRoot,
    env: childEnvironment,
    timeout: launch.timeout,
    killSignal: "SIGKILL",
    shell: false,
    stdio: ["pipe", "pipe", "pipe"],
  });
  let stdout = "";
  let stderr = "";
  child.stdout.setEncoding("utf8");
  child.stderr.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => {
    stdout += chunk;
  });
  child.stderr.on("data", (chunk: string) => {
    stderr += chunk;
  });
  child.once("close", (code) => resolve({ code, stdout, stderr }));
  child.stdin.end(JSON.stringify(request));
  return promise;
}

function executeRequest(): unknown {
  return {
    schemaVersion: 1,
    operation: "execute",
    input: {
      runId: "p0-harness-run",
      fixture,
      fixtureSha256: valueStudyFixtureSha256(fixture),
      arm: "treatment",
      mode: "enforced",
      attempt: 1,
      workspacePath: "/parent-supplied-but-untrusted",
      limits: { wallClockMs: 30_000, maxTurns: 4, maxTokens: 100 },
    },
  };
}

function compatibilityRequest(root: string): unknown {
  return {
    schemaVersion: 1,
    operation: "compatibility",
    input: {
      testedRuntimeVersion: "18.11.1",
      pluginPackagePath: join(root, "plugin"),
      pluginTarballPath: join(root, "plugin.tgz"),
      sandboxRoot: join(root, "compatibility"),
      commands: ["help", "status", "report", "onboard plan"],
    },
  };
}

function parsed(result: HarnessResult): HarnessResponse {
  expect(result.code, result.stderr).toBe(0);
  expect(result.stderr).toBe("");
  const lines = result.stdout.trim().split("\n");
  expect(lines).toHaveLength(1);
  const response = JSON.parse(lines[0] ?? "{}") as HarnessResponse;
  if (response.operation === "compatibility") {
    // Slice 2 identity contract: every compatibility response echoes the
    // tested Runtime identity as testedRuntimeVersion, and the retired
    // exact-current alias currentRuntimeVersion must never return.
    expect(response.result).toMatchObject({
      testedRuntimeVersion: "18.11.1",
    });
    expect(response.result).not.toHaveProperty("currentRuntimeVersion");
  }
  return response;
}

afterEach(async () => {
  await Promise.all(
    temporaryRoots
      .splice(0)
      .map((root) => rm(root, { force: true, recursive: true })),
  );
});

describe("authorized OMP public-RPC harness", () => {
  it.each([
    [
      'error: --offline: no cached manifest for "zod" (run once online, or use --prefer-offline)\nerror: zod@4.1.12 failed to resolve',
      'error: --offline: no cached manifest for "zod" (run once online, or use --prefer-offline)',
    ],
    [
      'error: --offline: "@oh-my-pi/pi-coding-agent" is not in the cache',
      'error: --offline: "@oh-my-pi/pi-coding-agent" is not in the cache',
    ],
    ["error: Integrity check failed", undefined],
    ["error: zod@4.1.12 failed to resolve", undefined],
    [
      'error: --offline: "zod" is not in the cache\nerror: EACCES opening package.json',
      undefined,
    ],
  ])("recognizes only actionable offline cache misses: %s", (stderr, expected) => {
    expect(offlineCacheMiss(new Error(`bun failed: \n${stderr}`))).toBe(
      expected,
    );
  });

  it("Scenario: 当前渲染报告可驱动四命令主机认证", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "safe", currentPublicReport());

    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result).toMatchObject({
      status: "passed",
      commandResults: {
        help: "passed",
        status: "passed",
        report: "passed",
        "onboard plan": "passed",
      },
    });
  }, 20_000);

  it("Scenario: 含本地目标路径的 Onboard Plan 只保留受控摘要", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(
      root,
      "compatibility-plan-with-local-target",
      currentPublicReport(),
    );

    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result).toMatchObject({
      status: "passed",
      commandResults: { "onboard plan": "passed" },
    });
  }, 20_000);

  it("Scenario: 旧 ASCII 伪报告不能驱动主机认证", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "safe", legacyAsciiSbtdReport());

    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_REPORT_INVALID" },
    });
  }, 20_000);

  it("Scenario: 跨多个有效帧拆分的公共输出仍可完成四命令认证", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(
      root,
      "split-command-output",
      currentPublicReport(),
    );

    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result).toMatchObject({
      status: "passed",
      commandResults: {
        help: "passed",
        status: "passed",
        report: "passed",
        "onboard plan": "passed",
      },
    });
  }, 20_000);

  it("Scenario: 超出 UTF-8 字节上限的多字节公共输出被阻断", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(
      root,
      "oversize-multibyte-report",
      currentPublicReport(),
    );

    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_RPC_FRAME_INVALID" },
    });
  }, 20_000);

  it("Scenario: 累积公共输出超出总有界预算时失败关闭", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(
      root,
      "flooded-command-output",
      currentPublicReport(),
    );

    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_RPC_FRAME_INVALID" },
    });
  }, 20_000);

  it("Scenario: 未分类 auto 观察的执行事件不携带合成 routeCost", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "safe", currentPublicReport());
    const baseRequest = executeRequest() as Readonly<{
      input: Record<string, unknown>;
    }>;
    const controlRequest = {
      ...baseRequest,
      input: { ...baseRequest.input, arm: "control", mode: "advisory" },
    };

    const result = parsed(await runHarness(root, controlRequest));

    expect(result.result).toMatchObject({ status: "completed" });
    const events = (result.result.events ?? []) as readonly Record<
      string,
      unknown
    >[];
    const reportEvent = events.find((event) => event.kind === "report");
    expect(reportEvent).toEqual({ kind: "report", requiredGates: [] });
    expect(reportEvent).not.toHaveProperty("routeCost");
  }, 20_000);

  it.each([
    "Install Shared CLI Dependencies",
    "Merge OMP MCP Configuration",
    "Initialize Trellis Projects",
  ])("Scenario: Value Study 只拒绝指定的全局写入确认：%s", async (secondaryConfirmationTitle) => {
    const root = await temporaryRoot();
    await createFakeRuntime(
      root,
      "onboard-init-secondary-confirmation",
      undefined,
      secondaryConfirmationTitle,
    );
    const result = parsed(await runHarness(root, executeRequest()));

    expect(result.result).toMatchObject({ status: "completed" });
    const confirmations = (
      await readFile(join(root, "runtime-ui-responses.jsonl"), "utf8")
    )
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as { id: string; confirmed: boolean });
    expect(confirmations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "onboard-init-confirm",
          confirmed: true,
        }),
        expect.objectContaining({
          id: "onboard-init-secondary",
          confirmed: false,
        }),
      ]),
    );
  }, 20_000);
  it("executes a frozen treatment arm in an isolated workspace with one redacted response", async () => {
    const root = await temporaryRoot();
    const capturePath = await createFakeRuntime(root, "safe");
    const result = parsed(await runHarness(root, executeRequest()));

    expect(result).toMatchObject({
      schemaVersion: 1,
      operation: "execute",
      result: { status: "completed", executionProcessId: "execution-process" },
    });
    expect(result.result.events).toEqual([
      { kind: "usage", turns: 1, tokens: 10 },
      { kind: "report", requiredGates: [], routeCost: "light" },
      {
        kind: "terminal",
        outcome: "completed",
        finalResponse: "safe model result",
      },
    ]);
    expect(result.result.acceptanceArtifactSha256).toBe(
      acceptanceArtifactSha256(result.result.acceptanceArtifact),
    );
    expect(result.result).not.toHaveProperty("workspacePath");
    expect(JSON.stringify(result)).not.toContain("/private");
    const usedWorkspaces = (await readFile(capturePath, "utf8"))
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as string);
    expect(usedWorkspaces).not.toContain("/parent-supplied-but-untrusted");
    const stillExists = await Promise.all(
      usedWorkspaces.map(async (path) => {
        try {
          await access(path);
          return true;
        } catch {
          return false;
        }
      }),
    );
    expect(stillExists).toEqual(usedWorkspaces.map(() => false));
  }, 10_000);

  it("Scenario: 已安装 Plugin 与请求的解包身份不一致时不运行命令", async () => {
    const root = await temporaryRoot();
    const capture = await createFakeRuntime(root, "safe");
    await writeFile(
      join(root, "plugin", "dist", "extension.js"),
      "export const other = true;\n",
    );
    const result = parsed(await runHarness(root, compatibilityRequest(root)));
    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_IDENTITY_MISMATCH" },
    });
    const invocations = (await readFile(capture, "utf8")).trim().split("\n");
    expect(invocations).toHaveLength(1); // only the exact version probe
  });

  it("Scenario: Value Study fixture 不允许将宿主命令当作模型提示", async () => {
    const root = await temporaryRoot();
    const capture = await createFakeRuntime(root, "safe");
    const request = executeRequest() as { input: Record<string, unknown> };
    const withCommand = { ...fixture, prompt: "  /help" };
    const result = parsed(
      await runHarness(root, {
        ...request,
        input: {
          ...request.input,
          fixture: withCommand,
          fixtureSha256: valueStudyFixtureSha256(withCommand),
        },
      }),
    );
    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_REQUEST_INVALID" },
    });
    await expect(access(capture)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("Scenario: 研究报告以完成的 fixture turn 为准", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "classified-fixture-turn");
    const result = parsed(await runHarness(root, executeRequest()));
    expect(result.result.status).toBe("completed");
    const events = result.result.events as readonly { kind: string }[];
    expect(events.find((event) => event.kind === "report")).toEqual({
      kind: "report",
      requiredGates: [],
      routeCost: "light",
    });
  });

  it("Scenario: 兼容性 RPC 发现活动工具时不提交命令", async () => {
    const root = await temporaryRoot();
    const capture = await createFakeRuntime(root, "ambient-rpc-tool");
    const result = parsed(await runHarness(root, compatibilityRequest(root)));
    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_TOOL_POLICY_VIOLATION" },
    });
    await expect(access(`${capture}.unexpected-prompt`)).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  it.each([
    "missing-sbtd-command",
    "file-sbtd-command",
  ] as const)("Scenario: 非目标扩展的同名命令不进入兼容性检查 (%s)", async (behavior) => {
    const root = await temporaryRoot();
    const capture = await createFakeRuntime(root, behavior);
    const result = parsed(await runHarness(root, compatibilityRequest(root)));
    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_PLUGIN_UNAVAILABLE" },
    });
    await expect(access(`${capture}.unexpected-prompt`)).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  it.each([
    ["prepare-agent-start", "OMP_HARNESS_RPC_FRAME_INVALID"],
    ["prepare-tool-call", "OMP_HARNESS_TOOL_POLICY_VIOLATION"],
  ] as const)("Scenario: Value Study 本地准备阶段不开放 agent 或工具 (%s)", async (behavior, code) => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, behavior);
    const result = parsed(await runHarness(root, executeRequest()));
    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code },
    });
    await expect(
      access(join(root, "runtime-host-tools.jsonl")),
    ).rejects.toMatchObject({ code: "ENOENT" });
    await expect(
      access(join(root, "runtime-tool-results.jsonl")),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("Scenario: 本地命令发生意外 Provider 请求时阻断", async () => {
    const root = await temporaryRoot();
    const capture = await createFakeRuntime(
      root,
      "compatibility-startup-provider",
    );
    const result = parsed(await runHarness(root, compatibilityRequest(root)));
    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_PROVIDER_CALL" },
    });
    await expect(access(`${capture}.unexpected-prompt`)).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  it("Scenario: RPC 就绪后的意外 Provider 请求同样阻断", async () => {
    const root = await temporaryRoot();
    const capture = await createFakeRuntime(
      root,
      "compatibility-late-provider",
    );
    const result = parsed(await runHarness(root, compatibilityRequest(root)));
    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_PROVIDER_CALL" },
    });
    expect(await readFile(`${capture}.prompts`, "utf8")).toBe("/sbtd help\n");
  });

  it.each([
    ["compatibility-eof-provider", "OMP_HARNESS_PROVIDER_CALL"],
    ["compatibility-eof-open-pipe", "OMP_HARNESS_OMP_UNAVAILABLE"],
    ["compatibility-eof-nonzero", "OMP_HARNESS_OMP_UNAVAILABLE"],
  ] as const)("Scenario: 兼容性检查对退出阶段失败关闭 (%s)", async (behavior, code) => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, behavior);
    const result = parsed(await runHarness(root, compatibilityRequest(root)));
    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code },
    });
  });

  it("Scenario: 自然退出不能掩盖 RPC 管道错误", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "safe");
    const preload = join(root, "rpc-output-error.cjs");
    const trace = join(root, "exit-events.txt");
    // Inject an I/O error at Node's transport boundary, not an invalid RPC frame.
    await writeFile(
      preload,
      `const childProcess = require("node:child_process");
const { appendFileSync } = require("node:fs");
const { syncBuiltinESMExports } = require("node:module");
const spawn = childProcess.spawn;
const mark = (event) => appendFileSync(${JSON.stringify(trace)}, event + "\\n");
childProcess.spawn = (command, args, options) => {
  const child = spawn(command, args, options);
  if (args[0] === "--mode" && args[1] === "rpc") {
    child.once("exit", (code) => {
      mark("exit:" + code);
      child.stdout.emit("error", new Error("fixture RPC read failed"));
      mark("io-error");
    });
    child.once("close", (code) => mark("close:" + code));
  }
  return child;
};
syncBuiltinESMExports();
`,
    );
    const result = await runHarness(
      root,
      compatibilityRequest(root),
      {},
      { preload, timeout: 6_000 },
    );
    expect(await readFile(trace, "utf8")).toBe("exit:0\nio-error\nclose:0\n");
    expect(parsed(result).result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_RPC_FRAME_INVALID" },
    });
  });

  const posixIt = it.skipIf(process.platform === "win32");
  posixIt.each([false, true])(
    "Scenario: 主进程在 TERM 后退出但 RPC 管道仍占用时有界阻断 (另组=%s)",
    async (detached) => {
      const root = await temporaryRoot();
      const capture = await createFakeRuntime(
        root,
        "compatibility-eof-term-holder",
      );
      let holder: Socket | undefined;
      // Hold a cleanup channel for only this fixture, even if the CLI times out.
      const control = createServer((socket) => {
        holder = socket;
      });
      control.listen(0, "127.0.0.1");
      try {
        await once(control, "listening", {
          signal: AbortSignal.timeout(3_000),
        });
        const address = control.address();
        if (address === null || typeof address === "string")
          throw new Error("Expected fixture TCP listener");
        await writeFile(
          `${capture}.holder`,
          JSON.stringify({ port: address.port, detached }),
        );
        const result = await runHarness(
          root,
          compatibilityRequest(root),
          {},
          { timeout: 6_000 },
        );
        expect(await readFile(`${capture}.term`, "utf8")).toBe(
          "TERM: exit 0\n",
        );
        expect(
          result.code,
          "CLI did not exit before the independent test deadline",
        ).toBe(0);
        expect(parsed(result).result).toMatchObject({
          status: "blocked",
          blocker: { code: "OMP_HARNESS_OMP_UNAVAILABLE" },
        });
        if (holder === undefined)
          throw new Error("Expected connected pipe holder");
        if (detached) expect(holder.destroyed).toBe(false);
        else if (!holder.destroyed)
          await once(holder, "close", { signal: AbortSignal.timeout(1_000) });
      } finally {
        holder?.destroy();
        const closed = Promise.withResolvers<void>();
        control.close(() => closed.resolve());
        await closed.promise;
      }
    },
  );

  it("Scenario: 冷缓存目录发现与隐式本地 Provider 均不连接", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "compatibility-discovery");
    const result = parsed(await runHarness(root, compatibilityRequest(root)));
    expect(result.result).toMatchObject({
      status: "passed",
      agentInvoked: false,
    });
  });

  it("Scenario: 运行时状态 UI 更新不触发交互审批", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "status-update");
    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result.status).toBe("passed");
    await expect(
      readFile(join(root, "runtime-ui-responses.jsonl"), "utf8"),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("Scenario: 运行时 Widget UI 更新不触发交互审批", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "widget-update");
    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result.status).toBe("passed");
    await expect(
      readFile(join(root, "runtime-ui-responses.jsonl"), "utf8"),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("Scenario: 传统内联 local prompt 确认保持兼容", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "safe");
    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result).toMatchObject({
      status: "passed",
      agentInvoked: false,
      commandResults: {
        help: "passed",
        status: "passed",
        report: "passed",
        "onboard plan": "passed",
      },
    });
  });

  it("Scenario: 精确 tarball 安装后才加载受测 Plugin", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "installed-plugin-required");
    await createFakeBun(root);
    const tarballPath = join(root, "plugin.tgz");
    await writeFile(tarballPath, "fixture tarball", "utf8");
    const result = parsed(
      await runHarness(
        root,
        {
          schemaVersion: 1,
          operation: "compatibility",
          input: {
            testedRuntimeVersion: "18.11.1",
            pluginPackagePath: join(root, "plugin"),
            pluginTarballPath: tarballPath,
            sandboxRoot: join(root, "compatibility"),
            commands: ["help", "status", "report", "onboard plan"],
          },
        },
        {
          PATH: `${join(root, "bin")}:${process.env.PATH ?? ""}`,
          KPI_OMP_PLUGIN_TARBALL: tarballPath,
        },
      ),
    );

    expect(result.result).toMatchObject({
      status: "passed",
      agentInvoked: false,
      commandResults: {
        help: "passed",
        status: "passed",
        report: "passed",
        "onboard plan": "passed",
      },
    });
  });

  it("Scenario: OMP 本地命令在扩展启用时仍不开放工具", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "deferred-prompt-result");
    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result).toMatchObject({
      status: "passed",
      agentInvoked: false,
      commandResults: {
        help: "passed",
        status: "passed",
        report: "passed",
        "onboard plan": "passed",
      },
    });
  });

  it.each([
    ["deferred-prompt-result-malformed", "OMP_HARNESS_RPC_FRAME_INVALID"],
    ["deferred-prompt-result-unbound", "OMP_HARNESS_RPC_FRAME_INVALID"],
    ["deferred-prompt-result-agent-invoked", "OMP_HARNESS_RPC_FRAME_INVALID"],
    ["deferred-prompt-result-duplicate", "OMP_HARNESS_RPC_FRAME_INVALID"],
  ] as const)("Scenario: 无效的延迟 local prompt 结果失败关闭: %s", async (behavior, code) => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, behavior);
    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code },
    });
  });

  it("Scenario: 缺少延迟 local prompt 结果在有界期限后失败关闭", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "deferred-prompt-result-timeout");
    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_TIMEOUT" },
    });
  }, 20_000);

  it("Scenario: 兼容性检查要求 Onboard plan 的有界通知", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "compatibility-no-plan");
    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_UI_APPROVAL_DENIED" },
    });
  }, 20_000);

  it("Scenario: 兼容性检查拒绝无关的帮助输出", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "compatibility-unrelated-help-output");
    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_REPORT_INVALID" },
    });
  }, 20_000);

  it("Scenario: 兼容性检查拒绝无关的状态输出", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "compatibility-unrelated-status-output");
    const result = parsed(await runHarness(root, compatibilityRequest(root)));

    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_REPORT_INVALID" },
    });
  }, 20_000);

  it("does not downgrade a bare execution prompt acknowledgment followed by agent_start", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "deferred-agent-start");
    const result = parsed(await runHarness(root, executeRequest()));

    expect(result.result).toMatchObject({
      status: "completed",
      executionProcessId: "execution-process",
    });
  });

  it("Scenario: 只读兼容性不传递已登录 profile 或研究模型身份", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "compat-agent-directory");
    const agentDirectory = join(root, "dedicated-agent");
    await mkdir(agentDirectory);
    await writeFile(
      join(agentDirectory, "models.yml"),
      "external profile canary",
    );
    const result = parsed(
      await runHarness(root, compatibilityRequest(root), {
        KPI_OMP_COMPAT_AGENT_DIR: agentDirectory,
        KPI_OMP_EXECUTION_MODEL_ID: undefined,
        KPI_OMP_JUDGE_MODEL_ID: undefined,
        KPI_OMP_EXECUTION_PROCESS_ID: undefined,
        KPI_OMP_JUDGE_PROCESS_ID: undefined,
      }),
    );
    expect(result.result).toMatchObject({
      status: "passed",
      agentInvoked: false,
    });
    const runtimeAgentDirectory = (
      await readFile(join(root, "compat-agent-directory.txt"), "utf8")
    ).trim();
    expect(runtimeAgentDirectory).not.toBe(await realpath(agentDirectory));
    await expect(access(runtimeAgentDirectory)).rejects.toMatchObject({
      code: "ENOENT",
    });
    await expect(readdir(agentDirectory)).resolves.toEqual(["models.yml"]);
  });

  it.each([
    ".mcp.json",
    ".omp/config.yml",
    ".vscode/mcp.json",
  ])("Scenario: 项目 MCP 与其配置覆盖不能进入授权 RPC (%s)", async (path) => {
    const root = await temporaryRoot();
    const capture = await createFakeRuntime(root, "safe");
    const request = executeRequest() as { input: Record<string, unknown> };
    const startingFiles = {
      ...fixture.startingFiles,
      [path]: "fixture config",
    };
    const withMcp = {
      ...fixture,
      startingFiles,
      startingSnapshotSha256: startingFilesSha256(startingFiles),
    };
    const result = parsed(
      await runHarness(root, {
        ...request,
        input: {
          ...request.input,
          fixture: withMcp,
          fixtureSha256: valueStudyFixtureSha256(withMcp),
        },
      }),
    );
    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_WORKSPACE_CONFINEMENT_VIOLATION" },
    });
    await expect(access(capture)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("fails closed for absent explicit identities and malformed public RPC frames", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "safe");
    const missing = parsed(
      await runHarness(
        root,
        {
          schemaVersion: 1,
          operation: "preflight",
          input: {
            executionModelId: "execution/model",
            judgeModelId: "judge/model",
            runtimeVersion: "18.11.1",
          },
        },
        { KPI_OMP_RUNTIME_ROOT: undefined },
      ),
    );
    expect(missing.result.blocker?.code).toBe("OMP_HARNESS_IDENTITY_REQUIRED");

    const malformedRoot = await temporaryRoot();
    await createFakeRuntime(malformedRoot, "malformed-frame");
    const malformed = parsed(await runHarness(malformedRoot, executeRequest()));
    expect(malformed.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_RPC_FRAME_INVALID" },
    });
  }, 10_000);
  it("does not issue a host-tool result after a fatal public RPC frame", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "fatal-before-tool");
    const result = parsed(await runHarness(root, executeRequest()));

    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_RPC_FRAME_INVALID" },
    });
    await expect(
      readFile(join(root, "runtime-tool-results.jsonl"), "utf8"),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it.each([
    ["unknown-tool", "OMP_HARNESS_TOOL_POLICY_VIOLATION"],
    ["workspace-escape", "OMP_HARNESS_WORKSPACE_CONFINEMENT_VIOLATION"],
    ["secret", "OMP_HARNESS_SENSITIVE_OUTPUT"],
  ] as const)("fails closed and suppresses output for %s", async (behavior, code) => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, behavior);
    const result = parsed(await runHarness(root, executeRequest()));
    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code },
    });
    expect(JSON.stringify(result)).not.toContain("secret-value");
  });

  it("blocks a model-requested validator before it executes generated code", async () => {
    const root = await temporaryRoot();
    const marker = join(root, "model-validation-escape.txt");
    await createFakeRuntime(root, "model-validation-escape");
    const result = parsed(await runHarness(root, executeRequest()));

    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_TOOL_POLICY_VIOLATION" },
    });
    await expect(access(marker)).rejects.toMatchObject({ code: "ENOENT" });
    await expect(
      readFile(join(root, "runtime-host-tools.jsonl"), "utf8"),
    ).resolves.not.toContain("kpi_validate");
  });

  it("blocks a final symlink write before it escapes the isolated workspace", async () => {
    const root = await temporaryRoot();
    const marker = join(root, "model-validation-escape.txt");
    await createFakeRuntime(root, "write-symlink");
    const result = parsed(await runHarness(root, executeRequest()));

    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_WORKSPACE_CONFINEMENT_VIOLATION" },
    });
    await expect(access(marker)).rejects.toMatchObject({ code: "ENOENT" });
  });
  it("blocks an exact-replace symlink before it escapes the isolated workspace", async () => {
    const root = await temporaryRoot();
    const marker = join(root, "model-validation-escape.txt");
    await createFakeRuntime(root, "replace-symlink");
    const result = parsed(await runHarness(root, executeRequest()));

    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_WORKSPACE_CONFINEMENT_VIOLATION" },
    });
    await expect(readFile(marker, "utf8")).resolves.toBe("initial");
  });

  it.each([
    ["private-path", "/private/var/folders/kpi-private-path"],
    ["workspace-path", "/workspace/private-path"],
    ["bare-token", "token=bare-secret-value"],
  ] as const)("blocks and redacts unsafe Runtime text: %s", async (behavior, unsafeText) => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, behavior);
    const result = await runHarness(root, executeRequest());
    const response = parsed(result);

    expect(response.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_SENSITIVE_OUTPUT" },
    });
    expect(result.stdout).not.toContain(unsafeText);
  });
  it.each([
    ["file-uri-path", "file:///private/var/folders/kpi-file-uri-path"],
    [
      "file-uri-single-slash-path",
      "file:/private/var/folders/kpi-file-uri-single-slash-path",
    ],
  ] as const)("rejects unsafe public command-output URI before report parsing: %s", async (behavior, unsafeText) => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, behavior);
    const result = await runHarness(root, executeRequest());
    const response = parsed(result);

    expect(response.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_SENSITIVE_OUTPUT" },
    });
    expect(result.stdout).not.toContain(unsafeText);
  });

  it("blocks and redacts unsafe public command output before report parsing", async () => {
    const root = await temporaryRoot();
    const unsafeText = "/private/var/folders/kpi-command-output";
    await createFakeRuntime(root, "unsafe-command-output");
    const result = await runHarness(root, executeRequest());
    const response = parsed(result);

    expect(response.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_SENSITIVE_OUTPUT" },
    });
    expect(result.stdout).not.toContain(unsafeText);
  });

  it("fails closed instead of approving an execution-time confirmation", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "execution-confirm");
    const result = parsed(await runHarness(root, executeRequest()));
    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_UI_APPROVAL_DENIED" },
    });
  });

  it("approves only the expected Onboard-init confirmation during its command exchange", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "onboard-init-confirm");
    const result = parsed(await runHarness(root, executeRequest()));
    expect(result.result).toMatchObject({ status: "completed" });
  });

  it("fails closed when an Onboard plan observation is absent before initialization", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "onboard-init-no-plan");
    const result = parsed(await runHarness(root, executeRequest()));
    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_UI_APPROVAL_DENIED" },
    });
  }, 20_000);

  it.each([
    "onboard-init-digest-mismatch",
    "onboard-init-title-mismatch",
  ] as const)("fails closed when the Onboard-init confirmation does not match the observed plan: %s", async (behavior) => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, behavior);
    const result = parsed(await runHarness(root, executeRequest()));
    expect(result.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_UI_APPROVAL_DENIED" },
    });
  });

  it("gives the blind Judge no tools and binds only masked artifacts to its result", async () => {
    const root = await temporaryRoot();
    await createFakeRuntime(root, "safe");
    const artifact = { finalResponse: "bounded result", commandOutcomes: [] };
    const result = parsed(
      await runHarness(root, {
        schemaVersion: 1,
        operation: "judge",
        input: {
          runId: "p0-harness-run",
          fixtureId: fixture.id,
          fixtureSha256: valueStudyFixtureSha256(fixture),
          rubric: fixture.rubric,
          first: {
            artifact,
            artifactSha256: acceptanceArtifactSha256(artifact),
          },
          second: {
            artifact,
            artifactSha256: acceptanceArtifactSha256(artifact),
          },
        },
      }),
    );
    expect(result).toMatchObject({
      operation: "judge",
      result: { status: "completed", judgeProcessId: "judge-process" },
    });
    expect(result.result).not.toHaveProperty("provider");

    const toolRoot = await temporaryRoot();
    await createFakeRuntime(toolRoot, "judge-tool");
    const blocked = parsed(
      await runHarness(toolRoot, {
        schemaVersion: 1,
        operation: "judge",
        input: {
          runId: "p0-harness-run",
          fixtureId: fixture.id,
          fixtureSha256: valueStudyFixtureSha256(fixture),
          rubric: fixture.rubric,
          first: {
            artifact,
            artifactSha256: acceptanceArtifactSha256(artifact),
          },
          second: {
            artifact,
            artifactSha256: acceptanceArtifactSha256(artifact),
          },
        },
      }),
    );
    expect(blocked.result).toMatchObject({
      status: "blocked",
      blocker: { code: "OMP_HARNESS_TOOL_POLICY_VIOLATION" },
    });
  });
  it("smoke-only: exact local OMP 19.6.1 blocks a dependency-resolved packed host before RPC without a provider", async (context) => {
    const root = await temporaryRoot();
    const candidate = await extractPackedPlugin(root);
    const installation = await installPackedPlugin(root, candidate.tarball);
    if ("unavailable" in installation) {
      console.warn(`[packed-host smoke] SKIP: ${installation.unavailable}`);
      context.skip(installation.unavailable);
    }
    const packedPlugin = installation.installed;
    const home = join(root, "isolated-home");
    const project = join(root, "project");
    const agent = join(root, "agent");
    const otherRuntimeConfig = join(home, "other-runtime");
    await Promise.all([
      mkdir(agent, { recursive: true }),
      mkdir(otherRuntimeConfig, { recursive: true }),
      mkdir(join(project, ".omp"), { recursive: true }),
    ]);
    await Promise.all([
      writeFile(
        join(otherRuntimeConfig, "config.json"),
        '{"owner":"other-runtime"}\n',
        "utf8",
      ),
      writeFile(
        join(project, ".omp", "config.yml"),
        "disabledProviders:\n  - ollama\n  - llama.cpp\n  - lm-studio\n",
        "utf8",
      ),
    ]);
    const before = await Promise.all([
      snapshotDirectory(candidate.packageDirectory),
      snapshotDirectory(project),
      snapshotDirectory(agent),
      snapshotDirectory(otherRuntimeConfig),
    ]);

    await expect(
      runPackedHostSmoke({
        executable: await localOmpExecutable(),
        plugin: packedPlugin,
        project,
        home,
        agent,
      }),
    ).rejects.toMatchObject({
      message: expect.stringMatching(
        /(?:^actual OMP host ended during its public RPC exchange: |\r?\n)No (?:default model selected|models available)\b/,
      ),
      cause: { exitCode: 1, signal: null, stdoutBytes: 0 },
    });

    const after = await Promise.all([
      snapshotDirectory(candidate.packageDirectory),
      snapshotDirectory(project),
      snapshotDirectory(agent),
      snapshotDirectory(otherRuntimeConfig),
    ]);
    expect(after[0]).toBe(before[0]);
    expect(after[1]).toBe(before[1]);
    expect(after[2]).not.toBe(before[2]);
    expect(after[3]).toBe(before[3]);
    await expect(readdir(agent)).resolves.toContain("agent.db");
    console.info(
      "[packed-host smoke] OMP 19.6.1 exited 1 before any RPC output without a provider; directory assertions passed",
    );
    // A cold OMP process can cross the one-minute startup boundary under a full serial suite.
  }, 90_000);
});
