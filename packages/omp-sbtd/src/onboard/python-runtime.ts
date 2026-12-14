import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { relative, resolve, sep } from "node:path";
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

function safeRealpath(targetPath: string): string | undefined {
  try {
    return realpathSync(targetPath);
  } catch {
    return undefined;
  }
}

function systemTempRoots(): readonly string[] {
  const roots = new Set<string>();
  const osTmp = resolve(tmpdir());
  roots.add(osTmp);
  const osTmpReal = safeRealpath(osTmp);
  if (osTmpReal !== undefined) roots.add(osTmpReal);
  if (process.platform !== "win32") {
    roots.add("/tmp");
    const posixTmpReal = safeRealpath("/tmp");
    if (posixTmpReal !== undefined) roots.add(posixTmpReal);
  }
  return [...roots];
}

/**
 * Returns true only for a direct child of the host system temp directory
 * created by upstream `onboard.py`'s external-source workspace
 * (`tempfile.TemporaryDirectory(prefix="sbtd-onboard-external-sources-")`).
 * Private recovery vault paths and arbitrary out-of-scope paths never match.
 */
export function isProtocolTempSourceWorkspace(candidate: string): boolean {
  const normalized = resolve(candidate);
  if (PRIVATE_VAULT_SEGMENT.test(normalized)) return false;
  for (const root of systemTempRoots()) {
    const rel = relative(root, normalized);
    if (
      rel.length > 0 &&
      rel !== ".." &&
      !rel.startsWith(`..${sep}`) &&
      !rel.includes(sep) &&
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
 * Sanitizes transaction retained/rollback paths by source:
 * - Private recovery vault paths are always redacted to `<redacted-retained-path>`.
 * - Paths inside `allowedRoot` (global Skills directory) and protocol-defined
 *   ordinary temp source workspaces (`sbtd-onboard-external-sources-*` under
 *   the system temp dir) are disclosed so users can clean them up manually.
 * - Any other out-of-scope path fails closed to `<redacted-retained-path>`.
 */
export function sanitizeExternalRetainedPath(
  candidate: string,
  allowedRoot: string,
): string {
  const normalizedRoot = resolve(allowedRoot);
  const normalizedCandidate = resolve(candidate);
  if (PRIVATE_VAULT_SEGMENT.test(normalizedCandidate))
    return REDACTED_RETAINED_PATH;
  const rel = relative(normalizedRoot, normalizedCandidate);
  const insideAllowedRoot =
    rel.length > 0 && rel !== ".." && !rel.startsWith(`..${sep}`);
  if (insideAllowedRoot || isProtocolTempSourceWorkspace(normalizedCandidate))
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

export interface CanonicalOnboardRuntime {
  preflightDependencies?(cwd: string): Promise<IsolatedDependencyProbeResult>;
  run(operation: CanonicalOnboardOperation): Promise<CanonicalOnboardResult>;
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
  const pathFromRoot = relative(root, script);
  if (
    pathFromRoot.length === 0 ||
    pathFromRoot === ".." ||
    pathFromRoot.startsWith(`..${sep}`)
  )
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
        const path = relative(targetDirectory, resolve(entry.target));
        return path === "" || path === ".." || path.startsWith(`..${sep}`);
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
  return {
    preflightDependencies(cwd: string) {
      return probeIsolatedPythonDependencies(
        pythonExecutable,
        inputs.process,
        resolve(cwd),
        Math.min(timeout, 30_000),
      );
    },
    async run(operation) {
      const request = canonicalOperationSchema.parse(operation);
      const cwd = resolve(request.cwd);
      if (request.kind === "install-stable-external-skills") {
        // Run isolated dependency preflight (including PyYAML for post-check)
        // with the exact same Python interpreter BEFORE any write occurs.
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
      const result = await inputs.process.exec(
        pythonExecutable,
        [...ISOLATED_PYTHON_FLAGS, script, ...args],
        {
          cwd,
          timeout,
        },
      );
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
            return parsed;
        }
      }
      if (result.code !== 0)
        throw new CanonicalOnboardRuntimeError(
          "PROCESS_FAILED",
          "Canonical Onboard process failed; inspect the sanitized Onboard report.",
        );
      return parseResult(
        request,
        result.stdout,
        request.kind === "install-stable-external-skills"
          ? request.globalSkillsDirectory
          : undefined,
      );
    },
  };
}
