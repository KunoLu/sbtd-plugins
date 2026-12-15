import { resolve } from "node:path";
import { z } from "zod";
import type { CanonicalOnboardProcess } from "./python-runtime.js";

const packages = [
  "jsonschema",
  "PyYAML",
  "markdown-it-py",
  "tomlkit",
  "cryptography",
] as const;
const resultSchema = z
  .object({
    missingPackages: z.array(z.enum(packages)),
    tempDir: z.string().min(1).nullable().optional(),
  })
  .strict();
const probe = `import importlib, json, tempfile
missing = []
for package, module in [("jsonschema", "jsonschema"), ("PyYAML", "yaml"), ("markdown-it-py", "markdown_it"), ("tomlkit", "tomlkit"), ("cryptography", "cryptography")]:
    try:
        importlib.import_module(module)
    except Exception:
        missing.append(package)
try:
    temp_dir = tempfile.gettempdir()
except Exception:
    temp_dir = None
print(json.dumps({"missingPackages": missing, "tempDir": temp_dir}))`;

// This is an entry guard, not a shell sandbox. Recognized SBTD dependency
// commands with ambiguous interpreter selection fail closed, never get a probe
// against an unrelated Python. Arbitrary user programs remain host-owned.
export function needsIsolatedDependencies(command: string): boolean {
  const invokesPython =
    /(?:^|[\s"';&|])(?:[^\s"';&|]+\/)?python(?:3(?:\.\d+)?)?(?:[\s"']|$)/.test(
      command,
    );
  const invokesScript =
    /^\s*["']?(?:[^\s"']*\/)?(?:onboard|sbtd_[a-z_]+)\.py\b/.test(command);
  if (!invokesPython && !invokesScript) return false;
  return (
    /\bsbtd_(?:upgrade|migration|recovery|cleanup|deployment|retirement|launcher_retirement|onboard_retirement|language_tooling|external_notices|installer_omp|task_sync|windows_cleanup_tree|reconciliation)\w*\b/.test(
      command,
    ) ||
    /\bonboard\.py["']?\s+(?:upgrade|migration|recovery|cleanup-legacy)(?:\s|$)/.test(
      command,
    ) ||
    (/\bonboard\.py\b/.test(command) &&
      /--migration-manifest(?:[=\s]|$)/.test(command))
  );
}

export interface IsolatedDependencyProbeResult {
  readonly ok: boolean;
  readonly missingPackages: readonly string[];
  readonly detail: string;
  readonly pythonTempDir?: string | undefined;
}

export const ISOLATED_PYTHON_FLAGS = ["-I", "-B"] as const;

export async function probeIsolatedPythonDependencies(
  pythonExecutable: string,
  process: CanonicalOnboardProcess,
  cwd: string,
  timeout = 30_000,
): Promise<IsolatedDependencyProbeResult> {
  try {
    const result = await process.exec(
      pythonExecutable,
      [...ISOLATED_PYTHON_FLAGS, "-c", probe],
      {
        cwd,
        timeout,
      },
    );
    if (
      result.killed ||
      result.code !== 0 ||
      Buffer.byteLength(result.stdout) > 8192
    ) {
      return {
        ok: false,
        missingPackages: [],
        detail:
          "The isolated dependency probe did not complete; the entry was not run.",
      };
    }
    const parsed = resultSchema.parse(JSON.parse(result.stdout));
    const pythonTempDir =
      typeof parsed.tempDir === "string" &&
      parsed.tempDir.trim().length > 0 &&
      !parsed.tempDir.includes("\0")
        ? parsed.tempDir
        : undefined;
    if (parsed.missingPackages.length > 0) {
      return {
        ok: false,
        missingPackages: parsed.missingPackages,
        detail:
          "Install the declared dependencies manually in the selected interpreter; the entry was not run.",
        ...(pythonTempDir === undefined ? {} : { pythonTempDir }),
      };
    }
    return {
      ok: true,
      missingPackages: [],
      detail: "",
      ...(pythonTempDir === undefined ? {} : { pythonTempDir }),
    };
  } catch {
    return {
      ok: false,
      missingPackages: [],
      detail:
        "The isolated dependency probe was unavailable or returned an invalid result; the entry was not run.",
    };
  }
}

export async function dependencyPreflightRefusal(
  command: string,
  runtimeRoot: string,
  process: CanonicalOnboardProcess,
  cwd: string,
): Promise<{ block: true; reason: string } | undefined> {
  const requirements = resolve(runtimeRoot, "requirements.txt");
  const installCommand = `python3 -m pip install -r '${requirements.replaceAll("'", "'\\''")}'`;
  const refuse = (
    code: string,
    missingPackages: readonly string[],
    message: string,
  ) => ({
    block: true as const,
    reason: JSON.stringify({ code, missingPackages, installCommand, message }),
  });
  // Accept a direct Python command only. Shell wrappers, assignments, pipelines,
  // substitutions and multiple commands cannot establish interpreter identity.
  const executable = /^\s*(?:"([^"\n]+)"|'([^'\n]+)'|([^\s"']+))\s/.exec(
    command,
  );
  const python = executable?.[1] ?? executable?.[2] ?? executable?.[3];
  if (
    python === undefined ||
    !/(?:^|\/)python(?:3(?:\.\d+)?)?$/.test(python) ||
    /[;&|`$\n\r<>]/.test(command)
  ) {
    return refuse(
      "ISOLATED_INTERPRETER_UNRESOLVED",
      [],
      "Use a direct Python invocation for the SBTD entry; shell indirection cannot be preflighted safely.",
    );
  }
  const probed = await probeIsolatedPythonDependencies(python, process, cwd);
  if (!probed.ok) {
    return refuse(
      "ISOLATED_DEPENDENCIES_UNAVAILABLE",
      probed.missingPackages,
      probed.detail,
    );
  }
  return undefined;
}
