import { execFile } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";
import {
  inspectLanguageToolingReadOnly,
  renderLanguageToolingDoctorBlock,
} from "../src/environment/language-tooling.ts";

const execFileAsync = promisify(execFile);

describe("Feature: /sbtd doctor read-only languageTooling summary", () => {
  const roots: string[] = [];
  afterEach(async () => {
    await Promise.all(
      roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
    );
  });

  it("Scenario: 仅只读检测项目语言与固定 ~/.omp/agent/{config.yml,lsp.yml}，绝不写入配置或安装 LSP", async () => {
    const root = await mkdtemp(join(tmpdir(), "sbtd-lang-tooling-"));
    roots.push(root);
    const home = join(root, "home");
    const project = join(root, "project");
    await mkdir(home, { recursive: true });
    await mkdir(join(project, "src"), { recursive: true });
    await writeFile(join(project, "package.json"), "{}\n", "utf8");
    await writeFile(join(project, "tsconfig.json"), "{}\n", "utf8");
    await writeFile(join(project, "src/index.ts"), "export const x = 1;\n");
    await writeFile(join(project, "src/script.py"), "print(1)\n");
    await writeFile(join(project, "src/model.jl"), "println(1)\n");

    const summary = await inspectLanguageToolingReadOnly({
      projectRoot: project,
      homedir: home,
      env: { PATH: "" },
      resolveBinary: async (command) =>
        command === "typescript-language-server"
          ? "/usr/local/bin/typescript-language-server"
          : null,
    });

    expect(summary.mode).toBe("read-only");
    expect(summary.configPath).toBe(join(home, ".omp", "agent", "config.yml"));
    expect(summary.lspConfigPath).toBe(join(home, ".omp", "agent", "lsp.yml"));
    expect(summary.astGrep.status).toBe("not-configured");
    expect(summary.lspConfigStatus).toBe("absent");
    expect(summary.detectedLanguages.map((lang) => lang.language)).toEqual([
      "python",
      "typescript",
      "julia",
    ]);
    expect(
      summary.detectedLanguages.find((lang) => lang.language === "typescript"),
    ).toMatchObject({ status: "ready", ready: true });
    expect(
      summary.detectedLanguages.find((lang) => lang.language === "python"),
    ).toMatchObject({ status: "missing-server", ready: false });
    expect(
      summary.detectedLanguages.find((lang) => lang.language === "julia"),
    ).toMatchObject({
      status: "custom-lsp-required",
      customConfigured: false,
      ready: false,
    });
    expect(summary.recommendations.join("\n")).toContain("pyright");
    expect(summary.recommendations.join("\n")).toContain(
      "julia-languageserver",
    );
    expect(summary.recommendations.join("\n")).toContain(
      "astGrep.enabled: true",
    );

    // Strictly read-only: home/.omp must NOT have been created.
    expect(await readdir(home)).toEqual([]);

    const rendered = renderLanguageToolingDoctorBlock(summary);
    expect(rendered).toContain("Language Tooling (read-only):");
    expect(rendered).toContain("detectedLanguages: python, typescript, julia");
    expect(rendered).toContain("astGrep: status=not-configured");
    expect(rendered).toContain("TypeScript (typescript): status=ready");
    expect(rendered).toContain("Python (python): status=missing-server");
    expect(rendered).toContain("Julia (julia): status=custom-lsp-required");
  });

  it("Scenario: 正确解析 ~/.omp/agent/config.yml 的 astGrep.enabled 与 lsp.yml 自定义服务器", async () => {
    const root = await mkdtemp(join(tmpdir(), "sbtd-lang-tooling-cfg-"));
    roots.push(root);
    const home = join(root, "home");
    const project = join(root, "project");
    await mkdir(join(home, ".omp", "agent"), { recursive: true });
    await mkdir(project, { recursive: true });
    await writeFile(join(project, "analysis.jl"), "x = 1\n", "utf8");
    await writeFile(
      join(home, ".omp", "agent", "config.yml"),
      "astGrep:\n  enabled: true\n",
      "utf8",
    );
    await writeFile(
      join(home, ".omp", "agent", "lsp.yml"),
      [
        "servers:",
        "  julia-languageserver:",
        "    command: julia",
        '    fileTypes: [".jl"]',
      ].join("\n"),
      "utf8",
    );

    const summary = await inspectLanguageToolingReadOnly({
      projectRoot: project,
      homedir: home,
      env: { PATH: "" },
    });

    expect(summary.astGrep.status).toBe("enabled");
    expect(summary.lspConfigStatus).toBe("present");
    expect(summary.detectedLanguages).toMatchObject([
      {
        language: "julia",
        customConfigured: true,
        ready: true,
        status: "ready",
      },
    ]);
    expect(summary.recommendations).toEqual([]);
  });

  it("Scenario: 损坏的 config.yml 与禁用的 lsp.yml 服务器均失败关闭", async () => {
    const root = await mkdtemp(join(tmpdir(), "sbtd-lang-tooling-bad-"));
    roots.push(root);
    const home = join(root, "home");
    const project = join(root, "project");
    await mkdir(join(home, ".omp", "agent"), { recursive: true });
    await mkdir(project, { recursive: true });
    await writeFile(join(project, "main.jl"), "x = 1\n", "utf8");
    await writeFile(
      join(home, ".omp", "agent", "config.yml"),
      "- not-a-mapping\n",
      "utf8",
    );
    await writeFile(
      join(home, ".omp", "agent", "lsp.yml"),
      [
        "servers:",
        "  julia-languageserver:",
        "    disabled: true",
        '    fileTypes: [".jl"]',
      ].join("\n"),
      "utf8",
    );

    const summary = await inspectLanguageToolingReadOnly({
      projectRoot: project,
      homedir: home,
      env: { PATH: "" },
    });

    expect(summary.astGrep.status).toBe("unreadable");
    expect(summary.detectedLanguages[0]).toMatchObject({
      language: "julia",
      customConfigured: false,
      ready: false,
      status: "custom-lsp-required",
    });
  });

  it('Scenario: 字符串 "true" 不视为布尔 true，支持 flow mapping 与锚点别名', async () => {
    const root = await mkdtemp(join(tmpdir(), "sbtd-lang-tooling-yaml-"));
    roots.push(root);
    const home = join(root, "home");
    const project = join(root, "project");
    await mkdir(join(home, ".omp", "agent"), { recursive: true });
    await mkdir(project, { recursive: true });
    await writeFile(join(project, "script.jl"), "x = 1\n", "utf8");

    // Quoted "true" must NOT be treated as boolean true.
    await writeFile(
      join(home, ".omp", "agent", "config.yml"),
      'astGrep:\n  enabled: "true"\n',
      "utf8",
    );
    await writeFile(
      join(home, ".omp", "agent", "lsp.yml"),
      'servers: { julia-languageserver: { command: julia, disabled: "true", fileTypes: [".jl"] } }\n',
      "utf8",
    );
    const quotedSummary = await inspectLanguageToolingReadOnly({
      projectRoot: project,
      homedir: home,
      env: { PATH: "" },
    });
    expect(quotedSummary.astGrep.status).toBe("disabled");
    expect(quotedSummary.lspConfigStatus).toBe("present");
    expect(quotedSummary.detectedLanguages[0]).toMatchObject({
      language: "julia",
      customConfigured: true,
      ready: true,
    });

    // Flow mapping + YAML anchors/aliases with real boolean true.
    await writeFile(
      join(home, ".omp", "agent", "config.yml"),
      "defaults: &ast_defaults\n  enabled: true\nastGrep: *ast_defaults\n",
      "utf8",
    );
    const aliasSummary = await inspectLanguageToolingReadOnly({
      projectRoot: project,
      homedir: home,
      env: { PATH: "" },
    });
    expect(aliasSummary.astGrep.status).toBe("enabled");

    // Inline flow mapping with boolean true.
    await writeFile(
      join(home, ".omp", "agent", "config.yml"),
      "astGrep: { enabled: true }\n",
      "utf8",
    );
    const flowSummary = await inspectLanguageToolingReadOnly({
      projectRoot: project,
      homedir: home,
      env: { PATH: "" },
    });
    expect(flowSummary.astGrep.status).toBe("enabled");
  });

  it("Scenario: 拒绝 symlink 与超大 config.yml/lsp.yml 且诊断不泄露目标内容", async () => {
    const root = await mkdtemp(join(tmpdir(), "sbtd-lang-tooling-sec-"));
    roots.push(root);
    const home = join(root, "home");
    const project = join(root, "project");
    await mkdir(join(home, ".omp", "agent"), { recursive: true });
    await mkdir(project, { recursive: true });
    await writeFile(join(project, "app.jl"), "x = 1\n", "utf8");

    const secretTarget = join(root, "secret-target.yml");
    await writeFile(
      secretTarget,
      "astGrep:\n  enabled: true\nsecretToken: TOP_SECRET_DO_NOT_LEAK\n",
      "utf8",
    );
    await symlink(secretTarget, join(home, ".omp", "agent", "config.yml"));
    await symlink(secretTarget, join(home, ".omp", "agent", "lsp.yml"));

    const symlinkSummary = await inspectLanguageToolingReadOnly({
      projectRoot: project,
      homedir: home,
      env: { PATH: "" },
    });
    expect(symlinkSummary.astGrep.status).toBe("unreadable");
    expect(symlinkSummary.lspConfigStatus).toBe("unreadable");
    const renderedSymlink = renderLanguageToolingDoctorBlock(symlinkSummary);
    expect(renderedSymlink).not.toContain("TOP_SECRET_DO_NOT_LEAK");
    expect(renderedSymlink).not.toContain("secret-target.yml");

    // Oversized regular files (> 256 KiB) fail closed as unreadable.
    await rm(join(home, ".omp", "agent", "config.yml"));
    await rm(join(home, ".omp", "agent", "lsp.yml"));
    const oversized = `astGrep:\n  enabled: true\n# ${"x".repeat(300 * 1024)}\n`;
    await writeFile(
      join(home, ".omp", "agent", "config.yml"),
      oversized,
      "utf8",
    );
    await writeFile(join(home, ".omp", "agent", "lsp.yml"), oversized, "utf8");
    const oversizedSummary = await inspectLanguageToolingReadOnly({
      projectRoot: project,
      homedir: home,
      env: { PATH: "" },
    });
    expect(oversizedSummary.astGrep.status).toBe("unreadable");
    expect(oversizedSummary.lspConfigStatus).toBe("unreadable");
  });

  it("Scenario: POSIX 下 FIFO 配置文件非阻塞快速拒绝且绝不挂起", async () => {
    if (process.platform === "win32") return;
    const root = await mkdtemp(join(tmpdir(), "sbtd-lang-tooling-fifo-"));
    roots.push(root);
    const home = join(root, "home");
    const agentDir = join(home, ".omp", "agent");
    const project = join(root, "project");
    await mkdir(agentDir, { recursive: true });
    await mkdir(project, { recursive: true });
    await writeFile(join(project, "app.jl"), "x = 1\n", "utf8");

    const fifoConfig = join(agentDir, "config.yml");
    const fifoLsp = join(agentDir, "lsp.yml");
    await execFileAsync("mkfifo", [fifoConfig]);
    await execFileAsync("mkfifo", [fifoLsp]);

    const startedAt = Date.now();
    const summary = await inspectLanguageToolingReadOnly({
      projectRoot: project,
      homedir: home,
      agentDirectory: agentDir,
      env: { PATH: "" },
    });
    const elapsedMs = Date.now() - startedAt;

    expect(summary.astGrep.status).toBe("unreadable");
    expect(summary.lspConfigStatus).toBe("unreadable");
    expect(elapsedMs).toBeLessThan(3000);
  });

  it("Scenario: 传入自定义 active agentDirectory 时对齐读取并提示与默认 ~/.omp/agent 差异且严格只读", async () => {
    const root = await mkdtemp(join(tmpdir(), "sbtd-lang-tooling-active-"));
    roots.push(root);
    const home = join(root, "home");
    const customAgent = join(root, "profiles", "work", "agent");
    const project = join(root, "project");
    await mkdir(home, { recursive: true });
    await mkdir(customAgent, { recursive: true });
    await mkdir(project, { recursive: true });
    await writeFile(join(project, "analysis.jl"), "x = 1\n", "utf8");
    await writeFile(
      join(customAgent, "config.yml"),
      "astGrep:\n  enabled: true\n",
      "utf8",
    );
    await writeFile(
      join(customAgent, "lsp.yml"),
      [
        "servers:",
        "  julia-languageserver:",
        "    command: julia",
        '    fileTypes: [".jl"]',
      ].join("\n"),
      "utf8",
    );

    const summary = await inspectLanguageToolingReadOnly({
      projectRoot: project,
      homedir: home,
      agentDirectory: customAgent,
      env: { PATH: "" },
    });

    expect(summary.agentDirectory).toBe(customAgent);
    expect(summary.upstreamDefaultAgentDirectory).toBe(
      join(home, ".omp", "agent"),
    );
    expect(summary.upstreamDefaultDiffers).toBe(true);
    expect(summary.configPath).toBe(join(customAgent, "config.yml"));
    expect(summary.lspConfigPath).toBe(join(customAgent, "lsp.yml"));
    expect(summary.astGrep.status).toBe("enabled");
    expect(summary.lspConfigStatus).toBe("present");
    expect(summary.detectedLanguages[0]).toMatchObject({
      language: "julia",
      customConfigured: true,
      ready: true,
    });
    // Strictly read-only: default ~/.omp was never created.
    expect(await readdir(home)).toEqual([]);

    const rendered = renderLanguageToolingDoctorBlock(summary);
    expect(rendered).toContain(`path=${join(customAgent, "config.yml")}`);
    expect(rendered).toContain(`path=${join(customAgent, "lsp.yml")}`);
    expect(rendered).toContain(
      "differs from upstream onboard.py --language-tooling default",
    );
  });
});
