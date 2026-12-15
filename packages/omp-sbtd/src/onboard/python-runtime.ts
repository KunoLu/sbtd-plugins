import { createHash, randomBytes } from "node:crypto";
import { lstatSync, realpathSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { posix as posixPath, resolve, win32 as win32Path } from "node:path";
import { z } from "zod";
import {
  ISOLATED_PYTHON_FLAGS,
  type IsolatedDependencyProbeResult,
  probeIsolatedPythonDependencies,
} from "./dependency-preflight.js";

export const REDACTED_RETAINED_PATH = "<redacted-retained-path>";

const PROTOCOL_TEMP_SOURCE_WORKSPACE_NAME =
  /^sbtd-onboard-external-sources-[A-Za-z0-9._-]+$/;
const PRIVATE_VAULT_SEGMENT =
  /(?:^|[/\\])(?:\.sbtd[/\\])?(?:private[-_])?vault(?:[/\\]|$)/i;
const WINDOWS_DRIVE_PREFIX = /^[A-Za-z]:/;

export interface TempWorkspacePathOptions {
  readonly env?: Readonly<Record<string, string | undefined>> | undefined;
  readonly platform?: NodeJS.Platform | undefined;
  readonly osTmpdir?: string | undefined;
  readonly cwd?: string | undefined;
  readonly pythonTempDir?: string | undefined;
}

function pathApiFor(platform: NodeJS.Platform) {
  return platform === "win32" ? win32Path : posixPath;
}

function safeRealpath(targetPath: string): string | undefined {
  try {
    return realpathSync(targetPath);
  } catch {
    return undefined;
  }
}

function isSymlinkPath(targetPath: string): boolean {
  try {
    return lstatSync(targetPath).isSymbolicLink();
  } catch {
    return false;
  }
}

/**
 * Returns true only when `candidate` is strictly inside `root` without
 * traversal or cross-drive/UNC escape. On both POSIX and win32, an absolute
 * `relative()` result (including Windows cross-drive `D:\...`, drive-relative
 * `D:...`, or UNC `\\server\share\...`) is always rejected.
 */
export function isPathWithin(
  root: string,
  candidate: string,
  platform: NodeJS.Platform = process.platform,
): boolean {
  if (root.includes("\0") || candidate.includes("\0")) return false;
  const pathApi = pathApiFor(platform);
  const normalizedRoot = pathApi.resolve(root);
  const normalizedCandidate = pathApi.resolve(candidate);
  const rel = pathApi.relative(normalizedRoot, normalizedCandidate);
  if (rel.length === 0) return false;
  if (
    rel === ".." ||
    rel.startsWith(`..${pathApi.sep}`) ||
    rel.startsWith("../") ||
    rel.startsWith("..\\")
  )
    return false;
  if (pathApi.isAbsolute(rel)) return false;
  if (platform === "win32" && WINDOWS_DRIVE_PREFIX.test(rel)) return false;
  return true;
}

/**
 * Resolves the temp root(s) used by the canonical Python subprocess:
 * - When `pythonTempDir` was observed directly from the same Python
 *   interpreter, environment, and `cwd` (`tempfile.gettempdir()`), only that
 *   resolved root (and its `realpath`) is admitted.
 * - Otherwise aligns with Python `tempfile._candidate_tempdir_list()` resolved
 *   against `options.cwd` (defaulting to host `cwd`): `TMPDIR`, `TEMP`, `TMP`,
 *   `os.tmpdir()`, OS fixed fallbacks (Windows `~\AppData\Local\Temp`,
 *   `%SYSTEMROOT%\Temp`, `C:\temp`, `C:\tmp`, `\temp`, `\tmp`; POSIX `/tmp`,
 *   `/var/tmp`, `/usr/tmp`), and final `cwd` fallback.
 * Private recovery vault paths (including symlinks targeting a vault) are
 * never admitted as temp roots.
 */
function systemTempRoots(
  options?: TempWorkspacePathOptions,
): readonly string[] {
  const platform = options?.platform ?? process.platform;
  const pathApi = pathApiFor(platform);
  const env = options?.env ?? process.env;
  const checkHostFs =
    options?.platform === undefined || options.platform === process.platform;
  const baseCwd =
    typeof options?.cwd === "string" &&
    options.cwd.trim().length > 0 &&
    !options.cwd.includes("\0")
      ? pathApi.resolve(options.cwd)
      : undefined;
  const resolveWithCwd = (entry: string): string =>
    baseCwd !== undefined
      ? pathApi.resolve(baseCwd, entry)
      : pathApi.resolve(entry);
  const roots = new Set<string>();
  const addRoot = (entry: string | undefined): void => {
    if (
      typeof entry !== "string" ||
      entry.trim().length === 0 ||
      entry.includes("\0")
    )
      return;
    const resolved = resolveWithCwd(entry);
    if (PRIVATE_VAULT_SEGMENT.test(resolved)) return;
    if (checkHostFs) {
      const real = safeRealpath(resolved);
      if (real === undefined && isSymlinkPath(resolved)) return;
      if (real !== undefined && PRIVATE_VAULT_SEGMENT.test(real)) return;
      roots.add(resolved);
      if (real !== undefined) roots.add(real);
      return;
    }
    roots.add(resolved);
  };
  if (
    typeof options?.pythonTempDir === "string" &&
    options.pythonTempDir.trim().length > 0 &&
    !options.pythonTempDir.includes("\0")
  ) {
    addRoot(options.pythonTempDir);
    return [...roots];
  }
  const candidates: Array<string | undefined> = [
    env.TMPDIR,
    env.TEMP,
    env.TMP,
    options?.osTmpdir ?? tmpdir(),
  ];
  if (platform === "win32") {
    const userHome = env.USERPROFILE ?? (checkHostFs ? homedir() : undefined);
    if (typeof userHome === "string" && userHome.trim().length > 0) {
      candidates.push(pathApi.join(userHome, "AppData", "Local", "Temp"));
    }
    const systemRoot = env.SYSTEMROOT ?? env.SystemRoot ?? env.WINDIR;
    if (typeof systemRoot === "string" && systemRoot.trim().length > 0) {
      candidates.push(pathApi.join(systemRoot, "Temp"));
    }
    candidates.push("C:\\temp", "C:\\tmp", "\\temp", "\\tmp");
  } else {
    candidates.push("/tmp", "/var/tmp", "/usr/tmp");
  }
  candidates.push(baseCwd ?? (checkHostFs ? process.cwd() : undefined));
  for (const entry of candidates) {
    addRoot(entry);
  }
  return [...roots];
}

function isDirectProtocolTempChild(
  normalized: string,
  roots: readonly string[],
  platform: NodeJS.Platform,
): boolean {
  const pathApi = pathApiFor(platform);
  for (const root of roots) {
    if (!isPathWithin(root, normalized, platform)) continue;
    const rel = pathApi.relative(root, normalized);
    if (
      !rel.includes(pathApi.sep) &&
      !rel.includes("/") &&
      !rel.includes("\\") &&
      PROTOCOL_TEMP_SOURCE_WORKSPACE_NAME.test(rel)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Returns true only for a direct non-symlink child of the host system temp
 * directory created by upstream `onboard.py`'s external-source workspace
 * (`tempfile.TemporaryDirectory(prefix="sbtd-onboard-external-sources-")`).
 * Private recovery vault paths, symlinks, and arbitrary out-of-scope paths
 * never match.
 */
export function isProtocolTempSourceWorkspace(
  candidate: string,
  options?: TempWorkspacePathOptions,
): boolean {
  if (candidate.includes("\0")) return false;
  const platform = options?.platform ?? process.platform;
  const pathApi = pathApiFor(platform);
  const checkHostFs =
    options?.platform === undefined || options.platform === process.platform;
  const baseCwd =
    typeof options?.cwd === "string" &&
    options.cwd.trim().length > 0 &&
    !options.cwd.includes("\0")
      ? pathApi.resolve(options.cwd)
      : undefined;
  const normalized =
    baseCwd !== undefined
      ? pathApi.resolve(baseCwd, candidate)
      : pathApi.resolve(candidate);
  if (PRIVATE_VAULT_SEGMENT.test(normalized)) return false;
  const roots = systemTempRoots(options);
  if (checkHostFs) {
    if (isSymlinkPath(normalized)) return false;
    const real = safeRealpath(normalized);
    if (real !== undefined) {
      if (PRIVATE_VAULT_SEGMENT.test(real)) return false;
      return isDirectProtocolTempChild(real, roots, platform);
    }
    const parentPath = pathApi.dirname(normalized);
    const parentReal = safeRealpath(parentPath);
    if (parentReal !== undefined) {
      if (PRIVATE_VAULT_SEGMENT.test(parentReal)) return false;
      return isDirectProtocolTempChild(
        pathApi.join(parentReal, pathApi.basename(normalized)),
        roots,
        platform,
      );
    }
    if (isSymlinkPath(parentPath)) return false;
  }
  return isDirectProtocolTempChild(normalized, roots, platform);
}

/**
 * Sanitizes transaction retained/rollback paths by source:
 * - Private recovery vault paths and symlinks are always redacted to `<redacted-retained-path>`.
 * - Paths strictly inside `allowedRoot` (global Skills directory) and
 *   protocol-defined ordinary temp source workspaces
 *   (`sbtd-onboard-external-sources-*` under Python `tempfile.gettempdir()`
 *   candidate roots) are disclosed so users can clean them up manually.
 * - Any other out-of-scope or cross-drive path fails closed to `<redacted-retained-path>`.
 */
export function sanitizeExternalRetainedPath(
  candidate: string,
  allowedRoot: string,
  options?: TempWorkspacePathOptions,
): string {
  if (candidate.includes("\0") || allowedRoot.includes("\0"))
    return REDACTED_RETAINED_PATH;
  const platform = options?.platform ?? process.platform;
  const pathApi = pathApiFor(platform);
  const checkHostFs =
    options?.platform === undefined || options.platform === process.platform;
  const baseCwd =
    typeof options?.cwd === "string" &&
    options.cwd.trim().length > 0 &&
    !options.cwd.includes("\0")
      ? pathApi.resolve(options.cwd)
      : undefined;
  const normalizedRoot = pathApi.resolve(allowedRoot);
  const normalizedCandidate =
    baseCwd !== undefined
      ? pathApi.resolve(baseCwd, candidate)
      : pathApi.resolve(candidate);
  if (PRIVATE_VAULT_SEGMENT.test(normalizedCandidate))
    return REDACTED_RETAINED_PATH;
  if (checkHostFs && isSymlinkPath(normalizedCandidate))
    return REDACTED_RETAINED_PATH;
  let insideAllowedRoot = isPathWithin(
    normalizedRoot,
    normalizedCandidate,
    platform,
  );
  if (insideAllowedRoot && checkHostFs) {
    const realCandidate = safeRealpath(normalizedCandidate);
    if (realCandidate !== undefined) {
      if (PRIVATE_VAULT_SEGMENT.test(realCandidate))
        return REDACTED_RETAINED_PATH;
      const realRoot = safeRealpath(normalizedRoot) ?? normalizedRoot;
      insideAllowedRoot = isPathWithin(realRoot, realCandidate, platform);
    }
  }
  if (
    insideAllowedRoot ||
    isProtocolTempSourceWorkspace(normalizedCandidate, options)
  )
    return normalizedCandidate;
  return REDACTED_RETAINED_PATH;
}

const canonicalOperationSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("check-omp-cli"),
      cwd: z
        .string()
        .min(1)
        .refine((value) => !value.includes("\0")),
    })
    .strict(),
  z
    .object({
      kind: z.literal("install-stable-external-skills"),
      cwd: z
        .string()
        .min(1)
        .refine((value) => !value.includes("\0")),
      globalSkillsDirectory: z
        .string()
        .min(1)
        .refine((value) => !value.includes("\0")),
    })
    .strict(),
]);
export type CanonicalOnboardOperation = z.infer<
  typeof canonicalOperationSchema
>;

export interface CanonicalOnboardProcessResult {
  readonly stdout: string;
  readonly stderr: string;
  readonly code: number | null;
  readonly killed: boolean;
}

export interface CanonicalOnboardProcess {
  exec(
    command: string,
    args: readonly string[],
    options: { readonly cwd: string; readonly timeout: number },
  ): Promise<CanonicalOnboardProcessResult>;
}

export const agentCliResultSchema = z
  .object({
    mode: z.literal("check-agent-cli"),
    platform: z.literal("oh-my-pi"),
    label: z.literal("Oh My Pi"),
    command: z.literal("omp"),
    path: z.string().min(1).nullable(),
    version: z.string().min(1).nullable(),
    installed: z.boolean(),
    npmPackage: z.literal("@oh-my-pi/pi-coding-agent"),
    installCommand: z.string().min(1),
    verifyCommand: z.literal("omp --version"),
    advice: z.string().min(1),
    verificationFailed: z.boolean().optional(),
    verifyOutput: z.string().nullable().optional(),
  })
  .strict();

const canonicalSkillNameSchema = z.string().regex(/^[a-z0-9-]+$/);
const committedExternalSkillResultSchema = z
  .object({
    name: canonicalSkillNameSchema,
    repo: z.string().url(),
    target: z.string().min(1),
    status: z.enum(["installed", "replaced", "failed"]),
    phase: z.literal("commit"),
    replacedExisting: z.boolean().optional(),
    sourceUsed: z.literal("stable"),
    sourceRevision: z.string().regex(/^[0-9a-f]{40}$/),
    stableSet: z.string().min(1).nullable(),
    fallbackReason: z.string().min(1).nullable(),
    error: z.string().min(1).optional(),
  })
  .strict();
const removedLegacyExternalSkillResultSchema = z
  .object({
    name: canonicalSkillNameSchema,
    replacement: canonicalSkillNameSchema,
    target: z.string().min(1),
    status: z.literal("removed"),
    phase: z.literal("remove-legacy-after-commit"),
  })
  .strict();
const preparedExternalSkillFailureSchema = z
  .object({
    name: canonicalSkillNameSchema,
    repo: z.string().url(),
    target: z.string().min(1),
    status: z.literal("failed"),
    phase: z.literal("prepare"),
    error: z.string().min(1),
  })
  .strict();
const preflightLegacyIdentityFailureSchema = z
  .object({
    name: canonicalSkillNameSchema,
    replacement: canonicalSkillNameSchema,
    target: z.string().min(1),
    status: z.literal("failed"),
    phase: z.literal("preflight-legacy-identity"),
    error: z.string().min(1),
  })
  .strict();
const cleanupExternalSkillFailureSchema = z
  .object({
    name: z.string().min(1),
    target: z.string().min(1),
    status: z.literal("failed"),
    phase: z.literal("cleanup"),
    error: z.string().min(1),
  })
  .strict();
const transactionExternalSkillFailureSchema = z
  .object({
    name: canonicalSkillNameSchema,
    status: z.literal("failed"),
    phase: z.literal("transaction"),
    error: z.string().min(1),
  })
  .strict();
const externalSkillResultSchema = z.union([
  committedExternalSkillResultSchema,
  removedLegacyExternalSkillResultSchema,
  preparedExternalSkillFailureSchema,
  preflightLegacyIdentityFailureSchema,
  cleanupExternalSkillFailureSchema,
  transactionExternalSkillFailureSchema,
]);
export const externalInstallResultSchema = z
  .object({
    mode: z.literal("install-external-skills"),
    scope: z.literal("global"),
    requestedSource: z.literal("auto"),
    targetDir: z.string().min(1),
    forceOverwriteExisting: z.literal(true),
    backupExistingTargets: z.literal("temporary-rollback"),
    replaceFlagProvided: z.boolean(),
    results: z.array(externalSkillResultSchema),
    transaction: z
      .object({
        status: z.enum([
          "committed",
          "committed-cleanup-incomplete",
          "not-started",
          "aborted-before-commit",
          "aborted-before-commit-cleanup-incomplete",
          "rolled-back",
          "rolled-back-cleanup-incomplete",
          "rollback-failed",
          "repair-required",
          "outcome-unknown",
        ]),
        rolledBack: z.boolean(),
        rollbackErrors: z.array(z.string()),
        rollbackPath: z.string().nullable(),
        retainedPaths: z.array(z.string().min(1)).optional(),
        retained_evidence_id: z
          .string()
          .regex(/^[0-9a-f]{16,64}$/i)
          .optional(),
      })
      .strict(),
    languageTooling: z.unknown().optional(),
    graftRetirement: z.unknown().optional(),
  })
  .strict();
export type CanonicalOnboardResult =
  | z.output<typeof agentCliResultSchema>
  | z.output<typeof externalInstallResultSchema>;

export class CanonicalOnboardRuntimeError extends Error {
  constructor(
    readonly code:
      | "INVALID_RUNTIME_PATH"
      | "INVALID_REQUEST"
      | "MISSING_DEPENDENCIES"
      | "PROCESS_FAILED"
      | "OUTPUT_TOO_LARGE"
      | "MALFORMED_OUTPUT",
    message: string,
    readonly missingPackages: readonly string[] = [],
  ) {
    super(message);
    this.name = "CanonicalOnboardRuntimeError";
  }
}

export interface VerifiedPreflightToken {
  readonly kind: "verified-python-preflight";
  readonly cwd: string;
}

export interface CanonicalOnboardPreflightResult
  extends IsolatedDependencyProbeResult {
  readonly preflightToken?: VerifiedPreflightToken | undefined;
}

export interface CanonicalOnboardRunOptions {
  readonly preflightToken?: VerifiedPreflightToken | undefined;
}

export interface CanonicalOnboardRuntime {
  preflightDependencies(cwd: string): Promise<CanonicalOnboardPreflightResult>;
  run(
    operation: CanonicalOnboardOperation,
    options?: CanonicalOnboardRunOptions,
  ): Promise<CanonicalOnboardResult>;
}

const runtimePreflightTokens = new WeakMap<
  CanonicalOnboardRuntime,
  Map<VerifiedPreflightToken, string>
>();

const observedInstallTempDirs = new WeakMap<object, string>();

/**
 * Returns the cached `tempfile.tempdir` reported by the actual Python install
 * subprocess (via its private stderr channel) when that process created a
 * temporary workspace, or `undefined` when no temp directory was resolved.
 */
export function getObservedInstallTempDir(
  result: CanonicalOnboardResult,
): string | undefined {
  return observedInstallTempDirs.get(result);
}

/**
 * Lightweight `-I -B -c` wrapper that executes the verified `onboard.py` script
 * in-process via `runpy.run_path(..., run_name="__main__")` without altering
 * `onboard.py` bytes or stdout JSON. In `finally`, it inspects ONLY the already
 * cached `tempfile.tempdir` attribute (never calling `tempfile.gettempdir()`,
 * so zero extra probe files are created) and writes a single nonce-authenticated
 * marker line to stderr.
 */
function buildInstallTempDirWrapper(markerPrefix: string): string {
  return [
    "import json, runpy, sys, tempfile",
    "_script = sys.argv[1]",
    "sys.argv = sys.argv[1:]",
    "try:",
    "    runpy.run_path(_script, run_name='__main__')",
    "finally:",
    "    _td = tempfile.tempdir",
    "    if isinstance(_td, str) and _td:",
    `        sys.stderr.write("\\n" + ${JSON.stringify(markerPrefix)} + json.dumps(_td) + "\\n")`,
    "        sys.stderr.flush()",
  ].join("\n");
}

function extractObservedInstallTempDir(
  stderr: string,
  markerPrefix: string,
): string | undefined {
  const lines = stderr.split(/\r?\n/);
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index];
    if (line === undefined || !line.startsWith(markerPrefix)) continue;
    try {
      const parsed: unknown = JSON.parse(line.slice(markerPrefix.length));
      if (
        typeof parsed === "string" &&
        parsed.trim().length > 0 &&
        !parsed.includes("\0")
      ) {
        return parsed;
      }
    } catch {
      return undefined;
    }
    return undefined;
  }
  return undefined;
}

/**
 * Verifies that `token` is an active, unconsumed single-use preflight token
 * minted by the exact `runtime` instance for the resolved `cwd`.
 */
export function isVerifiedPreflightTokenForRuntime(
  runtime: CanonicalOnboardRuntime | undefined,
  token: VerifiedPreflightToken | undefined,
  cwd: string,
): boolean {
  if (
    runtime === undefined ||
    token === undefined ||
    token.kind !== "verified-python-preflight"
  )
    return false;
  const resolvedCwd = resolve(cwd);
  if (token.cwd !== resolvedCwd) return false;
  return runtimePreflightTokens.get(runtime)?.get(token) === resolvedCwd;
}

export interface CanonicalOnboardRuntimeInputs {
  readonly runtimeRoot: string;
  readonly runtimeScriptSha256: string;
  readonly process: CanonicalOnboardProcess;
  readonly pythonExecutable?: string;
  readonly timeoutMs?: number;
  readonly maxOutputBytes?: number;
}

const defaultTimeoutMs = 120_000;
const defaultMaxOutputBytes = 1_000_000;

async function verifyRuntimeScript(
  inputs: CanonicalOnboardRuntimeInputs,
): Promise<string> {
  const root = resolve(inputs.runtimeRoot);
  const script = resolve(root, "scripts/onboard.py");
  if (!isPathWithin(root, script))
    throw new CanonicalOnboardRuntimeError(
      "INVALID_RUNTIME_PATH",
      "Canonical Onboard script escapes the verified runtime root.",
    );
  if (!/^[0-9a-f]{64}$/.test(inputs.runtimeScriptSha256))
    throw new CanonicalOnboardRuntimeError(
      "INVALID_RUNTIME_PATH",
      "Canonical Onboard script digest is invalid.",
    );
  let actualDigest: string;
  try {
    actualDigest = createHash("sha256")
      .update(await readFile(script))
      .digest("hex");
  } catch {
    throw new CanonicalOnboardRuntimeError(
      "INVALID_RUNTIME_PATH",
      "Canonical Onboard script is unavailable under the verified runtime root.",
    );
  }
  if (actualDigest !== inputs.runtimeScriptSha256)
    throw new CanonicalOnboardRuntimeError(
      "INVALID_RUNTIME_PATH",
      "Canonical Onboard script digest differs from the verified embedded Kit.",
    );
  return script;
}

function parseResult(
  operation: CanonicalOnboardOperation,
  stdout: string,
  globalSkillsDirectory?: string,
): CanonicalOnboardResult {
  try {
    const parsed: unknown = JSON.parse(stdout);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed))
      throw new Error("Canonical Onboard did not return an object.");
    if (operation.kind === "check-omp-cli") {
      const { runtime: _runtime, ...result } = parsed as Record<
        string,
        unknown
      >;
      return agentCliResultSchema.parse(result);
    }
    const {
      plan: _plan,
      postCheck: _postCheck,
      installationReport: _installationReport,
      ...candidate
    } = parsed as Record<string, unknown>;
    const result = externalInstallResultSchema.parse(candidate);
    const targetDirectory = resolve(globalSkillsDirectory as string);
    if (
      resolve(result.targetDir) !== targetDirectory ||
      result.results.some((entry) => {
        if (entry.phase === "cleanup" || !("target" in entry)) return false;
        return !isPathWithin(targetDirectory, resolve(entry.target));
      })
    )
      throw new Error(
        "External Skill result escaped the requested target root.",
      );
    return result;
  } catch {
    throw new CanonicalOnboardRuntimeError(
      "MALFORMED_OUTPUT",
      "Canonical Onboard returned an unrecognized or unsafe JSON protocol result.",
    );
  }
}

export async function createCanonicalOnboardRuntime(
  inputs: CanonicalOnboardRuntimeInputs,
): Promise<CanonicalOnboardRuntime> {
  const script = await verifyRuntimeScript(inputs);
  const pythonExecutable = inputs.pythonExecutable ?? "python3";
  if (
    pythonExecutable.length === 0 ||
    pythonExecutable.includes("\0") ||
    !/(?:^|\/)python(?:3(?:\.\d+)?)?$/.test(pythonExecutable)
  )
    throw new CanonicalOnboardRuntimeError(
      "INVALID_REQUEST",
      "Canonical Onboard pythonExecutable must be a direct Python interpreter path.",
    );
  const timeout = inputs.timeoutMs ?? defaultTimeoutMs;
  const maxOutputBytes = inputs.maxOutputBytes ?? defaultMaxOutputBytes;
  if (!Number.isSafeInteger(timeout) || timeout <= 0)
    throw new CanonicalOnboardRuntimeError(
      "INVALID_REQUEST",
      "Canonical Onboard timeout must be a positive integer.",
    );
  if (!Number.isSafeInteger(maxOutputBytes) || maxOutputBytes <= 0)
    throw new CanonicalOnboardRuntimeError(
      "INVALID_REQUEST",
      "Canonical Onboard output limit must be a positive integer.",
    );
  const verifiedPreflightTokens = new Map<VerifiedPreflightToken, string>();
  const issuePreflightToken = (resolvedCwd: string): VerifiedPreflightToken => {
    if (verifiedPreflightTokens.size >= 64) {
      const oldest = verifiedPreflightTokens.keys().next().value;
      if (oldest !== undefined) verifiedPreflightTokens.delete(oldest);
    }
    const token: VerifiedPreflightToken = Object.freeze({
      kind: "verified-python-preflight",
      cwd: resolvedCwd,
    });
    verifiedPreflightTokens.set(token, resolvedCwd);
    return token;
  };
  const consumePreflightToken = (
    token: VerifiedPreflightToken | undefined,
    resolvedCwd: string,
  ): boolean => {
    if (token === undefined) return false;
    const expectedCwd = verifiedPreflightTokens.get(token);
    if (expectedCwd !== resolvedCwd) return false;
    verifiedPreflightTokens.delete(token);
    return true;
  };
  const runtime: CanonicalOnboardRuntime = {
    async preflightDependencies(cwd: string) {
      const resolvedCwd = resolve(cwd);
      const probed = await probeIsolatedPythonDependencies(
        pythonExecutable,
        inputs.process,
        resolvedCwd,
        Math.min(timeout, 30_000),
      );
      if (!probed.ok) return probed;
      return {
        ...probed,
        preflightToken: issuePreflightToken(resolvedCwd),
      };
    },
    async run(operation, options) {
      const request = canonicalOperationSchema.parse(operation);
      const cwd = resolve(request.cwd);
      if (
        request.kind === "install-stable-external-skills" &&
        !consumePreflightToken(options?.preflightToken, cwd)
      ) {
        // Run isolated dependency preflight (including PyYAML for post-check)
        // with the exact same Python interpreter BEFORE any write occurs when
        // no verified single-use preflight token from this runtime was passed.
        const preflight = await probeIsolatedPythonDependencies(
          pythonExecutable,
          inputs.process,
          cwd,
          Math.min(timeout, 30_000),
        );
        if (!preflight.ok) {
          const detail =
            preflight.missingPackages.length > 0
              ? `Missing required Python dependencies before Skill write (${preflight.missingPackages.join(", ")}); install them manually before rerunning Onboard.`
              : "Python dependency preflight did not complete before Skill write; no target was modified.";
          throw new CanonicalOnboardRuntimeError(
            "MISSING_DEPENDENCIES",
            detail,
            preflight.missingPackages,
          );
        }
      }
      const args =
        request.kind === "check-omp-cli"
          ? ["check-agent-cli", "--platform", "omp", "--json"]
          : [
              "install-external-skills",
              "--all",
              "--scope",
              "global",
              "--source",
              "auto",
              "--global-skills-dir",
              resolve(request.globalSkillsDirectory),
              "--yes",
              "--json",
            ];
      const tempDirMarkerPrefix =
        request.kind === "install-stable-external-skills"
          ? `__SBTD_INSTALL_TEMPDIR_${randomBytes(16).toString("hex")}__=`
          : undefined;
      const execArgs =
        tempDirMarkerPrefix !== undefined
          ? [
              ...ISOLATED_PYTHON_FLAGS,
              "-c",
              buildInstallTempDirWrapper(tempDirMarkerPrefix),
              script,
              ...args,
            ]
          : [...ISOLATED_PYTHON_FLAGS, script, ...args];
      const result = await inputs.process.exec(pythonExecutable, execArgs, {
        cwd,
        timeout,
      });
      if (
        Buffer.byteLength(result.stdout) + Buffer.byteLength(result.stderr) >
        maxOutputBytes
      )
        throw new CanonicalOnboardRuntimeError(
          "OUTPUT_TOO_LARGE",
          "Canonical Onboard output exceeded the bounded protocol limit.",
        );
      if (result.killed)
        throw new CanonicalOnboardRuntimeError(
          "PROCESS_FAILED",
          "Canonical Onboard process failed; inspect the sanitized Onboard report.",
        );
      const observedTempDir =
        tempDirMarkerPrefix === undefined
          ? undefined
          : extractObservedInstallTempDir(result.stderr, tempDirMarkerPrefix);
      const attachObservedTempDir = (
        parsed: CanonicalOnboardResult,
      ): CanonicalOnboardResult => {
        if (observedTempDir !== undefined) {
          observedInstallTempDirs.set(parsed, observedTempDir);
        }
        return parsed;
      };
      // Upstream onboard.py prints a complete transaction JSON payload and
      // exits 1 whenever transaction.status != "committed" (for example
      // committed-cleanup-incomplete, rollback-failed, or outcome-unknown).
      // Parse and validate that protocol JSON before treating exit 1 as an
      // opaque crash so committed state and retained recovery paths are never
      // discarded.
      if (
        request.kind === "install-stable-external-skills" &&
        result.code === 1
      ) {
        let parsedJson: unknown;
        let isProtocolCandidate = false;
        try {
          parsedJson = JSON.parse(result.stdout);
          isProtocolCandidate =
            typeof parsedJson === "object" &&
            parsedJson !== null &&
            !Array.isArray(parsedJson) &&
            (parsedJson as Record<string, unknown>).mode ===
              "install-external-skills";
        } catch {
          isProtocolCandidate = false;
        }
        if (isProtocolCandidate) {
          const parsed = parseResult(
            request,
            result.stdout,
            request.globalSkillsDirectory,
          );
          if (
            "mode" in parsed &&
            parsed.mode === "install-external-skills" &&
            parsed.transaction.status !== "committed"
          )
            return attachObservedTempDir(parsed);
        }
      }
      if (result.code !== 0)
        throw new CanonicalOnboardRuntimeError(
          "PROCESS_FAILED",
          "Canonical Onboard process failed; inspect the sanitized Onboard report.",
        );
      return attachObservedTempDir(
        parseResult(
          request,
          result.stdout,
          request.kind === "install-stable-external-skills"
            ? request.globalSkillsDirectory
            : undefined,
        ),
      );
    },
  };
  runtimePreflightTokens.set(runtime, verifiedPreflightTokens);
  return runtime;
}
