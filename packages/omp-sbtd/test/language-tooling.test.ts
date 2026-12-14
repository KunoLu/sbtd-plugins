import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  inspectLanguageToolingReadOnly,
  renderLanguageToolingDoctorBlock,
} from "../src/environment/language-tooling.ts";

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
});
