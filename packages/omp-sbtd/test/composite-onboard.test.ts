import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";
import {
  type CompositeOnboardIdentity,
  createCompositeOnboardService,
  emptyApprovalSet,
} from "../src/onboard/composite.ts";
import {
  type ApplyResult,
  createNodeFileAdapter,
  type FileAdapter,
  type OnboardPlan,
  type OnboardRecovery,
  type OnboardService,
} from "../src/onboard/index.ts";
import {
  type CanonicalOnboardRuntime,
  createCanonicalOnboardRuntime,
} from "../src/onboard/python-runtime.ts";

const projectRoot = "/work/project";
const agentDirectory = "/work/agent";
const now = "2026-08-11T00:00:00.000Z";
const digest = "a".repeat(64);

function memoryFiles(initial: Record<string, string> = {}): FileAdapter & {
  readonly contents: Map<string, string>;
  readonly writes: string[];
  readonly accesses: string[];
} {
  const contents = new Map(Object.entries(initial));
  const directories = new Set<string>();
  const writes: string[] = [];
  const accesses: string[] = [];
  const touch = (path: string): void => {
    accesses.push(path);
  };
  return {
    contents,
    writes,
    accesses,
    async readText(path) {
      touch(path);
      return contents.get(path);
    },
    async writeAtomic(path, content) {
      touch(path);
      writes.push(path);
      contents.set(path, content);
    },
    async makeDirectory(path) {
      touch(path);
      directories.add(path);
    },
    async exists(path) {
      touch(path);
      return contents.has(path) || directories.has(path);
    },
    async remove(path) {
      touch(path);
      contents.delete(path);
      directories.delete(path);
    },
    async isSymlink(path) {
      touch(path);
      return false;
    },
  };
}

function agents(): OnboardService {
  const plan: OnboardPlan = {
    schemaVersion: 1,
    operationId: "agents-operation",
    createdAt: now,
    expiresAt: "2026-08-11T00:10:00.000Z",
    digest,
    kit: {
      sourceId: "sbtd-workflow-kit-upstream",
      sourceRevision: "0".repeat(40),
      transformVersion: "p0-v3",
      kitRevision: "kit-revision",
    },
    inventoryPath: resolve(agentDirectory, "kpi/provenance/inventory-v1.json"),
    inventoryDigest: digest,
    targets: [],
    proposedFiles: {},
  };
  const result: ApplyResult = {
    kind: "applied",
    message: "Managed AGENTS applied.",
    reloadRequired: true,
    residuals: [],
  };
  const recovery: OnboardRecovery = {
    kind: "none",
    backups: [],
    residuals: [],
    repairPath: "/sbtd onboard plan",
  };
  return {
    plan: async () => plan,
    apply: async () => result,
    inspectRecovery: async () => recovery,
    recover: async () => result,
  };
}

const identity: CompositeOnboardIdentity = {
  sourceId: "sbtd-workflow-kit-upstream",
  sourceRevision: "0".repeat(40),
  transformVersion: "p0-v3",
  kitRevision: "kit-revision",
  projectionSha256: digest,
  pluginVersion: "0.1.0-rc.8",
  stableSet: "2026-08-03",
  canonicalRuntimeSha256: digest,
};

const runtimeRoot = resolve(
  "upstream/vendor/sbtd-workflow-kit-upstream/sbtd-workflow-onboard",
);
const runtimeScriptSha256 =
  "aea510c50475cfd68d0b79acd5203b9f072ed3d552e348b69723366c6aea797a";

function createVerifiedTestRuntime(handlers: {
  readonly cliVersion?: string;
  readonly onInstall?: (
    args: readonly string[],
    cwd: string,
  ) => Promise<{
    readonly stdout: string;
    readonly stderr?: string;
    readonly code: number;
    readonly killed?: boolean;
  }>;
}): Promise<CanonicalOnboardRuntime> {
  return createCanonicalOnboardRuntime({
    runtimeRoot,
    runtimeScriptSha256,
    process: {
      async exec(_command, args, options) {
        if (
          args[0] === "-I" &&
          args[1] === "-B" &&
          args[2] === "-c" &&
          args.length === 4
        ) {
          return {
            stdout: JSON.stringify({ missingPackages: [] }),
            stderr: "",
            code: 0,
            killed: false,
          };
        }
        if (
          args[0] === "-I" &&
          args[1] === "-B" &&
          args[3] === "check-agent-cli"
        ) {
          return {
            stdout: JSON.stringify({
              mode: "check-agent-cli",
              platform: "oh-my-pi",
              label: "Oh My Pi",
              command: "omp",
              path: "/bin/omp",
              version: handlers.cliVersion ?? "19.1.0",
              installed: true,
              npmPackage: "@oh-my-pi/pi-coding-agent",
              installCommand: "npm install -g @oh-my-pi/pi-coding-agent",
              verifyCommand: "omp --version",
              advice: "verified",
            }),
            stderr: "",
            code: 0,
            killed: false,
          };
        }
        if (
          args[0] === "-I" &&
          args[1] === "-B" &&
          args[2] === "-c" &&
          args[5] === "install-external-skills" &&
          handlers.onInstall !== undefined
        ) {
          const result = await handlers.onInstall(args, options.cwd);
          return {
            stdout: result.stdout,
            stderr: result.stderr ?? "",
            code: result.code,
            killed: result.killed ?? false,
          };
        }
        throw new Error(`unexpected command: ${args.join(" ")}`);
      },
    },
  });
}

describe("Feature: SBTD 控制引导", () => {
  const tempRoots: string[] = [];
  afterEach(async () => {
    await Promise.all(
      tempRoots
        .splice(0)
        .map((root) => rm(root, { recursive: true, force: true })),
    );
  });

  it("Scenario: 预览完整 Environment Onboard 计划保持所有目标不变", async () => {
    const mcpPath = resolve(agentDirectory, "mcp.json");
    const files = memoryFiles({
      [mcpPath]: JSON.stringify({
        mcpServers: { preserved: { command: "keep" } },
      }),
    });
    const runtime = await createVerifiedTestRuntime({
      cliVersion: "18.11.1",
      async onInstall(args) {
        const targetDir = args[args.indexOf("--global-skills-dir") + 1] ?? "";
        return {
          stdout: JSON.stringify({
            mode: "install-external-skills",
            scope: "global",
            requestedSource: "auto",
            targetDir,
            forceOverwriteExisting: true,
            backupExistingTargets: "temporary-rollback",
            replaceFlagProvided: true,
            results: [],
            transaction: {
              status: "committed",
              rolledBack: false,
              rollbackErrors: [],
              rollbackPath: null,
            },
          }),
          code: 0,
        };
      },
    });
    const serviceInputs = {
      agents: agents(),
      scope: "all" as const,
      projectRoot,
      agentDirectory,
      globalSkillsDirectory: resolve(agentDirectory, "..", "skills"),
      kitBundledSkillsRoot: resolve(agentDirectory, "kit-bundled-skills"),
      mcpConfigPath: mcpPath,
      identity,
      onboardProfileId: "omp-p0-standard-v1",
      route: "auto",
      runtime,
      files,
      now: () => now,
      operationId: () => "composite-operation",
      process: {
        async exec() {
          return { stdout: "19.1.0\n", stderr: "", code: 0, killed: false };
        },
      },
    };
    const service = createCompositeOnboardService(serviceInputs);

    await expect(
      service.plan({ mcpSelections: ["gitnexus" as never] }),
    ).rejects.toThrow(/Unsupported OMP MCP server selection: gitnexus/);

    const plan = await service.plan({
      mcpSelections: ["playwright"],
    });
    expect(plan.schemaVersion).toBe(2);
    expect(plan.certifiedSkills.packagedCount).toBe(12);
    expect(plan.certifiedSkills.names).toHaveLength(12);
    expect(plan.certifiedSkills.invalidSkills).toEqual([]);
    expect(plan.cliTools).toEqual([
      { name: "omp", state: "verified", version: "18.11.1", action: "verify" },
    ]);
    expect(plan.mcpEntries).toMatchObject([
      { id: "playwright", action: "merge" },
    ]);
    expect(plan.approvalClasses).toEqual(["managed-files", "mcp-config"]);
    expect(files.writes).toEqual([]);

    const approvals = emptyApprovalSet();
    approvals["managed-files"] = true;
    const changedContextService = createCompositeOnboardService({
      ...serviceInputs,
      agents: agents(),
      route: "review",
    });
    const writesBeforeStaleApply = files.writes.length;
    await expect(
      changedContextService.apply(plan, approvals),
    ).resolves.toMatchObject({
      kind: "stale",
      participants: {},
    });
    expect(files.writes).toHaveLength(writesBeforeStaleApply);
    approvals["mcp-config"] = true;
    const applied = await service.apply(plan, approvals);

    expect(applied.kind).toBe("applied");
    expect(applied.participants).toMatchObject({
      agents: { status: "applied" },
      skills: { status: "applied" },
      mcp: { status: "applied" },
      "cli:omp": { status: "not-required" },
    });
    expect(JSON.parse(files.contents.get(mcpPath) ?? "{}")).toMatchObject({
      mcpServers: {
        preserved: { command: "keep" },
        playwright: { command: "npx", args: ["@playwright/mcp@latest"] },
      },
    });
  });

  it("Scenario: Project 范围 Onboard 不触碰全局 certified 旧副本", async () => {
    const mcpPath = resolve(agentDirectory, "mcp.json");
    const leftover = resolve(
      agentDirectory,
      "..",
      "skills",
      "gherkin-bdd",
      "SKILL.md",
    );
    const files = memoryFiles({
      [mcpPath]: JSON.stringify({ mcpServers: {} }),
      [leftover]: "user leftover",
    });
    const service = createCompositeOnboardService({
      agents: agents(),
      scope: "projects",
      projectRoot,
      agentDirectory,
      globalSkillsDirectory: resolve(agentDirectory, "..", "skills"),
      kitBundledSkillsRoot: resolve(agentDirectory, "kit-bundled-skills"),
      mcpConfigPath: mcpPath,
      identity,
      onboardProfileId: "omp-p0-standard-v1",
      route: "auto",
      runtime: undefined,
      files,
      now: () => now,
      operationId: () => "composite-operation",
      process: {
        async exec() {
          return { stdout: "", stderr: "", code: 0, killed: false };
        },
      },
    });
    const plan = await service.plan({});
    expect(plan.skills.action).toBe("out-of-scope");
    const approvals = emptyApprovalSet();
    approvals["managed-files"] = true;
    const applied = await service.apply(plan, approvals);
    expect(applied.participants.certifiedCleanup).toMatchObject({
      status: "not-required",
    });
    expect(files.contents.get(leftover)).toBe("user leftover");
    const globalRoot = resolve(agentDirectory, "..", "skills");
    expect(
      files.accesses.filter(
        (path) =>
          path === globalRoot ||
          path.startsWith(`${globalRoot}/`) ||
          path.includes("certified-cleanup"),
      ),
    ).toEqual([]);
  });

  it("Scenario: cleanup 不因外部 Skills installer 失败而推迟", async () => {
    const root = await mkdtemp(join(tmpdir(), "m3-composite-cleanup-"));
    tempRoots.push(root);
    const leftoverName = "gherkin-bdd";
    const leftover = join(root, "skills", leftoverName);
    await mkdir(join(root, "skills"), { recursive: true });
    await mkdir(join(root, "kit", leftoverName), { recursive: true });
    await mkdir(leftover, { recursive: true });
    await writeFile(join(leftover, "SKILL.md"), "same\n");
    await writeFile(join(root, "kit", leftoverName, "SKILL.md"), "same\n");
    const mcpPath = join(root, "agent", "mcp.json");
    await mkdir(join(root, "agent"), { recursive: true });
    await writeFile(mcpPath, JSON.stringify({ mcpServers: {} }));
    const files = createNodeFileAdapter();
    let leftoverPresentWhenInstallerRan: boolean | undefined;
    const runtime = await createVerifiedTestRuntime({
      async onInstall() {
        leftoverPresentWhenInstallerRan = await files.exists(leftover);
        throw new Error("installer blocked");
      },
    });
    const service = createCompositeOnboardService({
      agents: agents(),
      scope: "all",
      projectRoot: join(root, "project"),
      agentDirectory: join(root, "agent"),
      globalSkillsDirectory: join(root, "skills"),
      kitBundledSkillsRoot: join(root, "kit"),
      mcpConfigPath: mcpPath,
      identity,
      onboardProfileId: "omp-p0-standard-v1",
      route: "auto",
      runtime,
      files,
      now: () => now,
      operationId: () => "composite-operation",
      process: {
        async exec() {
          return { stdout: "", stderr: "", code: 0, killed: false };
        },
      },
    });
    const plan = await service.plan({});
    const approvals = emptyApprovalSet();
    approvals["managed-files"] = true;
    const applied = await service.apply(plan, approvals);
    expect(leftoverPresentWhenInstallerRan).toBe(false);
    expect(applied.participants.certifiedCleanup).toMatchObject({
      status: "applied",
    });
    expect(applied.participants.skills.status).toBe("failed");
    expect(
      applied.residuals.some((path) => path.includes("certified-cleanup")),
    ).toBe(true);
    expect(await files.exists(leftover)).toBe(false);
  });

  it("Scenario: 未批准 managed-files 时不搬走 leftover", async () => {
    const root = await mkdtemp(join(tmpdir(), "m3-composite-skip-"));
    tempRoots.push(root);
    const leftover = join(root, "skills", "gherkin-bdd");
    await mkdir(leftover, { recursive: true });
    await mkdir(join(root, "kit", "gherkin-bdd"), { recursive: true });
    await writeFile(join(leftover, "SKILL.md"), "same\n");
    await writeFile(join(root, "kit", "gherkin-bdd", "SKILL.md"), "same\n");
    const mcpPath = join(root, "agent", "mcp.json");
    await mkdir(join(root, "agent"), { recursive: true });
    await writeFile(mcpPath, JSON.stringify({ mcpServers: {} }));
    const files = createNodeFileAdapter();
    const service = createCompositeOnboardService({
      agents: agents(),
      scope: "all",
      projectRoot: join(root, "project"),
      agentDirectory: join(root, "agent"),
      globalSkillsDirectory: join(root, "skills"),
      kitBundledSkillsRoot: join(root, "kit"),
      mcpConfigPath: mcpPath,
      identity,
      onboardProfileId: "omp-p0-standard-v1",
      route: "auto",
      runtime: undefined,
      files,
      now: () => now,
      operationId: () => "composite-operation",
      process: {
        async exec() {
          return { stdout: "", stderr: "", code: 0, killed: false };
        },
      },
    });
    const plan = await service.plan({});
    const approvals = emptyApprovalSet();
    approvals["mcp-config"] = true;
    const applied = await service.apply(plan, approvals);
    expect(applied.kind).not.toBe("cancelled");
    expect(applied.participants.certifiedCleanup).toMatchObject({
      status: "skipped-not-approved",
    });
    expect(await files.exists(join(leftover, "SKILL.md"))).toBe(true);
  });

  it("Scenario: packaged inventory 变化后 Apply 因 certifiedSkills 过期而 stale", async () => {
    const mcpPath = resolve(agentDirectory, "mcp.json");
    const files = memoryFiles({
      [mcpPath]: JSON.stringify({ mcpServers: {} }),
    });
    const service = createCompositeOnboardService({
      agents: agents(),
      scope: "all",
      projectRoot,
      agentDirectory,
      globalSkillsDirectory: resolve(agentDirectory, "..", "skills"),
      kitBundledSkillsRoot: resolve(agentDirectory, "kit-bundled-skills"),
      mcpConfigPath: mcpPath,
      identity,
      onboardProfileId: "omp-p0-standard-v1",
      route: "auto",
      runtime: undefined,
      files,
      now: () => now,
      operationId: () => "composite-operation",
      process: {
        async exec() {
          return { stdout: "", stderr: "", code: 0, killed: false };
        },
      },
    });
    const plan = await service.plan({});
    const approvals = emptyApprovalSet();
    approvals["managed-files"] = true;
    const tampered = {
      ...plan,
      certifiedSkills: {
        ...plan.certifiedSkills,
        names: [...plan.certifiedSkills.names, "forged-skill"],
        packagedCount: plan.certifiedSkills.packagedCount + 1,
      },
    };
    await expect(service.apply(tampered, approvals)).resolves.toMatchObject({
      kind: "stale",
      participants: {},
    });
  });

  it("Scenario: composite 区分 committed-cleanup-incomplete / rollback-failed / outcome-unknown，披露协议临时工作区并隐藏私有 vault 路径", async () => {
    const mcpPath = resolve(agentDirectory, "mcp.json");
    const globalSkillsDirectory = resolve(agentDirectory, "..", "skills");
    const tempSourceWorkspace = resolve(
      tmpdir(),
      "sbtd-onboard-external-sources-abc123",
    );
    const posixTmpSourceWorkspace = "/tmp/sbtd-onboard-external-sources-xyz789";
    for (const scenario of [
      {
        status: "committed-cleanup-incomplete" as const,
        rollbackPath: null,
        retainedPaths: [
          resolve(globalSkillsDirectory, ".sbtd-external-staging-1"),
          tempSourceWorkspace,
          "/Users/private-owner/.sbtd/vault/secret-backup",
        ],
        retainedEvidenceId: "0123456789abcdef0123456789abcdef",
        expectedDisclosed: [
          resolve(globalSkillsDirectory, ".sbtd-external-staging-1"),
          tempSourceWorkspace,
        ],
        rollbackErrors: [],
        expectDetail: /committed-cleanup-incomplete.*committed/i,
        forbidDetail: /restored/i,
      },
      {
        status: "rollback-failed" as const,
        rollbackPath: resolve(
          globalSkillsDirectory,
          ".sbtd-external-rollback-2",
        ),
        retainedPaths: [
          posixTmpSourceWorkspace,
          "/private/vault/rollback-copy",
        ],
        retainedEvidenceId: undefined,
        expectedDisclosed: [
          resolve(globalSkillsDirectory, ".sbtd-external-rollback-2"),
          ...(process.platform !== "win32"
            ? [resolve(posixTmpSourceWorkspace)]
            : []),
        ],
        rollbackErrors: ["restore failed"],
        expectDetail: /rollback-failed.*1 error/i,
        forbidDetail: /prior targets were restored/i,
      },
      {
        status: "outcome-unknown" as const,
        rollbackPath: resolve(
          globalSkillsDirectory,
          ".sbtd-external-rollback-3",
        ),
        retainedPaths: [
          resolve(globalSkillsDirectory, ".sbtd-external-staging-3"),
          tempSourceWorkspace,
          "/home/user/private-vault/record",
          resolve(tmpdir(), "unrelated-tmp-dir"),
        ],
        retainedEvidenceId: undefined,
        expectedDisclosed: [
          resolve(globalSkillsDirectory, ".sbtd-external-rollback-3"),
          resolve(globalSkillsDirectory, ".sbtd-external-staging-3"),
          tempSourceWorkspace,
        ],
        rollbackErrors: [],
        expectDetail: /outcome-unknown.*could not be confirmed/i,
        forbidDetail: /prior targets were restored/i,
      },
    ]) {
      const files = memoryFiles({
        [mcpPath]: JSON.stringify({ mcpServers: {} }),
      });
      const runtime = await createVerifiedTestRuntime({
        async onInstall(args) {
          const targetDir = args[args.indexOf("--global-skills-dir") + 1] ?? "";
          return {
            stdout: JSON.stringify({
              mode: "install-external-skills",
              scope: "global",
              requestedSource: "auto",
              targetDir,
              forceOverwriteExisting: true,
              backupExistingTargets: "temporary-rollback",
              replaceFlagProvided: false,
              results: [
                {
                  name: "tdd",
                  repo: "https://github.com/mattpocock/skills.git",
                  target: resolve(targetDir, "tdd"),
                  status:
                    scenario.status === "committed-cleanup-incomplete"
                      ? "replaced"
                      : "failed",
                  phase: "commit",
                  sourceUsed: "stable",
                  sourceRevision: "4222b15cc0e101bfe3489f1cebc0e5bfb4d1bddb",
                  stableSet: "2026-11-11.1",
                  fallbackReason: null,
                  ...(scenario.status === "committed-cleanup-incomplete"
                    ? { replacedExisting: true }
                    : { error: "interrupted" }),
                },
              ],
              transaction: {
                status: scenario.status,
                rolledBack: false,
                rollbackErrors: scenario.rollbackErrors,
                rollbackPath: scenario.rollbackPath,
                retainedPaths: scenario.retainedPaths,
                ...(scenario.retainedEvidenceId === undefined
                  ? {}
                  : { retained_evidence_id: scenario.retainedEvidenceId }),
              },
            }),
            code: 1,
          };
        },
      });
      const service = createCompositeOnboardService({
        agents: agents(),
        scope: "all",
        projectRoot,
        agentDirectory,
        globalSkillsDirectory,
        kitBundledSkillsRoot: resolve(agentDirectory, "kit-bundled-skills"),
        mcpConfigPath: mcpPath,
        identity,
        onboardProfileId: "omp-p0-standard-v1",
        route: "auto",
        runtime,
        files,
        now: () => now,
        operationId: () => "composite-operation",
        process: {
          async exec() {
            return { stdout: "", stderr: "", code: 0, killed: false };
          },
        },
      });
      const plan = await service.plan({});
      const approvals = emptyApprovalSet();
      approvals["managed-files"] = true;
      const applied = await service.apply(plan, approvals);

      expect(applied.kind).toBe("partial");
      expect(applied.reloadRequired).toBe(true);
      expect(applied.participants.skills.status).toBe("failed");
      expect(applied.participants.skills.detail).toMatch(scenario.expectDetail);
      expect(applied.participants.skills.detail).not.toMatch(
        scenario.forbidDetail,
      );
      // Out-of-scope / private vault paths are never leaked into residuals or detail.
      expect(applied.participants.skills.detail).not.toContain("vault");
      expect(applied.participants.skills.detail).not.toContain(
        "unrelated-tmp-dir",
      );
      expect(applied.residuals.join("\n")).not.toContain("vault");
      expect(applied.residuals.join("\n")).not.toContain("unrelated-tmp-dir");
      expect(applied.residuals).toContain("<redacted-retained-path>");
      // Protocol temp source workspaces and skill-root artifacts are disclosed for manual cleanup.
      for (const expectedPath of scenario.expectedDisclosed) {
        expect(applied.residuals).toContain(expectedPath);
        expect(applied.participants.skills.detail).toContain(expectedPath);
      }
      if (scenario.retainedEvidenceId !== undefined) {
        expect(applied.participants.skills.detail).toContain(
          `retained_evidence_id=${scenario.retainedEvidenceId}`,
        );
      }
    }
  });

  it("Scenario: composite 通过真实 Python 适配层在写前缺 PyYAML 时阻断且零落盘零移动", async () => {
    const root = await mkdtemp(join(tmpdir(), "sbtd-p0-preflight-"));
    tempRoots.push(root);
    const localProjectRoot = join(root, "project");
    const localAgentDir = join(root, "agent");
    const localGlobalSkillsDir = join(root, "skills");
    const localKitSkillsDir = join(root, "kit");
    const leftoverDir = join(localGlobalSkillsDir, "gherkin-bdd");
    const agentsFile = join(localProjectRoot, "AGENTS.md");
    const mcpPath = join(localAgentDir, "mcp.json");
    await mkdir(localProjectRoot, { recursive: true });
    await mkdir(localAgentDir, { recursive: true });
    await mkdir(leftoverDir, { recursive: true });
    await mkdir(join(localKitSkillsDir, "gherkin-bdd"), { recursive: true });
    await writeFile(agentsFile, "# Original user AGENTS\n", "utf8");
    await writeFile(join(leftoverDir, "SKILL.md"), "same\n", "utf8");
    await writeFile(
      join(localKitSkillsDir, "gherkin-bdd", "SKILL.md"),
      "same\n",
      "utf8",
    );
    await writeFile(mcpPath, JSON.stringify({ mcpServers: {} }), "utf8");

    const realFiles = createNodeFileAdapter();
    let agentsApplyCalls = 0;
    const baseAgents = agents();
    const trackedAgents: OnboardService = {
      ...baseAgents,
      async apply(plan, approved) {
        agentsApplyCalls += 1;
        return baseAgents.apply(plan, approved);
      },
    };
    const invokedCommands: string[][] = [];
    const runtimeRoot = resolve(
      "upstream/vendor/sbtd-workflow-kit-upstream/sbtd-workflow-onboard",
    );
    const runtimeScriptSha256 =
      "aea510c50475cfd68d0b79acd5203b9f072ed3d552e348b69723366c6aea797a";
    const runtime = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process: {
        async exec(command, args) {
          invokedCommands.push([command, ...args]);
          if (args[0] === "-I" && args[1] === "-B" && args[2] === "-c") {
            return {
              stdout: JSON.stringify({ missingPackages: ["PyYAML"] }),
              stderr: "",
              code: 0,
              killed: false,
            };
          }
          if (
            args[0] === "-I" &&
            args[1] === "-B" &&
            args[3] === "check-agent-cli"
          ) {
            return {
              stdout: JSON.stringify({
                mode: "check-agent-cli",
                platform: "oh-my-pi",
                label: "Oh My Pi",
                command: "omp",
                path: "/bin/omp",
                version: "19.1.0",
                installed: true,
                npmPackage: "@oh-my-pi/pi-coding-agent",
                installCommand: "npm install -g @oh-my-pi/pi-coding-agent",
                verifyCommand: "omp --version",
                advice: "verified",
              }),
              stderr: "",
              code: 0,
              killed: false,
            };
          }
          throw new Error("onboard.py install-external-skills must not run");
        },
      },
    });
    const service = createCompositeOnboardService({
      agents: trackedAgents,
      scope: "all",
      projectRoot: localProjectRoot,
      agentDirectory: localAgentDir,
      globalSkillsDirectory: localGlobalSkillsDir,
      kitBundledSkillsRoot: localKitSkillsDir,
      mcpConfigPath: mcpPath,
      identity,
      onboardProfileId: "omp-p0-standard-v1",
      route: "auto",
      runtime,
      files: realFiles,
      now: () => now,
      operationId: () => "composite-operation",
      process: {
        async exec() {
          return { stdout: "", stderr: "", code: 0, killed: false };
        },
      },
    });
    const plan = await service.plan({ mcpSelections: ["playwright"] });
    const approvals = emptyApprovalSet();
    approvals["managed-files"] = true;
    approvals["mcp-config"] = true;
    const applied = await service.apply(plan, approvals);

    expect(applied.kind).toBe("blocked");
    expect(applied.reloadRequired).toBe(false);
    expect(applied.participants.skills.status).toBe("blocked");
    expect(applied.participants.skills.detail).toContain(
      "MISSING_DEPENDENCIES",
    );
    expect(applied.participants.skills.detail).toContain("PyYAML");
    expect(applied.residuals).toEqual([]);
    // Zero writes / zero moves before preflight passes:
    expect(agentsApplyCalls).toBe(0);
    expect(await realFiles.readText(agentsFile)).toBe(
      "# Original user AGENTS\n",
    );
    expect(await realFiles.exists(join(leftoverDir, "SKILL.md"))).toBe(true);
    expect(
      await realFiles.exists(join(localAgentDir, "kpi", "certified-cleanup")),
    ).toBe(false);
    expect(
      await realFiles.exists(
        join(localAgentDir, "kpi", "composite", `${plan.digest}.json`),
      ),
    ).toBe(false);
    expect(await realFiles.readText(mcpPath)).toBe(
      JSON.stringify({ mcpServers: {} }),
    );
    expect(applied.operationRecordPath).toBeUndefined();
    expect(
      invokedCommands.filter(
        (args) => args[1] === "-I" && args[2] === "-B" && args[3] === "-c",
      ),
    ).toHaveLength(1);
    expect(
      invokedCommands.some((args) => args.includes("install-external-skills")),
    ).toBe(false);
  });

  it("Scenario: Python 运行时不可用时全局 Apply 在写前直接 blocked 且零写入零移动", async () => {
    const root = await mkdtemp(join(tmpdir(), "sbtd-p0-no-runtime-"));
    tempRoots.push(root);
    const localProjectRoot = join(root, "project");
    const localAgentDir = join(root, "agent");
    const localGlobalSkillsDir = join(root, "skills");
    const localKitSkillsDir = join(root, "kit");
    const leftoverDir = join(localGlobalSkillsDir, "gherkin-bdd");
    const agentsFile = join(localProjectRoot, "AGENTS.md");
    const mcpPath = join(localAgentDir, "mcp.json");
    await mkdir(localProjectRoot, { recursive: true });
    await mkdir(localAgentDir, { recursive: true });
    await mkdir(leftoverDir, { recursive: true });
    await mkdir(join(localKitSkillsDir, "gherkin-bdd"), { recursive: true });
    await writeFile(agentsFile, "# Original user AGENTS\n", "utf8");
    await writeFile(join(leftoverDir, "SKILL.md"), "same\n", "utf8");
    await writeFile(
      join(localKitSkillsDir, "gherkin-bdd", "SKILL.md"),
      "same\n",
      "utf8",
    );
    await writeFile(mcpPath, JSON.stringify({ mcpServers: {} }), "utf8");

    const realFiles = createNodeFileAdapter();
    let agentsApplyCalls = 0;
    const baseAgents = agents();
    const trackedAgents: OnboardService = {
      ...baseAgents,
      async apply(plan, approved) {
        agentsApplyCalls += 1;
        return baseAgents.apply(plan, approved);
      },
    };
    const service = createCompositeOnboardService({
      agents: trackedAgents,
      scope: "all",
      projectRoot: localProjectRoot,
      agentDirectory: localAgentDir,
      globalSkillsDirectory: localGlobalSkillsDir,
      kitBundledSkillsRoot: localKitSkillsDir,
      mcpConfigPath: mcpPath,
      identity,
      onboardProfileId: "omp-p0-standard-v1",
      route: "auto",
      runtime: undefined,
      files: realFiles,
      now: () => now,
      operationId: () => "composite-operation",
      process: {
        async exec() {
          return { stdout: "", stderr: "", code: 0, killed: false };
        },
      },
    });
    const plan = await service.plan({ mcpSelections: ["playwright"] });
    const approvals = emptyApprovalSet();
    approvals["managed-files"] = true;
    approvals["mcp-config"] = true;
    const applied = await service.apply(plan, approvals);

    expect(applied.kind).toBe("blocked");
    expect(applied.reloadRequired).toBe(false);
    expect(applied.participants.skills.status).toBe("blocked");
    expect(applied.participants.skills.detail).toContain("RUNTIME_UNAVAILABLE");
    expect(applied.residuals).toEqual([]);
    expect(applied.operationRecordPath).toBeUndefined();
    expect(agentsApplyCalls).toBe(0);
    expect(await realFiles.readText(agentsFile)).toBe(
      "# Original user AGENTS\n",
    );
    expect(await realFiles.exists(join(leftoverDir, "SKILL.md"))).toBe(true);
    expect(
      await realFiles.exists(join(localAgentDir, "kpi", "certified-cleanup")),
    ).toBe(false);
    expect(
      await realFiles.exists(
        join(localAgentDir, "kpi", "composite", `${plan.digest}.json`),
      ),
    ).toBe(false);
    expect(await realFiles.readText(mcpPath)).toBe(
      JSON.stringify({ mcpServers: {} }),
    );
  });

  it("Scenario: 正常全局 Apply 仅执行一次写前 -I -B 预检，写 AGENTS 后不再重跑预检", async () => {
    const root = await mkdtemp(join(tmpdir(), "sbtd-p0-single-preflight-"));
    tempRoots.push(root);
    const localProjectRoot = join(root, "project");
    const localAgentDir = join(root, "agent");
    const localGlobalSkillsDir = join(root, "skills");
    const localKitSkillsDir = join(root, "kit");
    const mcpPath = join(localAgentDir, "mcp.json");
    await mkdir(localProjectRoot, { recursive: true });
    await mkdir(localAgentDir, { recursive: true });
    await mkdir(localGlobalSkillsDir, { recursive: true });
    await mkdir(join(localKitSkillsDir, "gherkin-bdd"), { recursive: true });
    await writeFile(
      join(localKitSkillsDir, "gherkin-bdd", "SKILL.md"),
      "same\n",
      "utf8",
    );
    await writeFile(mcpPath, JSON.stringify({ mcpServers: {} }), "utf8");

    const realFiles = createNodeFileAdapter();
    const events: string[] = [];
    const baseAgents = agents();
    const trackedAgents: OnboardService = {
      ...baseAgents,
      async apply(plan, approved) {
        events.push("agents-apply");
        return baseAgents.apply(plan, approved);
      },
    };
    const runtimeRoot = resolve(
      "upstream/vendor/sbtd-workflow-kit-upstream/sbtd-workflow-onboard",
    );
    const runtimeScriptSha256 =
      "aea510c50475cfd68d0b79acd5203b9f072ed3d552e348b69723366c6aea797a";
    const runtime = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process: {
        async exec(_command, args) {
          if (
            args[0] === "-I" &&
            args[1] === "-B" &&
            args[2] === "-c" &&
            args.length === 4
          ) {
            events.push("python-preflight");
            return {
              stdout: JSON.stringify({ missingPackages: [] }),
              stderr: "",
              code: 0,
              killed: false,
            };
          }
          if (
            args[0] === "-I" &&
            args[1] === "-B" &&
            args[3] === "check-agent-cli"
          ) {
            return {
              stdout: JSON.stringify({
                mode: "check-agent-cli",
                platform: "oh-my-pi",
                label: "Oh My Pi",
                command: "omp",
                path: "/bin/omp",
                version: "19.1.0",
                installed: true,
                npmPackage: "@oh-my-pi/pi-coding-agent",
                installCommand: "npm install -g @oh-my-pi/pi-coding-agent",
                verifyCommand: "omp --version",
                advice: "verified",
              }),
              stderr: "",
              code: 0,
              killed: false,
            };
          }
          if (
            args[0] === "-I" &&
            args[1] === "-B" &&
            args[2] === "-c" &&
            args[5] === "install-external-skills"
          ) {
            events.push("install-external-skills");
            return {
              stdout: JSON.stringify({
                mode: "install-external-skills",
                scope: "global",
                requestedSource: "auto",
                targetDir: localGlobalSkillsDir,
                forceOverwriteExisting: true,
                backupExistingTargets: "temporary-rollback",
                replaceFlagProvided: false,
                results: [],
                transaction: {
                  status: "committed",
                  rolledBack: false,
                  rollbackErrors: [],
                  rollbackPath: null,
                },
              }),
              stderr: "",
              code: 0,
              killed: false,
            };
          }
          throw new Error(`unexpected command: ${args.join(" ")}`);
        },
      },
    });
    const service = createCompositeOnboardService({
      agents: trackedAgents,
      scope: "all",
      projectRoot: localProjectRoot,
      agentDirectory: localAgentDir,
      globalSkillsDirectory: localGlobalSkillsDir,
      kitBundledSkillsRoot: localKitSkillsDir,
      mcpConfigPath: mcpPath,
      identity,
      onboardProfileId: "omp-p0-standard-v1",
      route: "auto",
      runtime,
      files: realFiles,
      now: () => now,
      operationId: () => "composite-operation",
      process: {
        async exec() {
          return { stdout: "", stderr: "", code: 0, killed: false };
        },
      },
    });
    const plan = await service.plan({ mcpSelections: ["playwright"] });
    const approvals = emptyApprovalSet();
    approvals["managed-files"] = true;
    approvals["mcp-config"] = true;
    const applied = await service.apply(plan, approvals);

    expect(applied.kind).toBe("applied");
    expect(applied.operationRecordPath).toBe(
      join(localAgentDir, "kpi", "composite", `${plan.digest}.json`),
    );
    // Exactly one preflight before agents-apply, and zero second preflights afterwards.
    expect(events).toEqual([
      "python-preflight",
      "agents-apply",
      "install-external-skills",
    ]);
  });

  it("Scenario: 下游 adapter 通过合法单次预检后在执行期失败时中止后续 MCP 与操作记录写入", async () => {
    const root = await mkdtemp(join(tmpdir(), "sbtd-p0-downstream-fail-"));
    tempRoots.push(root);
    const localProjectRoot = join(root, "project");
    const localAgentDir = join(root, "agent");
    const localGlobalSkillsDir = join(root, "skills");
    const localKitSkillsDir = join(root, "kit");
    const mcpPath = join(localAgentDir, "mcp.json");
    await mkdir(localProjectRoot, { recursive: true });
    await mkdir(localAgentDir, { recursive: true });
    await mkdir(localGlobalSkillsDir, { recursive: true });
    await mkdir(join(localKitSkillsDir, "gherkin-bdd"), { recursive: true });
    await writeFile(
      join(localKitSkillsDir, "gherkin-bdd", "SKILL.md"),
      "same\n",
      "utf8",
    );
    await writeFile(mcpPath, JSON.stringify({ mcpServers: {} }), "utf8");

    const realFiles = createNodeFileAdapter();
    const events: string[] = [];
    const runtime = await createCanonicalOnboardRuntime({
      runtimeRoot,
      runtimeScriptSha256,
      process: {
        async exec(_command, args) {
          if (
            args[0] === "-I" &&
            args[1] === "-B" &&
            args[2] === "-c" &&
            args.length === 4
          ) {
            events.push("python-preflight");
            return {
              stdout: JSON.stringify({ missingPackages: [] }),
              stderr: "",
              code: 0,
              killed: false,
            };
          }
          if (
            args[0] === "-I" &&
            args[1] === "-B" &&
            args[3] === "check-agent-cli"
          ) {
            return {
              stdout: JSON.stringify({
                mode: "check-agent-cli",
                platform: "oh-my-pi",
                label: "Oh My Pi",
                command: "omp",
                path: "/bin/omp",
                version: "19.1.0",
                installed: true,
                npmPackage: "@oh-my-pi/pi-coding-agent",
                installCommand: "npm install -g @oh-my-pi/pi-coding-agent",
                verifyCommand: "omp --version",
                advice: "verified",
              }),
              stderr: "",
              code: 0,
              killed: false,
            };
          }
          if (
            args[0] === "-I" &&
            args[1] === "-B" &&
            args[2] === "-c" &&
            args[5] === "install-external-skills"
          ) {
            events.push("install-external-skills-fail");
            return {
              stdout: "",
              stderr: "simulated runtime failure",
              code: 2,
              killed: false,
            };
          }
          throw new Error(`unexpected command: ${args.join(" ")}`);
        },
      },
    });
    const service = createCompositeOnboardService({
      agents: agents(),
      scope: "all",
      projectRoot: localProjectRoot,
      agentDirectory: localAgentDir,
      globalSkillsDirectory: localGlobalSkillsDir,
      kitBundledSkillsRoot: localKitSkillsDir,
      mcpConfigPath: mcpPath,
      identity,
      onboardProfileId: "omp-p0-standard-v1",
      route: "auto",
      runtime,
      files: realFiles,
      now: () => now,
      operationId: () => "composite-operation",
      process: {
        async exec() {
          return { stdout: "", stderr: "", code: 0, killed: false };
        },
      },
    });
    const plan = await service.plan({ mcpSelections: ["playwright"] });
    const approvals = emptyApprovalSet();
    approvals["managed-files"] = true;
    approvals["mcp-config"] = true;
    const applied = await service.apply(plan, approvals);

    expect(applied.kind).toBe("partial");
    expect(applied.participants.skills.status).toBe("failed");
    expect(applied.participants.skills.detail).toContain("PROCESS_FAILED");
    expect(applied.participants.mcp.status).toBe("blocked");
    expect(applied.operationRecordPath).toBeUndefined();
    expect(events).toEqual([
      "python-preflight",
      "install-external-skills-fail",
    ]);
    expect(await realFiles.readText(mcpPath)).toBe(
      JSON.stringify({ mcpServers: {} }),
    );
    expect(
      await realFiles.exists(
        join(localAgentDir, "kpi", "composite", `${plan.digest}.json`),
      ),
    ).toBe(false);
  });

  it("Scenario: adapter 缺少 preflightDependencies 或返回缺失/伪造/跨实例/跨 cwd token 时在首写前 blocked 且零写入", async () => {
    const cliResult = {
      mode: "check-agent-cli" as const,
      platform: "oh-my-pi" as const,
      label: "Oh My Pi" as const,
      command: "omp" as const,
      path: "/bin/omp",
      version: "19.1.0",
      installed: true,
      npmPackage: "@oh-my-pi/pi-coding-agent" as const,
      installCommand: "npm install -g @oh-my-pi/pi-coding-agent",
      verifyCommand: "omp --version" as const,
      advice: "verified",
    };
    const foreignRuntime = await createVerifiedTestRuntime({});

    for (const scenario of [
      {
        label: "missing-preflight-method",
        expectedCode: "PREFLIGHT_UNAVAILABLE",
        makeRuntime: async () =>
          ({
            async run(operation: { readonly kind: string }) {
              if (operation.kind === "check-omp-cli") return cliResult;
              throw new Error("install must never run");
            },
          }) as unknown as CanonicalOnboardRuntime,
      },
      {
        label: "ok-without-token",
        expectedCode: "PREFLIGHT_TOKEN_INVALID",
        makeRuntime: async (): Promise<CanonicalOnboardRuntime> => ({
          async preflightDependencies() {
            return { ok: true, missingPackages: [], detail: "" };
          },
          async run(operation) {
            if (operation.kind === "check-omp-cli") return cliResult;
            throw new Error("install must never run");
          },
        }),
      },
      {
        label: "forged-plain-token",
        expectedCode: "PREFLIGHT_TOKEN_INVALID",
        makeRuntime: async (
          localProjectRoot: string,
        ): Promise<CanonicalOnboardRuntime> => ({
          async preflightDependencies() {
            return {
              ok: true,
              missingPackages: [],
              detail: "",
              preflightToken: {
                kind: "verified-python-preflight",
                cwd: resolve(localProjectRoot),
              },
            };
          },
          async run(operation) {
            if (operation.kind === "check-omp-cli") return cliResult;
            throw new Error("install must never run");
          },
        }),
      },
      {
        label: "cross-instance-token",
        expectedCode: "PREFLIGHT_TOKEN_INVALID",
        makeRuntime: async (
          localProjectRoot: string,
        ): Promise<CanonicalOnboardRuntime> => {
          const foreignPreflight =
            await foreignRuntime.preflightDependencies(localProjectRoot);
          return {
            async preflightDependencies() {
              return {
                ok: true,
                missingPackages: [],
                detail: "",
                preflightToken: foreignPreflight.preflightToken,
              };
            },
            async run(operation) {
              if (operation.kind === "check-omp-cli") return cliResult;
              throw new Error("install must never run");
            },
          };
        },
      },
      {
        label: "cross-cwd-token",
        expectedCode: "PREFLIGHT_TOKEN_INVALID",
        makeRuntime: async (
          localProjectRoot: string,
        ): Promise<CanonicalOnboardRuntime> => {
          const otherCwd = resolve(localProjectRoot, "..", "other-project");
          const realRuntime = await createVerifiedTestRuntime({});
          const wrongCwdPreflight =
            await realRuntime.preflightDependencies(otherCwd);
          return {
            async preflightDependencies() {
              return {
                ok: true,
                missingPackages: [],
                detail: "",
                preflightToken: wrongCwdPreflight.preflightToken,
              };
            },
            async run(operation) {
              if (operation.kind === "check-omp-cli") return cliResult;
              throw new Error("install must never run");
            },
          };
        },
      },
    ]) {
      const root = await mkdtemp(join(tmpdir(), `sbtd-p0-${scenario.label}-`));
      tempRoots.push(root);
      const localProjectRoot = join(root, "project");
      const localAgentDir = join(root, "agent");
      const localGlobalSkillsDir = join(root, "skills");
      const localKitSkillsDir = join(root, "kit");
      const leftoverDir = join(localGlobalSkillsDir, "gherkin-bdd");
      const agentsFile = join(localProjectRoot, "AGENTS.md");
      const mcpPath = join(localAgentDir, "mcp.json");
      await mkdir(localProjectRoot, { recursive: true });
      await mkdir(localAgentDir, { recursive: true });
      await mkdir(leftoverDir, { recursive: true });
      await mkdir(join(localKitSkillsDir, "gherkin-bdd"), { recursive: true });
      await writeFile(agentsFile, "# Original user AGENTS\n", "utf8");
      await writeFile(join(leftoverDir, "SKILL.md"), "same\n", "utf8");
      await writeFile(
        join(localKitSkillsDir, "gherkin-bdd", "SKILL.md"),
        "same\n",
        "utf8",
      );
      await writeFile(mcpPath, JSON.stringify({ mcpServers: {} }), "utf8");

      const realFiles = createNodeFileAdapter();
      let agentsApplyCalls = 0;
      const baseAgents = agents();
      const trackedAgents: OnboardService = {
        ...baseAgents,
        async apply(plan, approved) {
          agentsApplyCalls += 1;
          return baseAgents.apply(plan, approved);
        },
      };
      const runtime = await scenario.makeRuntime(localProjectRoot);
      const service = createCompositeOnboardService({
        agents: trackedAgents,
        scope: "all",
        projectRoot: localProjectRoot,
        agentDirectory: localAgentDir,
        globalSkillsDirectory: localGlobalSkillsDir,
        kitBundledSkillsRoot: localKitSkillsDir,
        mcpConfigPath: mcpPath,
        identity,
        onboardProfileId: "omp-p0-standard-v1",
        route: "auto",
        runtime,
        files: realFiles,
        now: () => now,
        operationId: () => "composite-operation",
        process: {
          async exec() {
            return { stdout: "", stderr: "", code: 0, killed: false };
          },
        },
      });
      const plan = await service.plan({ mcpSelections: ["playwright"] });
      const approvals = emptyApprovalSet();
      approvals["managed-files"] = true;
      approvals["mcp-config"] = true;
      const applied = await service.apply(plan, approvals);

      expect(applied.kind, scenario.label).toBe("blocked");
      expect(applied.reloadRequired, scenario.label).toBe(false);
      expect(applied.participants.skills.status, scenario.label).toBe(
        "blocked",
      );
      expect(applied.participants.skills.detail, scenario.label).toContain(
        scenario.expectedCode,
      );
      expect(applied.residuals, scenario.label).toEqual([]);
      expect(applied.operationRecordPath, scenario.label).toBeUndefined();
      expect(agentsApplyCalls, scenario.label).toBe(0);
      expect(await realFiles.readText(agentsFile), scenario.label).toBe(
        "# Original user AGENTS\n",
      );
      expect(
        await realFiles.exists(join(leftoverDir, "SKILL.md")),
        scenario.label,
      ).toBe(true);
      expect(
        await realFiles.exists(join(localAgentDir, "kpi", "certified-cleanup")),
        scenario.label,
      ).toBe(false);
      expect(
        await realFiles.exists(
          join(localAgentDir, "kpi", "composite", `${plan.digest}.json`),
        ),
        scenario.label,
      ).toBe(false);
      expect(await realFiles.readText(mcpPath), scenario.label).toBe(
        JSON.stringify({ mcpServers: {} }),
      );
    }
  });

  it("Scenario: certified cleanup 移走原 TMPDIR 后，实际安装子进程退回后备临时根产生的 retainedPaths 仍被准确展示且私有 vault 不泄露", async () => {
    const execFileAsync = promisify(execFile);
    const root = await mkdtemp(join(tmpdir(), "sbtd-p0-tmpdir-evicted-"));
    tempRoots.push(root);
    const localProjectRoot = join(root, "project");
    const localAgentDir = join(root, "agent");
    const localGlobalSkillsDir = join(root, "skills");
    const localKitSkillsDir = join(root, "kit");
    const fallbackTmpRoot = join(root, "fallback-tmp");
    const fakeRuntimeRoot = join(root, "fake-runtime");
    const fakeScriptsDir = join(fakeRuntimeRoot, "scripts");
    const fakeScriptPath = join(fakeScriptsDir, "onboard.py");
    const leftoverDir = join(localGlobalSkillsDir, "gherkin-bdd");
    const mcpPath = join(localAgentDir, "mcp.json");
    const evidenceId = "c0ffee1234567890abcdef12";
    const privateVaultPath = "/Users/private-owner/.sbtd/vault/secret-backup";

    await mkdir(localProjectRoot, { recursive: true });
    await mkdir(localAgentDir, { recursive: true });
    await mkdir(leftoverDir, { recursive: true });
    await mkdir(join(localKitSkillsDir, "gherkin-bdd"), { recursive: true });
    await mkdir(fallbackTmpRoot, { recursive: true });
    await mkdir(fakeScriptsDir, { recursive: true });
    await writeFile(join(leftoverDir, "SKILL.md"), "same\n", "utf8");
    await writeFile(
      join(localKitSkillsDir, "gherkin-bdd", "SKILL.md"),
      "same\n",
      "utf8",
    );
    await writeFile(mcpPath, JSON.stringify({ mcpServers: {} }), "utf8");

    // Synthetic onboard.py executed by real Python:
    // - check-agent-cli returns valid OMP CLI info
    // - install-external-skills creates a real sbtd-onboard-external-sources-*
    //   directory via tempfile.mkdtemp (falling back from the evicted TMPDIR
    //   to TEMP=fallbackTmpRoot) and exits 1 with committed-cleanup-incomplete.
    const scriptSource = `import json, sys, tempfile
args = sys.argv[1:]
if args and args[0] == "check-agent-cli":
    sys.stdout.write(json.dumps({
        "mode": "check-agent-cli",
        "platform": "oh-my-pi",
        "label": "Oh My Pi",
        "command": "omp",
        "path": "/bin/omp",
        "version": "19.1.0",
        "installed": True,
        "npmPackage": "@oh-my-pi/pi-coding-agent",
        "installCommand": "npm install -g @oh-my-pi/pi-coding-agent",
        "verifyCommand": "omp --version",
        "advice": "verified",
    }))
    sys.exit(0)
target_dir = args[args.index("--global-skills-dir") + 1]
ws = tempfile.mkdtemp(prefix="sbtd-onboard-external-sources-")
payload = {
    "mode": "install-external-skills",
    "scope": "global",
    "requestedSource": "auto",
    "targetDir": target_dir,
    "forceOverwriteExisting": True,
    "backupExistingTargets": "temporary-rollback",
    "replaceFlagProvided": False,
    "results": [
        {
            "name": "tdd",
            "repo": "https://github.com/mattpocock/skills.git",
            "target": target_dir + "/tdd",
            "status": "replaced",
            "phase": "commit",
            "replacedExisting": True,
            "sourceUsed": "stable",
            "sourceRevision": "4222b15cc0e101bfe3489f1cebc0e5bfb4d1bddb",
            "stableSet": "2026-11-11.1",
            "fallbackReason": None,
        }
    ],
    "transaction": {
        "status": "committed-cleanup-incomplete",
        "rolledBack": False,
        "rollbackErrors": [],
        "rollbackPath": None,
        "retainedPaths": [ws, "${privateVaultPath}"],
        "retained_evidence_id": "${evidenceId}",
    },
}
sys.stdout.write(json.dumps(payload))
sys.exit(1)
`;
    await writeFile(fakeScriptPath, scriptSource, "utf8");
    const fakeScriptSha256 = createHash("sha256")
      .update(scriptSource)
      .digest("hex");

    // TMPDIR points directly at the certified leftover directory that
    // applyCertifiedLeftoverCleanup will move away before install runs!
    // TEMP points to fallbackTmpRoot, which is NOT in host process.env.
    const childEnv = {
      ...process.env,
      TMPDIR: leftoverDir,
      TEMP: fallbackTmpRoot,
      TMP: fallbackTmpRoot,
    };
    const runtime = await createCanonicalOnboardRuntime({
      runtimeRoot: fakeRuntimeRoot,
      runtimeScriptSha256: fakeScriptSha256,
      process: {
        async exec(command, args, options) {
          const isPreflight =
            args[0] === "-I" &&
            args[1] === "-B" &&
            args[2] === "-c" &&
            args.length === 4;
          try {
            const out = await execFileAsync(command, [...args], {
              cwd: options.cwd,
              timeout: options.timeout,
              env: childEnv,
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
      },
    });

    const realFiles = createNodeFileAdapter();
    const service = createCompositeOnboardService({
      agents: agents(),
      scope: "all",
      projectRoot: localProjectRoot,
      agentDirectory: localAgentDir,
      globalSkillsDirectory: localGlobalSkillsDir,
      kitBundledSkillsRoot: localKitSkillsDir,
      mcpConfigPath: mcpPath,
      identity,
      onboardProfileId: "omp-p0-standard-v1",
      route: "auto",
      runtime,
      files: realFiles,
      now: () => now,
      operationId: () => "composite-operation",
      process: {
        async exec() {
          return { stdout: "", stderr: "", code: 0, killed: false };
        },
      },
    });

    const plan = await service.plan({ mcpSelections: [] });
    const approvals = emptyApprovalSet();
    approvals["managed-files"] = true;
    const applied = await service.apply(plan, approvals);

    // Certified cleanup moved leftoverDir (original TMPDIR) away.
    expect(applied.participants.certifiedCleanup.status).toBe("applied");
    expect(await realFiles.exists(leftoverDir)).toBe(false);

    // Install subprocess fell back to fallbackTmpRoot and reported it from
    // `finally: tempfile.tempdir`; composite report discloses the real fallback
    // workspace while redacting the private vault path.
    expect(applied.kind).toBe("partial");
    expect(applied.participants.skills.status).toBe("failed");
    expect(applied.retainedEvidenceId).toBe(evidenceId);
    const realFallbackRoot = await realpath(fallbackTmpRoot);
    const disclosedWorkspace = applied.residuals.find((entry) =>
      entry.includes("sbtd-onboard-external-sources-"),
    );
    expect(disclosedWorkspace).toBeDefined();
    expect(await realpath(disclosedWorkspace as string)).toContain(
      realFallbackRoot,
    );
    expect(applied.participants.skills.detail).toContain(
      disclosedWorkspace as string,
    );
    expect(applied.participants.skills.detail).not.toContain(privateVaultPath);
    expect(applied.residuals.join("\n")).not.toContain(privateVaultPath);
  });
});
