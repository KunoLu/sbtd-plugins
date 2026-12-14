/**
 * sbtd_validate (T10) — pre structural-evidence guidance / post structural-evidence + project tests.
 *
 * Aligned to 640-skills v2.2.0: Graft backend and MCP bridge are retired.
 * Structural evidence prefers actual source, LSP, and contracts, with optional
 * local `ast-grep` or `rg` when already available. An empty result or exit 0 is
 * not proof of no impact. Host injects cwd and test overrides; model never
 * supplies trust handles.
 */

import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  resolveWorkflowMode,
  type WorkflowMode,
  type WorkflowModeSource,
} from "../backends/sbtd-task.js";
import { optionalHostBag, optionalHostCwd } from "../host-context.js";
import { getSession } from "../state.js";
import {
  type PlanToolExec,
  sessionIdFromExec,
  type ToolsHost,
} from "./plan.js";

export const SBTD_VALIDATE_TOOL_NAME = "sbtd_validate";

export const VALIDATE_PHASES = ["pre", "post"] as const;
export type ValidatePhase = (typeof VALIDATE_PHASES)[number];

/** Model-visible args only (Q1A). */
export type ValidateInput = {
  phase: string;
  target?: string;
  direction?: string;
  scope?: string;
  /** Optional workflow_mode override (R1 Q4 layer 1: tool param). */
  workflow_mode?: string;
};

export type StructuralEvidenceResult = {
  status: "manual-check" | "skipped";
  preferred: readonly ["source", "LSP", "contract"];
  optionalTools: readonly ["ast-grep", "rg"];
  summary: string;
  reason?: string;
};

export type TestsResult = {
  status: "done" | "skipped" | "failed" | "not-applicable";
  summary: string;
};

export type ValidateSessionSlice = {
  pre?: "done" | "skipped";
  post?: "done" | "blocked";
};

export type ValidateToolResult = {
  phase: ValidatePhase;
  structuralEvidence: StructuralEvidenceResult;
  tests?: TestsResult;
  validate: ValidateSessionSlice;
  /** Resolved workflow mode + source layer (R3 Q4 A). */
  workflowMode: WorkflowMode;
  workflowModeSource: WorkflowModeSource;
  workflowModeNote?: string;
};

/**
 * Host-injected trust handles + test overrides (Q1A).
 * Never exposed on the model tool schema.
 */
export type ValidateHostOptions = {
  cwd?: string;
  /** Host-injected workflow_mode (R1 Q4 layer 1: host injection). */
  workflowMode?: string;
  /** Override project-test runner (tests / host). */
  runTests?: (cwd: string) => Promise<TestsResult>;
  /** Cap for spawned test commands. Default 120s. */
  testTimeoutMs?: number;
  /** Per-invocation cancellation (from ToolRunContext.signal). */
  signal?: AbortSignal;
};

/**
 * PluginHost surface for production injection (Q1A).
 * `validateHost` is explicit; otherwise cwd is derived from host context.
 */
export type ValidatePluginHost = ToolsHost & {
  cwd?: string;
  validateHost?: ValidateHostOptions;
};

export type ValidateToolDefinition = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  output: {
    schema: Record<string, unknown>;
    render: (
      args: unknown,
      value: ValidateToolResult,
    ) => Array<{ type: "text"; text: string }>;
  };
  isConcurrencySafe: (args: unknown) => false;
  execute: (
    args: ValidateInput,
    exec: PlanToolExec,
  ) => Promise<ValidateToolResult>;
};

const DEFAULT_TEST_TIMEOUT_MS = 120_000;
const TERM_GRACE_MS = 5_000;

const PREFERRED_EVIDENCE = ["source", "LSP", "contract"] as const;
const OPTIONAL_SEARCH_TOOLS = ["ast-grep", "rg"] as const;

const FORBIDDEN_MODEL_KEYS = [
  "cwd",
  "mcp",
  "runRefresh",
  "serverName",
  "toolNames",
] as const;

const META_CHAR_RE = /[;&|`$<>]/;

/** Allowlisted executables for docs-discovered and package-manager test commands. */
const ALLOWED_TEST_COMMANDS = new Set([
  "pnpm",
  "yarn",
  "bun",
  "npm",
  "pytest",
  "uv",
  "go",
  "gradle",
  "gradlew",
  "swift",
]);

function isValidatePhase(value: string): value is ValidatePhase {
  return (VALIDATE_PHASES as readonly string[]).includes(value);
}

function preStructuralEvidence(
  target: string,
  direction?: string,
): StructuralEvidenceResult {
  if (!target) {
    return {
      status: "skipped",
      preferred: PREFERRED_EVIDENCE,
      optionalTools: OPTIONAL_SEARCH_TOOLS,
      reason: "missing-target",
      summary:
        "Pre structural check skipped: no target provided. Prefer actual source, LSP, and contracts (use ast-grep or rg only when already available); an empty result or exit 0 is not proof of no impact.",
    };
  }
  const dirText =
    typeof direction === "string" && direction.trim() !== ""
      ? ` (direction: ${direction.trim()})`
      : "";
  return {
    status: "manual-check",
    preferred: PREFERRED_EVIDENCE,
    optionalTools: OPTIONAL_SEARCH_TOOLS,
    summary: `Pre structural evidence for "${target}"${dirText}: inspect actual source, LSP, and contracts within the authorized repository root; use ast-grep or rg only when already available (do not install a search tool merely to fill a report). An empty result or exit 0 is not proof of no impact.`,
  };
}

function postStructuralEvidence(scope?: string): StructuralEvidenceResult {
  const scopeText =
    typeof scope === "string" && scope.trim() !== ""
      ? ` (scope: ${scope.trim()})`
      : "";
  return {
    status: "manual-check",
    preferred: PREFERRED_EVIDENCE,
    optionalTools: OPTIONAL_SEARCH_TOOLS,
    summary: `Post structural evidence${scopeText}: verify changes against actual source, LSP, and contracts within the authorized repository root (optional ast-grep or rg when already available); record the diff basis including untracked, deleted, renamed, mode-only, and unindexed files. An empty result or exit 0 is not proof of no impact.`,
  };
}

function readTextIfPresent(path: string): string | null {
  try {
    if (!existsSync(path)) return null;
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
}

type DiscoveredCommand = {
  command: string;
  args: string[];
  source: string;
};

function detectPackageManager(cwd: string): "pnpm" | "yarn" | "bun" | "npm" {
  if (existsSync(join(cwd, "pnpm-lock.yaml"))) return "pnpm";
  if (existsSync(join(cwd, "yarn.lock"))) return "yarn";
  if (existsSync(join(cwd, "bun.lockb")) || existsSync(join(cwd, "bun.lock"))) {
    return "bun";
  }
  return "npm";
}

function commandFromPackageScripts(cwd: string): DiscoveredCommand | null {
  const pkgPath = join(cwd, "package.json");
  const raw = readTextIfPresent(pkgPath);
  if (raw == null) return null;
  let scripts: Record<string, unknown> | undefined;
  try {
    const pkg = JSON.parse(raw) as { scripts?: Record<string, unknown> };
    scripts = pkg.scripts;
  } catch {
    return null;
  }
  if (scripts == null || typeof scripts.test !== "string") return null;
  const pm = detectPackageManager(cwd);
  // Report-type tests: native command, no rtk (§T10 / Q2A implementation).
  if (pm === "pnpm") {
    return {
      command: "pnpm",
      args: ["test"],
      source: "package.json#scripts.test",
    };
  }
  if (pm === "yarn") {
    return {
      command: "yarn",
      args: ["test"],
      source: "package.json#scripts.test",
    };
  }
  if (pm === "bun") {
    // Honor package.json#scripts.test via `bun run test` (not Bun's built-in runner).
    return {
      command: "bun",
      args: ["run", "test"],
      source: "package.json#scripts.test",
    };
  }
  return {
    command: "npm",
    args: ["test", "--"],
    source: "package.json#scripts.test",
  };
}

function argsAreSafe(args: string[]): boolean {
  return args.every((a) => a.length > 0 && !META_CHAR_RE.test(a));
}

function finalizeDiscovered(
  parts: string[],
  source: string,
): DiscoveredCommand | null {
  if (parts.length < 1) return null;
  let command = parts[0];
  const args = parts.slice(1);
  if (command == null) return null;
  // Normalize ./gradlew → gradlew (spawn under cwd).
  if (command === "./gradlew" || command.endsWith("/gradlew")) {
    command = "gradlew";
  }
  if (!ALLOWED_TEST_COMMANDS.has(command)) return null;
  if (!argsAreSafe(args)) return null;
  return { command, args, source };
}

type DocCommandFamily = "node" | "python" | "go" | "gradle" | "swift";

type DocCandidate = DiscoveredCommand & {
  index: number;
  family: DocCommandFamily;
};

/** Patterns used to harvest every documented test candidate (not preference order). */
const DOC_COMMAND_PATTERNS: RegExp[] = [
  // Use [ \t] (not \s) for same-line args so a catalog line cannot swallow the next.
  /(?:^|\n)[ \t]*(?:[-*][ \t]*)?(?:`)?((?:pnpm|yarn|bun|npm)(?:[ \t]+run)?[ \t]+test)(?:`)?(?=[ \t]*(?:\n|$))/gi,
  /(?:^|\n)[ \t]*(?:[-*][ \t]*)?(?:`)?(uv[ \t]+run[ \t]+pytest(?:[ \t]+[^\n;`|&$<>]+)?)(?:`)?(?=[ \t]*(?:\n|$))/gi,
  /(?:^|\n)[ \t]*(?:[-*][ \t]*)?(?:`)?(pytest(?:[ \t]+[^\n;`|&$<>]+)?)(?:`)?(?=[ \t]*(?:\n|$))/gi,
  /(?:^|\n)[ \t]*(?:[-*][ \t]*)?(?:`)?(go[ \t]+test(?:[ \t]+[^\n;`|&$<>]+)?)(?:`)?(?=[ \t]*(?:\n|$))/gi,
  /(?:^|\n)[ \t]*(?:[-*][ \t]*)?(?:`)?((?:\.\/)?gradlew[ \t]+test(?:[ \t]+[^\n;`|&$<>]+)?|gradle[ \t]+test(?:[ \t]+[^\n;`|&$<>]+)?)(?:`)?(?=[ \t]*(?:\n|$))/gi,
  /(?:^|\n)[ \t]*(?:[-*][ \t]*)?(?:`)?(swift[ \t]+test(?:[ \t]+[^\n;`|&$<>]+)?)(?:`)?(?=[ \t]*(?:\n|$))/gi,
];

function familyForCommand(
  command: string,
  args: string[],
): DocCommandFamily | null {
  if (
    command === "pnpm" ||
    command === "yarn" ||
    command === "bun" ||
    command === "npm"
  ) {
    return "node";
  }
  if (command === "pytest") return "python";
  if (command === "uv" && args[0] === "run" && args[1] === "pytest") {
    return "python";
  }
  if (command === "go") return "go";
  if (command === "gradle" || command === "gradlew") return "gradle";
  if (command === "swift") return "swift";
  return null;
}

/**
 * Infer applicable language families from workspace markers.
 * Node is strong only when scripts.test or a lockfile is present — a bare
 * package.json for tooling must not force npm over pytest/go in a catalog AGENTS.
 */
function detectProjectFamilies(cwd: string): Set<DocCommandFamily> {
  const families = new Set<DocCommandFamily>();
  const pkgRaw = readTextIfPresent(join(cwd, "package.json"));
  let hasScriptsTest = false;
  if (pkgRaw != null) {
    try {
      const pkg = JSON.parse(pkgRaw) as { scripts?: Record<string, unknown> };
      hasScriptsTest = typeof pkg.scripts?.test === "string";
    } catch {
      // ignore invalid package.json
    }
  }
  if (
    hasScriptsTest ||
    existsSync(join(cwd, "package-lock.json")) ||
    existsSync(join(cwd, "pnpm-lock.yaml")) ||
    existsSync(join(cwd, "yarn.lock")) ||
    existsSync(join(cwd, "bun.lockb")) ||
    existsSync(join(cwd, "bun.lock"))
  ) {
    families.add("node");
  }
  if (
    existsSync(join(cwd, "pyproject.toml")) ||
    existsSync(join(cwd, "requirements.txt")) ||
    existsSync(join(cwd, "setup.py")) ||
    existsSync(join(cwd, "setup.cfg")) ||
    existsSync(join(cwd, "Pipfile")) ||
    existsSync(join(cwd, "tox.ini")) ||
    existsSync(join(cwd, "pytest.ini")) ||
    existsSync(join(cwd, "conftest.py"))
  ) {
    families.add("python");
  }
  if (existsSync(join(cwd, "go.mod"))) {
    families.add("go");
  }
  if (
    existsSync(join(cwd, "build.gradle")) ||
    existsSync(join(cwd, "build.gradle.kts")) ||
    existsSync(join(cwd, "settings.gradle")) ||
    existsSync(join(cwd, "settings.gradle.kts")) ||
    existsSync(join(cwd, "gradlew"))
  ) {
    families.add("gradle");
  }
  if (existsSync(join(cwd, "Package.swift"))) {
    families.add("swift");
  }
  return families;
}

function collectDocCandidates(text: string, source: string): DocCandidate[] {
  const out: DocCandidate[] = [];
  const seen = new Set<string>();
  for (const re of DOC_COMMAND_PATTERNS) {
    re.lastIndex = 0;
    let match: RegExpExecArray | null = re.exec(text);
    while (match != null) {
      // Advance before any reject/continue so case-insensitive regex hits that
      // fail case-sensitive finalize (e.g. "NPM test") cannot infinite-loop.
      const current = match;
      match = re.exec(text);
      const captured = current[1];
      if (captured == null) continue;
      const parts = captured.trim().split(/\s+/).filter(Boolean);
      const discovered = finalizeDiscovered(parts, source);
      if (discovered == null) continue;
      const family = familyForCommand(discovered.command, discovered.args);
      if (family == null) continue;
      const key = `${current.index}:${discovered.command}:${discovered.args.join("\0")}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ ...discovered, index: current.index, family });
    }
  }
  return out;
}

function pickDocCandidate(
  candidates: DocCandidate[],
  families: Set<DocCommandFamily>,
): DiscoveredCommand | null {
  if (candidates.length === 0) return null;
  const applicable =
    families.size > 0
      ? candidates.filter((c) => families.has(c.family))
      : candidates;
  const pool = applicable.length > 0 ? applicable : candidates;
  pool.sort((a, b) => a.index - b.index);
  const best = pool[0];
  if (best == null) return null;
  return { command: best.command, args: best.args, source: best.source };
}

/**
 * Best-effort: pull an explicit test command line from AGENTS.md / README.md.
 * Supports npm-family and common non-Node project commands (pytest / go / gradle / swift).
 * Multi-candidate catalogs (npm + pytest + go together): select by project-type
 * markers, then earliest doc position among applicable commands — never by regex order alone.
 * No shell metacharacters; argv spawn only.
 */
function commandFromDocs(cwd: string): DiscoveredCommand | null {
  const families = detectProjectFamilies(cwd);
  for (const name of ["AGENTS.md", "README.md", "README_zh.md"] as const) {
    const text = readTextIfPresent(join(cwd, name));
    if (text == null) continue;
    const candidates = collectDocCandidates(text, name);
    const picked = pickDocCandidate(candidates, families);
    if (picked != null) return picked;
  }
  return null;
}

/**
 * Strategy priority (design §T10): AGENTS / README / package scripts / defaults.
 * No discoverable script ⇒ skipped + residual risk (never pretend passed).
 */
export function discoverProjectTestCommand(
  cwd: string,
): DiscoveredCommand | null {
  return commandFromDocs(cwd) ?? commandFromPackageScripts(cwd);
}

export type RunTestsOptions = {
  timeoutMs?: number;
  signal?: AbortSignal;
};

function resolveSpawnCommand(
  cwd: string,
  discovered: DiscoveredCommand,
): { command: string; args: string[] } {
  if (discovered.command === "gradlew") {
    const local = join(cwd, "gradlew");
    if (existsSync(local)) {
      return { command: local, args: discovered.args };
    }
  }
  return { command: discovered.command, args: discovered.args };
}

function terminateSpawned(child: ChildProcess): void {
  if (child.pid == null) return;
  try {
    if (process.platform !== "win32") {
      try {
        // When spawned detached, child is process-group leader.
        process.kill(-child.pid, "SIGTERM");
        return;
      } catch {
        // Not a group leader / already exited — fall through.
      }
    }
    child.kill("SIGTERM");
  } catch {
    // ignore
  }
}

function forceKillSpawned(child: ChildProcess): void {
  if (child.pid == null) return;
  try {
    if (process.platform !== "win32") {
      try {
        process.kill(-child.pid, "SIGKILL");
        return;
      } catch {
        // fall through
      }
    }
    child.kill("SIGKILL");
  } catch {
    // ignore
  }
}

export function defaultRunTests(
  cwd: string,
  timeoutMsOrOpts: number | RunTestsOptions = DEFAULT_TEST_TIMEOUT_MS,
): Promise<TestsResult> {
  const opts: RunTestsOptions =
    typeof timeoutMsOrOpts === "number"
      ? { timeoutMs: timeoutMsOrOpts }
      : timeoutMsOrOpts;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TEST_TIMEOUT_MS;
  const signal = opts.signal;

  const discovered = discoverProjectTestCommand(cwd);
  if (discovered == null) {
    // Q3A: cancel ≠ skipped/done — observe abort even on the no-command path.
    if (signal?.aborted) {
      const reason = signal.reason;
      if (reason instanceof Error) {
        return Promise.reject(reason);
      }
      return Promise.reject(
        new DOMException(
          "Project tests cancelled (no test command discovered).",
          "AbortError",
        ),
      );
    }
    return Promise.resolve({
      status: "skipped",
      summary:
        "No project test script found (checked AGENTS.md / README / package.json scripts). Residual risk: changes were not exercised by automated tests.",
    });
  }

  const spawnSpec = resolveSpawnCommand(cwd, discovered);
  const cmdLabel = `${discovered.command} ${discovered.args.join(" ")}`;

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (result: TestsResult) => {
      if (settled) return;
      settled = true;
      if (signal != null) {
        signal.removeEventListener("abort", onAbort);
      }
      resolve(result);
    };
    const finishAbort = () => {
      if (settled) return;
      settled = true;
      if (signal != null) {
        signal.removeEventListener("abort", onAbort);
      }
      const reason = signal?.reason;
      if (reason instanceof Error) {
        reject(reason);
        return;
      }
      reject(
        new DOMException(
          `Project tests cancelled (${discovered.source}: ${cmdLabel}).`,
          "AbortError",
        ),
      );
    };

    let child: ChildProcess;
    let timedOut = false;
    let cancelled = false;
    let killEscalate: ReturnType<typeof setTimeout> | undefined;

    const armKillEscalate = () => {
      if (killEscalate != null) return;
      killEscalate = setTimeout(() => {
        forceKillSpawned(child);
      }, TERM_GRACE_MS);
    };

    const onAbort = () => {
      cancelled = true;
      terminateSpawned(child);
      armKillEscalate();
    };

    try {
      child = spawn(spawnSpec.command, spawnSpec.args, {
        cwd,
        stdio: ["ignore", "pipe", "pipe"],
        env: process.env,
        shell: false,
        // Own process group on Unix so SIGTERM can cover descendants.
        detached: process.platform !== "win32",
      });
    } catch (err) {
      finish({
        status: "failed",
        summary: `Failed to spawn tests (${discovered.source}: ${cmdLabel}): ${
          err instanceof Error ? err.message : String(err)
        }`,
      });
      return;
    }

    let stdout = "";
    let stderr = "";
    child.stdout?.setEncoding("utf8");
    child.stderr?.setEncoding("utf8");
    child.stdout?.on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr?.on("data", (chunk: string) => {
      stderr += chunk;
    });

    const timer = setTimeout(() => {
      timedOut = true;
      terminateSpawned(child);
      armKillEscalate();
      // Do not finish yet — wait for close so the owned process reaches quiescence.
    }, timeoutMs);

    if (signal != null) {
      if (signal.aborted) {
        onAbort();
      } else {
        signal.addEventListener("abort", onAbort, { once: true });
      }
    }

    child.on("error", (err) => {
      clearTimeout(timer);
      // Retain group SIGKILL after cancel/timeout even if the leader errors out.
      if (!timedOut && !cancelled && killEscalate != null) {
        clearTimeout(killEscalate);
      }
      if (cancelled) {
        finishAbort();
        return;
      }
      finish({
        status: "failed",
        summary: `Project tests spawn error (${discovered.source}): ${err.message}`,
      });
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      // Q3A cancel / timeout: keep process-group SIGKILL armed through the grace
      // window even after the leader closes (descendants may still be alive).
      if (!timedOut && !cancelled && killEscalate != null) {
        clearTimeout(killEscalate);
      }
      const combined = [stdout.trim(), stderr.trim()]
        .filter(Boolean)
        .join("\n");
      if (cancelled) {
        // Cancel ≠ test failure: propagate abort; caller must not set post=blocked.
        finishAbort();
        return;
      }
      if (timedOut) {
        finish({
          status: "failed",
          summary: `Project tests timed out after ${timeoutMs}ms (${discovered.source}: ${cmdLabel}).`,
        });
        return;
      }
      if (code === 0) {
        finish({
          status: "done",
          summary: `Project tests passed (${discovered.source}: ${cmdLabel}).${
            combined ? `\n${combined.slice(0, 4000)}` : ""
          }`,
        });
      } else {
        finish({
          status: "failed",
          summary: `Project tests failed with exit ${code == null ? "null" : code} (${discovered.source}: ${cmdLabel}).${
            combined ? `\n${combined.slice(0, 4000)}` : ""
          }`,
        });
      }
    });
  });
}

/** Pick only model-visible keys (Q1A); drop trust-handle extras if present. */
export function pickValidateInput(args: unknown): ValidateInput {
  const src =
    args != null && typeof args === "object"
      ? (args as Record<string, unknown>)
      : {};
  const out: ValidateInput = {
    phase: typeof src.phase === "string" ? src.phase : "",
  };
  if (typeof src.target === "string") out.target = src.target;
  if (typeof src.direction === "string") out.direction = src.direction;
  if (typeof src.scope === "string") out.scope = src.scope;
  if (typeof src.workflow_mode === "string") {
    out.workflow_mode = src.workflow_mode;
  }
  return out;
}

/** Q3A: abort must not persist validate.post — reject like defaultRunTests. */
function throwIfAborted(signal: AbortSignal | undefined): void {
  if (signal == null || !signal.aborted) return;
  const reason = signal.reason;
  if (reason instanceof Error) throw reason;
  throw new DOMException("sbtd_validate cancelled.", "AbortError");
}

/**
 * Resolve host-owned cwd + options for production registration (Q1A).
 * Explicit `validateHost` wins; otherwise derive cwd from host context.
 */
export function resolveValidateHost(
  ctx: ValidatePluginHost,
): ValidateHostOptions {
  const explicit =
    optionalHostBag<ValidateHostOptions>(ctx, "validateHost") ?? {};
  const cwd = optionalHostCwd(ctx, explicit.cwd);

  return {
    ...explicit,
    cwd,
  };
}

export async function sbtdValidate(
  sessionId: string,
  input: ValidateInput,
  host: ValidateHostOptions = {},
): Promise<ValidateToolResult> {
  if (!isValidatePhase(input.phase)) {
    throw new Error(
      `sbtd_validate: phase must be one of ${VALIDATE_PHASES.join(", ")}`,
    );
  }
  const phase = input.phase;
  const cwd = host.cwd ?? process.cwd();
  const session = getSession(sessionId);
  const modeResolution = resolveWorkflowMode({
    param: input.workflow_mode,
    host: host.workflowMode,
    cwd,
  });
  const modeFields = {
    workflowMode: modeResolution.mode,
    workflowModeSource: modeResolution.source,
    ...(modeResolution.note !== undefined
      ? { workflowModeNote: modeResolution.note }
      : {}),
  };

  if (phase === "pre") {
    const target = typeof input.target === "string" ? input.target.trim() : "";
    const structuralEvidence = preStructuralEvidence(target, input.direction);
    const pre = structuralEvidence.status === "skipped" ? "skipped" : "done";
    session.validate.pre = pre;
    const validate: ValidateSessionSlice = { pre };
    if (session.validate.post !== undefined) {
      validate.post = session.validate.post;
    }
    return {
      phase,
      structuralEvidence,
      validate,
      ...modeFields,
    };
  }

  // phase === "post"
  const structuralEvidence = postStructuralEvidence(input.scope);
  const timeoutMs = host.testTimeoutMs ?? DEFAULT_TEST_TIMEOUT_MS;
  const tests = host.runTests
    ? await host.runTests(cwd)
    : await defaultRunTests(cwd, {
        timeoutMs,
        ...(host.signal != null ? { signal: host.signal } : {}),
      });

  // Q3A: cancel ≠ test failure — never persist post after abort (injected runners
  // and no-command skipped alike). Re-check before mutation.
  throwIfAborted(host.signal);

  // Q4A: failed tests ⇒ post=blocked; no-script skip ⇒ post=done.
  const post: "done" | "blocked" =
    tests.status === "failed" ? "blocked" : "done";
  session.validate.post = post;

  const validate: ValidateSessionSlice = { post };
  if (session.validate.pre !== undefined) {
    validate.pre = session.validate.pre;
  }
  return {
    phase,
    structuralEvidence,
    tests,
    validate,
    ...modeFields,
  };
}

export const SBTD_VALIDATE_DESCRIPTION =
  "Pre/post verification aligned to 640-skills v2.2.0: structural evidence prefers actual source, LSP, and contracts (with optional local ast-grep or rg when already available; empty results or exit 0 never prove no impact). phase=pre records target structural-check guidance (skipped if target missing); phase=post records diff-basis structural guidance and runs project tests. post=blocked only when tests fail. No test script ⇒ skipped/not-applicable + residual risk (never fake passed). Host-owned cwd and test options are host-injected — do not pass them.";

export function createValidateTool(
  host: ValidateHostOptions = {},
): ValidateToolDefinition {
  return {
    name: SBTD_VALIDATE_TOOL_NAME,
    description: SBTD_VALIDATE_DESCRIPTION,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        phase: {
          type: "string",
          enum: [...VALIDATE_PHASES],
          description:
            "pre = record source/LSP/contract structural-check guidance before edits; post = record diff-basis guidance and run project tests.",
        },
        target: {
          type: "string",
          description:
            "Optional target symbol/path for phase=pre structural inspection.",
        },
        direction: {
          type: "string",
          description:
            "Optional inspection direction hint for phase=pre (analysis hint only).",
        },
        scope: {
          type: "string",
          description:
            "Optional post-change scope hint for phase=post structural inspection.",
        },
        workflow_mode: {
          type: "string",
          enum: ["strict", "default", "lite"],
          description:
            "Optional workflow_mode override (layer 1). Absent ⇒ host injection → active task.md → default.",
        },
      },
      required: ["phase"],
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          phase: { type: "string" },
          structuralEvidence: { type: "object" },
          tests: { type: "object" },
          validate: { type: "object" },
          workflowMode: { type: "string" },
          workflowModeSource: { type: "string" },
          workflowModeNote: { type: "string" },
        },
      },
      render(_args, value) {
        const lines = [
          `phase: ${value.phase}`,
          `structuralEvidence.status: ${value.structuralEvidence.status}`,
          `structuralEvidence.preferred: ${value.structuralEvidence.preferred.join(", ")}`,
          `structuralEvidence.optionalTools: ${value.structuralEvidence.optionalTools.join(", ")}`,
          `workflowMode: ${value.workflowMode}`,
          `workflowModeSource: ${value.workflowModeSource}`,
        ];
        if (value.workflowModeNote !== undefined) {
          lines.push(`workflowModeNote: ${value.workflowModeNote}`);
        }
        if (value.structuralEvidence.reason !== undefined) {
          lines.push(
            `structuralEvidence.reason: ${value.structuralEvidence.reason}`,
          );
        }
        if (value.tests !== undefined) {
          lines.push(`tests.status: ${value.tests.status}`);
        }
        if (value.validate.pre !== undefined) {
          lines.push(`validate.pre: ${value.validate.pre}`);
        }
        if (value.validate.post !== undefined) {
          lines.push(`validate.post: ${value.validate.post}`);
        }
        lines.push(
          "",
          "--- structuralEvidence ---",
          value.structuralEvidence.summary,
        );
        if (value.tests !== undefined) {
          lines.push("", "--- tests ---", value.tests.summary);
        }
        return [{ type: "text", text: lines.join("\n") }];
      },
    },
    isConcurrencySafe() {
      return false;
    },
    async execute(args, exec) {
      const modelArgs = pickValidateInput(args);
      const signal = exec.signal ?? host.signal;
      return sbtdValidate(sessionIdFromExec(exec), modelArgs, {
        ...host,
        ...(signal != null ? { signal } : {}),
      });
    },
  };
}

/** Schema helper for tests — model must not see trust-handle keys (Q1A). */
export function modelSchemaForbidsTrustHandles(
  parameters: Record<string, unknown>,
): boolean {
  const props = parameters.properties as Record<string, unknown> | undefined;
  if (props == null) return false;
  for (const key of FORBIDDEN_MODEL_KEYS) {
    if (Object.hasOwn(props, key)) return false;
  }
  return true;
}

export function registerValidateTool(
  ctx: ToolsHost,
  host: ValidateHostOptions = {},
): void {
  ctx.tools.register(createValidateTool(host));
}
