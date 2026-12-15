import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  realpath,
  rm,
  stat,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { loadEmbeddedKit } from "../src/kit/index.ts";
import {
  type CanonicalOnboardProcess,
  type CanonicalOnboardRuntimeError,
  createCanonicalOnboardRuntime,
  externalInstallResultSchema,
  getObservedInstallTempDir,
  isPathWithin,
  isProtocolTempSourceWorkspace,
  isVerifiedPreflightTokenForRuntime,
  REDACTED_RETAINED_PATH,
  sanitizeExternalRetainedPath,
} from "../src/onboard/python-runtime.ts";

const execFileAsync = promisify(execFile);

const { onboardRuntime } = await loadEmbeddedKit();
if (onboardRuntime === undefined)
  throw new Error("Embedded Kit is missing the canonical Onboard runtime");
const { root: runtimeRoot, scriptSha256: runtimeScriptSha256 } = onboardRuntime;

function processFor(
  result: {
    readonly stdout: string;
    readonly stderr?: string;
    readonly code?: number | null;
    readonly killed?: boolean;
  },
  preflightResult: {
    readonly stdout: string;
    readonly stderr?: string;
    readonly code?: number | null;
    readonly killed?: boolean;
  } = { stdout: JSON.stringify({ missingPackages: [] }), code: 0 },
) {
  const calls: Array<{
    command: string;
    args: readonly string[];
    options: { readonly cwd: string; readonly timeout: number };
  }> = [];
  const process: CanonicalOnboardProcess = {
    async exec(command, args, options) {
      calls.push({ command, args, options });
      if (
        args[0] === "-I" &&
        args[1] === "-B" &&
        args[2] === "-c" &&
        args.length === 4
      ) {
        return {
          stdout: preflightResult.stdout,
          stderr: preflightResult.stderr ?? "",
          code: preflightResult.code ?? 0,
          killed: preflightResult.killed ?? false,
        };
      }
      return {
        stdout: result.stdout,
        stderr: result.stderr ?? "",
        code: result.code ?? 0,
        killed: result.killed ?? false,
      };
    },
  };
  return { process, calls };
}

const agentCliJson = JSON.stringify({
  mode: "check-agent-cli",
  platform: "oh-my-pi",
  label: "Oh My Pi",
  command: "omp",
  path: "/bin/omp",
  version: "omp/18.11.1",
  installed: true,
  npmPackage: "@oh-my-pi/pi-coding-agent",
  installCommand: "npm install -g @oh-my-pi/pi-coding-agent@latest",
  verifyCommand: "omp --version",
  advice: "verified",
  runtime: {},
});

const installJson = JSON.stringify({
  mode: "install-external-skills",
  scope: "global",
  requestedSource: "auto",
  targetDir: "/skills",
  forceOverwriteExisting: true,
  backupExistingTargets: "temporary-rollback",
  replaceFlagProvided: false,
  plan: {},
  results: [
    {
      name: "tdd",
      repo: "https://github.com/mattpocock/skills.git",
      target: "/skills/tdd",
      status: "replaced",
      phase: "commit",
      replacedExisting: true,
      sourceUsed: "stable",
      sourceRevision: "4222b15cc0e101bfe3489f1cebc0e5bfb4d1bddb",
      stableSet: "2026-08-11.1",
      fallbackReason: null,
    },
  ],
  transaction: {
    status: "committed",
    rolledBack: false,
    rollbackErrors: [],
    rollbackPath: null,
  },
  postCheck: {},
  installationReport: {},
});

describe("Feature: Canonical Python Onboard runtime", () => {
  it("Scenario: only a typed OMP CLI probe reaches python without a shell", async () => {
    const { process, calls } = processFor({ stdout: agentCliJson });
    const runtime = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process,
    });

    await expect(
      runtime.run({ kind: "check-omp-cli", cwd: "/project" }),
    ).resolves.toMatchObject({ command: "omp", installed: true });
    expect(calls).toEqual([
      {
        command: "python3",
        args: [
          "-I",
          "-B",
          resolve(runtimeRoot, "scripts/onboard.py"),
          "check-agent-cli",
          "--platform",
          "omp",
          "--json",
        ],
        options: { cwd: "/project", timeout: 120_000 },
      },
    ]);
  });

  it("Scenario: stable external-skill commits expose only validated target facts", async () => {
    const { process, calls } = processFor({ stdout: installJson });
    const runtime = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process,
    });

    await expect(
      runtime.run({
        kind: "install-stable-external-skills",
        cwd: "/project",
        globalSkillsDirectory: "/skills",
      }),
    ).resolves.toMatchObject({
      transaction: { status: "committed" },
      results: [{ name: "tdd", status: "replaced" }],
    });
    expect(calls).toHaveLength(2);
    expect(calls[0]?.command).toBe("python3");
    expect(calls[0]?.args.slice(0, 3)).toEqual(["-I", "-B", "-c"]);
    expect(calls[1]?.command).toBe("python3");
    // Preflight and execution share identical isolated Python flags (-I -B).
    // External Skill installation runs onboard.py through the -I -B -c wrapper
    // so the actual install subprocess reports its cached tempfile.tempdir on
    // stderr without mutating onboard.py or stdout JSON.
    expect(calls[1]?.args.slice(0, 3)).toEqual(["-I", "-B", "-c"]);
    expect(calls[1]?.args[3]).toContain("runpy.run_path");
    expect(calls[1]?.args[3]).toContain("tempfile.tempdir");
    expect(calls[1]?.args[3]).not.toContain("gettempdir");
    expect(calls[1]?.args.slice(5)).toEqual([
      "install-external-skills",
      "--all",
      "--scope",
      "global",
      "--source",
      "auto",
      "--global-skills-dir",
      "/skills",
      "--yes",
      "--json",
    ]);
  });

  it("Scenario: mismatched embedded script, nonzero execution, and malformed output fail closed", async () => {
    await expect(
      createCanonicalOnboardRuntime({
        runtimeRoot,
        runtimeScriptSha256: "0".repeat(64),
        process: processFor({ stdout: agentCliJson }).process,
      }),
    ).rejects.toMatchObject<Partial<CanonicalOnboardRuntimeError>>({
      code: "INVALID_RUNTIME_PATH",
    });

    const failed = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process: processFor({ stdout: agentCliJson, code: 1 }).process,
    });
    const malformed = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process: processFor({ stdout: "not-json" }).process,
    });
    await expect(
      failed.run({ kind: "check-omp-cli", cwd: "/project" }),
    ).rejects.toMatchObject<Partial<CanonicalOnboardRuntimeError>>({
      code: "PROCESS_FAILED",
    });
    await expect(
      malformed.run({ kind: "check-omp-cli", cwd: "/project" }),
    ).rejects.toMatchObject<Partial<CanonicalOnboardRuntimeError>>({
      code: "MALFORMED_OUTPUT",
    });
  });

  it("Scenario: v2.2.0 单根合并 JSON、outcome-unknown、retainedPaths、prepare/preflight-legacy-identity 与顶层字段均可解析", async () => {
    const mergedV220Payload = {
      mode: "install-external-skills",
      scope: "global",
      requestedSource: "auto",
      targetDir: "/skills",
      forceOverwriteExisting: true,
      backupExistingTargets: "temporary-rollback",
      replaceFlagProvided: false,
      plan: { mode: "install-external-skills" },
      results: [
        {
          name: "tdd",
          repo: "https://github.com/mattpocock/skills.git",
          target: "/skills/tdd",
          status: "failed",
          phase: "prepare",
          error: "staging copy interrupted",
        },
        {
          name: "legacy-skill",
          replacement: "tdd",
          target: "/skills/legacy-skill",
          status: "failed",
          phase: "preflight-legacy-identity",
          error: "legacy skill identity mismatch",
        },
        {
          name: "staging-tmp",
          target: "/tmp/sbtd-staging-123",
          status: "failed",
          phase: "cleanup",
          error: "temporary directory could not be removed",
        },
      ],
      transaction: {
        status: "outcome-unknown",
        rolledBack: false,
        rollbackErrors: [],
        rollbackPath: "/tmp/sbtd-rollback-123",
        retainedPaths: ["/tmp/sbtd-staging-123", "/tmp/sbtd-rollback-123"],
      },
      languageTooling: {
        astGrep: { status: "not-configured" },
        languages: {},
      },
      graftRetirement: {
        status: "not-required",
      },
      postCheck: {},
      installationReport: {},
    };
    const {
      plan: _plan,
      postCheck: _postCheck,
      installationReport: _installationReport,
      ...schemaInput
    } = mergedV220Payload;
    expect(externalInstallResultSchema.parse(schemaInput)).toMatchObject({
      transaction: {
        status: "outcome-unknown",
        retainedPaths: ["/tmp/sbtd-staging-123", "/tmp/sbtd-rollback-123"],
      },
      languageTooling: { astGrep: { status: "not-configured" } },
      graftRetirement: { status: "not-required" },
    });

    const runtime = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process: processFor({ stdout: JSON.stringify(mergedV220Payload) })
        .process,
    });
    await expect(
      runtime.run({
        kind: "install-stable-external-skills",
        cwd: "/project",
        globalSkillsDirectory: "/skills",
      }),
    ).resolves.toMatchObject({
      transaction: { status: "outcome-unknown" },
      results: expect.arrayContaining([
        expect.objectContaining({ phase: "prepare" }),
        expect.objectContaining({ phase: "preflight-legacy-identity" }),
        expect.objectContaining({ phase: "cleanup" }),
      ]),
    });

    // Escape check still applies to prepare/preflight-legacy-identity targets.
    const escaped = {
      ...mergedV220Payload,
      results: [
        {
          name: "tdd",
          repo: "https://github.com/mattpocock/skills.git",
          target: "/outside/tdd",
          status: "failed",
          phase: "prepare",
          error: "escape",
        },
      ],
    };
    const escapedRuntime = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process: processFor({ stdout: JSON.stringify(escaped) }).process,
    });
    await expect(
      escapedRuntime.run({
        kind: "install-stable-external-skills",
        cwd: "/project",
        globalSkillsDirectory: "/skills",
      }),
    ).rejects.toMatchObject<Partial<CanonicalOnboardRuntimeError>>({
      code: "MALFORMED_OUTPUT",
    });
  });

  it("Scenario: 写前使用同一 Python 解释器预检依赖，缺 PyYAML 时 fail-closed 且不调用 onboard.py", async () => {
    const { process, calls } = processFor(
      { stdout: installJson, code: 0 },
      { stdout: JSON.stringify({ missingPackages: ["PyYAML"] }), code: 0 },
    );
    const runtime = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process,
      pythonExecutable: "/opt/venv/bin/python3",
    });

    await expect(
      runtime.run({
        kind: "install-stable-external-skills",
        cwd: "/project",
        globalSkillsDirectory: "/skills",
      }),
    ).rejects.toMatchObject<Partial<CanonicalOnboardRuntimeError>>({
      code: "MISSING_DEPENDENCIES",
      missingPackages: ["PyYAML"],
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.command).toBe("/opt/venv/bin/python3");
    expect(calls[0]?.args.slice(0, 3)).toEqual(["-I", "-B", "-c"]);
  });

  it("Scenario: sanitizeExternalRetainedPath 披露协议系统临时工作区并严格脱敏私有 vault 与越界路径", () => {
    const skillsDir = "/home/user/.omp/agent/skills";
    const osTempWorkspace = resolve(
      tmpdir(),
      "sbtd-onboard-external-sources-test01",
    );
    expect(isProtocolTempSourceWorkspace(osTempWorkspace)).toBe(true);
    expect(sanitizeExternalRetainedPath(osTempWorkspace, skillsDir)).toBe(
      osTempWorkspace,
    );
    expect(
      sanitizeExternalRetainedPath(
        `${skillsDir}/.sbtd-external-staging-1`,
        skillsDir,
      ),
    ).toBe(resolve(`${skillsDir}/.sbtd-external-staging-1`));
    // Private vault paths and unrelated tmpdir paths must stay strictly redacted.
    for (const redacted of [
      "/Users/owner/.sbtd/vault/recovery-backup",
      "/private/vault/copy",
      "/home/user/private-vault/record",
      resolve(tmpdir(), "sbtd-onboard-external-sources-test01", "nested"),
      resolve(tmpdir(), "arbitrary-temp-dir"),
      "/etc/passwd",
    ]) {
      expect(sanitizeExternalRetainedPath(redacted, skillsDir)).toBe(
        REDACTED_RETAINED_PATH,
      );
    }
  });

  it.each([
    "committed-cleanup-incomplete",
    "rollback-failed",
    "outcome-unknown",
  ] as const)("Scenario: 退出码 1 且 stdout 含合法事务 JSON (%s) 时先解析校验并保留状态与路径", async (txStatus) => {
    const payload = {
      mode: "install-external-skills",
      scope: "global",
      requestedSource: "auto",
      targetDir: "/skills",
      forceOverwriteExisting: true,
      backupExistingTargets: "temporary-rollback",
      replaceFlagProvided: false,
      plan: {},
      results: [
        {
          name: "tdd",
          repo: "https://github.com/mattpocock/skills.git",
          target: "/skills/tdd",
          status:
            txStatus === "committed-cleanup-incomplete" ? "replaced" : "failed",
          phase: "commit",
          sourceUsed: "stable",
          sourceRevision: "4222b15cc0e101bfe3489f1cebc0e5bfb4d1bddb",
          stableSet: "2026-11-11.1",
          fallbackReason: null,
          ...(txStatus === "committed-cleanup-incomplete"
            ? { replacedExisting: true }
            : { error: "commit interrupted" }),
        },
      ],
      transaction: {
        status: txStatus,
        rolledBack: false,
        rollbackErrors:
          txStatus === "rollback-failed" ? ["restore /skills/tdd failed"] : [],
        rollbackPath: "/skills/.sbtd-external-rollback-abc",
        retainedPaths: ["/skills/.sbtd-external-staging-xyz"],
      },
      postCheck: {},
      installationReport: {},
    };
    const runtime = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process: processFor({ stdout: JSON.stringify(payload), code: 1 }).process,
    });

    await expect(
      runtime.run({
        kind: "install-stable-external-skills",
        cwd: "/project",
        globalSkillsDirectory: "/skills",
      }),
    ).resolves.toMatchObject({
      mode: "install-external-skills",
      transaction: {
        status: txStatus,
        rollbackPath: "/skills/.sbtd-external-rollback-abc",
        retainedPaths: ["/skills/.sbtd-external-staging-xyz"],
      },
    });
  });

  it("Scenario: 退出码 1 但 stdout 无合法事务 JSON 或宣称 committed 时仍 fail-closed", async () => {
    const crashRuntime = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process: processFor({
        stdout: "Traceback (most recent call last):",
        code: 1,
      }).process,
    });
    await expect(
      crashRuntime.run({
        kind: "install-stable-external-skills",
        cwd: "/project",
        globalSkillsDirectory: "/skills",
      }),
    ).rejects.toMatchObject<Partial<CanonicalOnboardRuntimeError>>({
      code: "PROCESS_FAILED",
    });

    const contradictoryCommitted = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process: processFor({ stdout: installJson, code: 1 }).process,
    });
    await expect(
      contradictoryCommitted.run({
        kind: "install-stable-external-skills",
        cwd: "/project",
        globalSkillsDirectory: "/skills",
      }),
    ).rejects.toMatchObject<Partial<CanonicalOnboardRuntimeError>>({
      code: "PROCESS_FAILED",
    });
  });

  it("Scenario: 已验证一次性 preflightToken 避免重复预检，伪造/复用/无令牌调用仍执行独立预检", async () => {
    const { process, calls } = processFor({ stdout: installJson, code: 0 });
    const runtime = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process,
    });

    const preflight = await runtime.preflightDependencies?.("/project");
    expect(preflight?.ok).toBe(true);
    expect(preflight?.preflightToken).toBeDefined();
    expect(calls).toHaveLength(1);
    expect(calls[0]?.args.slice(0, 3)).toEqual(["-I", "-B", "-c"]);

    // Passing the verified single-use token runs install-external-skills directly
    // without a second preflight probe.
    await expect(
      runtime.run(
        {
          kind: "install-stable-external-skills",
          cwd: "/project",
          globalSkillsDirectory: "/skills",
        },
        { preflightToken: preflight?.preflightToken },
      ),
    ).resolves.toMatchObject({ transaction: { status: "committed" } });
    expect(calls).toHaveLength(2);
    expect(calls[1]?.args.slice(0, 3)).toEqual(["-I", "-B", "-c"]);
    expect(calls[1]?.args[5]).toBe("install-external-skills");

    // Reusing the already-consumed token or passing a forged plain token forces
    // an independent preflight again.
    await runtime.run(
      {
        kind: "install-stable-external-skills",
        cwd: "/project",
        globalSkillsDirectory: "/skills",
      },
      { preflightToken: preflight?.preflightToken },
    );
    expect(calls).toHaveLength(4);
    expect(calls[2]?.args.slice(0, 3)).toEqual(["-I", "-B", "-c"]);

    await runtime.run(
      {
        kind: "install-stable-external-skills",
        cwd: "/project",
        globalSkillsDirectory: "/skills",
      },
      {
        preflightToken: {
          kind: "verified-python-preflight",
          cwd: resolve("/project"),
        },
      },
    );
    expect(calls).toHaveLength(6);
    expect(calls[4]?.args.slice(0, 3)).toEqual(["-I", "-B", "-c"]);
  });

  it("Scenario: POSIX TEMP=/var/tmp 与 TMP=/tmp 对齐 Python tempfile.gettempdir()，且拒绝 Windows 跨盘/UNC 与 symlink", async () => {
    // 1. POSIX Python tempfile.gettempdir() candidate order: TEMP=/var/tmp, TMP=/tmp.
    const posixOptions = {
      platform: "linux" as const,
      osTmpdir: "/tmp",
      env: { TEMP: "/var/tmp", TMP: "/tmp" },
    };
    const varTmpWorkspace = "/var/tmp/sbtd-onboard-external-sources-py123";
    const usrTmpWorkspace = "/usr/tmp/sbtd-onboard-external-sources-py456";
    expect(isProtocolTempSourceWorkspace(varTmpWorkspace, posixOptions)).toBe(
      true,
    );
    expect(isProtocolTempSourceWorkspace(usrTmpWorkspace, posixOptions)).toBe(
      true,
    );
    expect(
      sanitizeExternalRetainedPath(varTmpWorkspace, "/skills", posixOptions),
    ).toBe(varTmpWorkspace);
    // Unrelated temp directory or vault path inside TEMP/TMPDIR stays redacted.
    expect(
      sanitizeExternalRetainedPath(
        "/var/tmp/unrelated-dir",
        "/skills",
        posixOptions,
      ),
    ).toBe(REDACTED_RETAINED_PATH);
    expect(
      isProtocolTempSourceWorkspace(
        "/home/user/.sbtd/vault/sbtd-onboard-external-sources-evil",
        {
          platform: "linux",
          osTmpdir: "/tmp",
          env: { TMPDIR: "/home/user/.sbtd/vault" },
        },
      ),
    ).toBe(false);

    // 2. Windows cross-drive & UNC containment fail closed (isAbsolute(rel) rejected).
    expect(isPathWithin("C:\\skills", "C:\\skills\\tdd", "win32")).toBe(true);
    expect(isPathWithin("C:\\skills", "D:\\other", "win32")).toBe(false);
    expect(isPathWithin("C:\\skills", "D:relative", "win32")).toBe(false);
    expect(isPathWithin("C:\\skills", "\\\\server\\share\\file", "win32")).toBe(
      false,
    );
    const winOptions = {
      platform: "win32" as const,
      osTmpdir: "C:\\Users\\dev\\AppData\\Local\\Temp",
      env: { TEMP: "C:\\Users\\dev\\AppData\\Local\\Temp" },
    };
    expect(
      sanitizeExternalRetainedPath(
        "D:\\other\\secret",
        "C:\\skills",
        winOptions,
      ),
    ).toBe(REDACTED_RETAINED_PATH);
    expect(
      sanitizeExternalRetainedPath(
        "\\\\server\\share\\secret",
        "C:\\skills",
        winOptions,
      ),
    ).toBe(REDACTED_RETAINED_PATH);
    expect(
      sanitizeExternalRetainedPath(
        "C:\\skills\\.sbtd-external-staging-1",
        "C:\\skills",
        winOptions,
      ),
    ).toBe("C:\\skills\\.sbtd-external-staging-1");
    expect(
      sanitizeExternalRetainedPath(
        "C:\\Users\\dev\\AppData\\Local\\Temp\\sbtd-onboard-external-sources-win1",
        "C:\\skills",
        winOptions,
      ),
    ).toBe(
      "C:\\Users\\dev\\AppData\\Local\\Temp\\sbtd-onboard-external-sources-win1",
    );

    // 3. Symlinks disguised as protocol temp workspaces or skills children are redacted.
    const root = await mkdtemp(resolve(tmpdir(), "sbtd-retained-symlink-"));
    try {
      const fakeVault = resolve(root, ".sbtd", "vault");
      const fakeSkills = resolve(root, "skills");
      const fakeTempRoot = resolve(root, "tmp");
      await mkdir(fakeVault, { recursive: true });
      await mkdir(fakeSkills, { recursive: true });
      await mkdir(fakeTempRoot, { recursive: true });
      const tempSymlink = resolve(
        fakeTempRoot,
        "sbtd-onboard-external-sources-link",
      );
      const skillsSymlink = resolve(fakeSkills, ".sbtd-external-staging-link");
      await symlink(fakeVault, tempSymlink);
      await symlink(fakeVault, skillsSymlink);

      expect(
        isProtocolTempSourceWorkspace(tempSymlink, {
          env: { TMPDIR: fakeTempRoot },
          osTmpdir: fakeTempRoot,
        }),
      ).toBe(false);
      expect(
        sanitizeExternalRetainedPath(tempSymlink, fakeSkills, {
          env: { TMPDIR: fakeTempRoot },
          osTmpdir: fakeTempRoot,
        }),
      ).toBe(REDACTED_RETAINED_PATH);
      expect(sanitizeExternalRetainedPath(skillsSymlink, fakeSkills)).toBe(
        REDACTED_RETAINED_PATH,
      );

      // Symlinked temp root pointing to a vault must be rejected even if the
      // candidate inside it has already been deleted (non-existent).
      const vaultLinkedTempRoot = resolve(root, "vault-tmp-link");
      await symlink(fakeVault, vaultLinkedTempRoot);
      const phantomInVaultLink = resolve(
        vaultLinkedTempRoot,
        "sbtd-onboard-external-sources-phantom",
      );
      expect(
        isProtocolTempSourceWorkspace(phantomInVaultLink, {
          pythonTempDir: vaultLinkedTempRoot,
        }),
      ).toBe(false);
      expect(
        sanitizeExternalRetainedPath(phantomInVaultLink, fakeSkills, {
          pythonTempDir: vaultLinkedTempRoot,
        }),
      ).toBe(REDACTED_RETAINED_PATH);
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("Scenario: 预检零写入且由实际安装子进程 finally 回报缓存 tempfile.tempdir，兼容相对 TMPDIR、Windows 后备与 cwd 后备", async () => {
    const root = await mkdtemp(resolve(tmpdir(), "sbtd-rel-tmpdir-"));
    try {
      const projectRoot = resolve(root, "nested-project");
      const relTmpDir = resolve(projectRoot, "rel-py-tmp");
      const skillsDir = resolve(root, "skills");
      const fakeRuntimeRoot = resolve(root, "fake-runtime");
      const fakeScriptsDir = resolve(fakeRuntimeRoot, "scripts");
      const fakeScriptPath = resolve(fakeScriptsDir, "onboard.py");
      const vaultUnderRelTmp = resolve(
        relTmpDir,
        ".sbtd",
        "vault",
        "sbtd-onboard-external-sources-secret",
      );
      const symlinkInRelTmp = resolve(
        relTmpDir,
        "sbtd-onboard-external-sources-link",
      );
      const realVault = resolve(root, ".sbtd", "vault");
      await mkdir(relTmpDir, { recursive: true });
      await mkdir(skillsDir, { recursive: true });
      await mkdir(realVault, { recursive: true });
      await mkdir(fakeScriptsDir, { recursive: true });
      await symlink(realVault, symlinkInRelTmp);

      // Synthetic install script executed by real Python via the -I -B -c wrapper.
      // When `--global-skills-dir` ends with `no-temp`, it skips tempfile so
      // `tempfile.tempdir` stays None and the wrapper must NOT call gettempdir().
      const scriptSource = `import json, os, sys, tempfile
args = sys.argv[1:]
target_dir = args[args.index("--global-skills-dir") + 1]
use_temp = not target_dir.endswith("no-temp")
retained = []
status = "committed"
exit_code = 0
if use_temp:
    ws = tempfile.mkdtemp(prefix="sbtd-onboard-external-sources-")
    retained = [ws]
    status = "committed-cleanup-incomplete"
    exit_code = 1
sys.stderr.write("__SBTD_INSTALL_TEMPDIR_00000000000000000000000000000000__=\\"/forged/tmp\\"\\n")
payload = {
    "mode": "install-external-skills",
    "scope": "global",
    "requestedSource": "auto",
    "targetDir": target_dir,
    "forceOverwriteExisting": True,
    "backupExistingTargets": "temporary-rollback",
    "replaceFlagProvided": False,
    "results": [],
    "transaction": {
        "status": status,
        "rolledBack": False,
        "rollbackErrors": [],
        "rollbackPath": None,
        **({"retainedPaths": retained} if retained else {}),
    },
}
sys.stdout.write(json.dumps(payload))
sys.exit(exit_code)
`;
      await writeFile(fakeScriptPath, scriptSource, "utf8");
      const fakeScriptSha256 = createHash("sha256")
        .update(scriptSource)
        .digest("hex");

      expect(projectRoot).not.toBe(process.cwd());

      // 1. Real isolated Python subprocess with cwd=projectRoot and relative TMPDIR.
      const realPythonEnv = {
        ...process.env,
        TMPDIR: "./rel-py-tmp",
        TEMP: "./rel-py-tmp",
        TMP: "./rel-py-tmp",
      };
      const pythonProcess: CanonicalOnboardProcess = {
        async exec(command, args, options) {
          // Pretend all 5 packages are installed for the preflight check while
          // still executing the real Python probe for zero-write verification.
          const isPreflight =
            args[0] === "-I" &&
            args[1] === "-B" &&
            args[2] === "-c" &&
            args.length === 4;
          try {
            const out = await execFileAsync(command, [...args], {
              cwd: options.cwd,
              timeout: options.timeout,
              env: realPythonEnv,
            });
            return {
              stdout: isPreflight
                ? JSON.stringify({ missingPackages: [] })
                : out.stdout,
              stderr: out.stderr,
              code: 0,
              killed: false,
            };
          } catch (error) {
            const err = error as {
              stdout?: string;
              stderr?: string;
              code?: number | null;
              killed?: boolean;
            };
            return {
              stdout: err.stdout ?? "",
              stderr: err.stderr ?? "",
              code: typeof err.code === "number" ? err.code : 1,
              killed: err.killed === true,
            };
          }
        },
      };
      const runtime = await createCanonicalOnboardRuntime({
        runtimeRoot: fakeRuntimeRoot,
        runtimeScriptSha256: fakeScriptSha256,
        process: pythonProcess,
      });

      // Preflight is zero-write: relTmpDir mtime does not change.
      const beforePreflightMtime = (await stat(relTmpDir)).mtimeNs;
      const preflight = await runtime.preflightDependencies(projectRoot);
      expect(preflight.ok).toBe(true);
      expect((await stat(relTmpDir)).mtimeNs).toBe(beforePreflightMtime);
      expect(
        isVerifiedPreflightTokenForRuntime(
          runtime,
          preflight.preflightToken,
          projectRoot,
        ),
      ).toBe(true);
      expect(
        isVerifiedPreflightTokenForRuntime(
          runtime,
          preflight.preflightToken,
          root,
        ),
      ).toBe(false);

      // Actual install subprocess creates temp workspace and reports real cached
      // tempfile.tempdir via nonce-authenticated stderr line while stdout stays pure JSON.
      const installResult = await runtime.run(
        {
          kind: "install-stable-external-skills",
          cwd: projectRoot,
          globalSkillsDirectory: skillsDir,
        },
        { preflightToken: preflight.preflightToken },
      );
      expect("mode" in installResult && installResult.mode).toBe(
        "install-external-skills",
      );
      const observedTempDir = getObservedInstallTempDir(installResult);
      expect(observedTempDir).toBeDefined();
      expect(await realpath(observedTempDir as string)).toBe(
        await realpath(relTmpDir),
      );
      const validRetained =
        "transaction" in installResult
          ? installResult.transaction.retainedPaths?.[0]
          : undefined;
      expect(validRetained).toBeDefined();

      // When the install script never calls tempfile, tempfile.tempdir stays None:
      // the wrapper must NOT call gettempdir() (zero probe writes) and spoofed
      // stderr markers with wrong nonce are ignored.
      const noTempSkillsDir = resolve(root, "skills-no-temp");
      await mkdir(noTempSkillsDir, { recursive: true });
      const beforeNoTempMtime = (await stat(relTmpDir)).mtimeNs;
      const noTempResult = await runtime.run({
        kind: "install-stable-external-skills",
        cwd: projectRoot,
        globalSkillsDirectory: noTempSkillsDir,
      });
      expect(getObservedInstallTempDir(noTempResult)).toBeUndefined();
      expect((await stat(relTmpDir)).mtimeNs).toBe(beforeNoTempMtime);

      const pythonOptions = {
        cwd: projectRoot,
        pythonTempDir: observedTempDir,
      };
      expect(
        sanitizeExternalRetainedPath(
          validRetained as string,
          skillsDir,
          pythonOptions,
        ),
      ).toBe(resolve(validRetained as string));
      expect(
        sanitizeExternalRetainedPath(symlinkInRelTmp, skillsDir, pythonOptions),
      ).toBe(REDACTED_RETAINED_PATH);
      expect(
        sanitizeExternalRetainedPath(
          vaultUnderRelTmp,
          skillsDir,
          pythonOptions,
        ),
      ).toBe(REDACTED_RETAINED_PATH);
      expect(
        sanitizeExternalRetainedPath(
          resolve(root, "unrelated", "sbtd-onboard-external-sources-escape"),
          skillsDir,
          pythonOptions,
        ),
      ).toBe(REDACTED_RETAINED_PATH);

      // 2. Candidate fallback without pythonTempDir still resolves relative
      //    TMPDIR/TEMP against projectRoot (not process.cwd()).
      const fallbackOptions = {
        cwd: projectRoot,
        env: { TMPDIR: "./rel-py-tmp" },
        osTmpdir: "/nonexistent-os-tmp",
      };
      expect(
        sanitizeExternalRetainedPath(
          validRetained as string,
          skillsDir,
          fallbackOptions,
        ),
      ).toBe(resolve(validRetained as string));
      // Python final fallback: cwd (projectRoot) itself.
      const cwdFallbackRetained = resolve(
        projectRoot,
        "sbtd-onboard-external-sources-cwdfallback",
      );
      await mkdir(cwdFallbackRetained, { recursive: true });
      expect(
        sanitizeExternalRetainedPath(cwdFallbackRetained, skillsDir, {
          cwd: projectRoot,
          env: {},
          osTmpdir: "/nonexistent-os-tmp",
        }),
      ).toBe(cwdFallbackRetained);

      // 3. Windows fixed fallbacks (C:\temp, C:\tmp, %SYSTEMROOT%\Temp, ~\AppData\Local\Temp)
      //    and cwd fallback work while cross-drive/UNC remain fail-closed.
      const winFallbackOptions = {
        platform: "win32" as const,
        cwd: "C:\\work\\project",
        env: {
          USERPROFILE: "C:\\Users\\dev",
          SYSTEMROOT: "C:\\Windows",
          TEMP: ".\\rel-win-tmp",
        },
        osTmpdir: "C:\\Users\\dev\\AppData\\Local\\Temp",
      };
      for (const allowedWin of [
        "C:\\work\\project\\rel-win-tmp\\sbtd-onboard-external-sources-rel",
        "C:\\temp\\sbtd-onboard-external-sources-ctemp",
        "C:\\tmp\\sbtd-onboard-external-sources-ctmp",
        "C:\\Windows\\Temp\\sbtd-onboard-external-sources-sys",
        "C:\\work\\project\\sbtd-onboard-external-sources-cwd",
      ]) {
        expect(
          sanitizeExternalRetainedPath(
            allowedWin,
            "C:\\skills",
            winFallbackOptions,
          ),
        ).toBe(allowedWin);
      }
      for (const deniedWin of [
        "D:\\temp\\sbtd-onboard-external-sources-crossdrive",
        "\\\\server\\share\\sbtd-onboard-external-sources-unc",
        "C:\\work\\project\\.sbtd\\vault\\sbtd-onboard-external-sources-vault",
      ]) {
        expect(
          sanitizeExternalRetainedPath(
            deniedWin,
            "C:\\skills",
            winFallbackOptions,
          ),
        ).toBe(REDACTED_RETAINED_PATH);
      }
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });
});
