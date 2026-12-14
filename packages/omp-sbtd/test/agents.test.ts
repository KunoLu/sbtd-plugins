import { describe, expect, it } from "vitest";
import {
  inspectManagedBlock,
  type ManagedBlock,
  renderManagedBlock,
  resolveActiveOmpAgentDirectory,
} from "../src/agents/index.ts";

const block: ManagedBlock = {
  role: "global",
  sourceId: "sbtd-workflow-kit-upstream",
  sourceRevision: "340f9dd4dc7a92e8b91c31e111de9a8de06cef36",
  transformVersion: "p0-v1",
  content: "managed content\n",
};

describe("Feature: Managed Block ownership", () => {
  it("Scenario: 重复 ownership metadata 会 fail closed", () => {
    const duplicateDigest = renderManagedBlock(block).replace(
      " digest=",
      " source=forged digest=",
    );

    expect(inspectManagedBlock(duplicateDigest, "global")).toMatchObject({
      state: "blocked",
    });
  });

  it("Scenario: 换行结尾的模板写入后仍可验证 managed digest", () => {
    expect(
      inspectManagedBlock(renderManagedBlock(block), "global"),
    ).toMatchObject({
      state: "merge-required",
      block: { content: "managed content\n" },
    });
  });

  it("Scenario: 无换行结尾的模板写入后仍可验证 managed digest", () => {
    expect(
      inspectManagedBlock(
        renderManagedBlock({ ...block, content: "managed content" }),
        "global",
      ),
    ).toMatchObject({
      state: "merge-required",
      block: { content: "managed content\n" },
    });
  });
});

describe("Feature: Active OMP global AGENTS path resolution (18.19+)", () => {
  const home = "/Users/dev";
  const cwd = "/work/repo";

  it("Scenario: 默认回落到 <homedir>/.omp/agent/AGENTS.md", () => {
    expect(
      resolveActiveOmpAgentDirectory({ homedir: home, cwd, env: {} }),
    ).toEqual({
      configRoot: "/Users/dev/.omp",
      agentDirectory: "/Users/dev/.omp/agent",
      globalAgentsPath: "/Users/dev/.omp/agent/AGENTS.md",
      profile: null,
      override: false,
    });
  });

  it("Scenario: PI_CONFIG_DIR 拼接在 homedir 下，空值回落 .omp", () => {
    expect(
      resolveActiveOmpAgentDirectory({
        homedir: home,
        cwd,
        env: { PI_CONFIG_DIR: ".omp-custom" },
      }),
    ).toMatchObject({
      configRoot: "/Users/dev/.omp-custom",
      agentDirectory: "/Users/dev/.omp-custom/agent",
      globalAgentsPath: "/Users/dev/.omp-custom/agent/AGENTS.md",
      profile: null,
      override: false,
    });
    expect(
      resolveActiveOmpAgentDirectory({
        homedir: home,
        cwd,
        env: { PI_CONFIG_DIR: "" },
      }),
    ).toMatchObject({
      configRoot: "/Users/dev/.omp",
      agentDirectory: "/Users/dev/.omp/agent",
    });
  });

  it("Scenario: OMP_PROFILE 优先于 PI_PROFILE 且命名 profile 忽略 PI_CODING_AGENT_DIR", () => {
    expect(
      resolveActiveOmpAgentDirectory({
        homedir: home,
        cwd,
        env: {
          OMP_PROFILE: "work",
          PI_PROFILE: "personal",
          PI_CODING_AGENT_DIR: "/ignored/override",
        },
      }),
    ).toEqual({
      configRoot: "/Users/dev/.omp",
      agentDirectory: "/Users/dev/.omp/profiles/work/agent",
      globalAgentsPath: "/Users/dev/.omp/profiles/work/agent/AGENTS.md",
      profile: "work",
      override: false,
    });

    expect(
      resolveActiveOmpAgentDirectory({
        homedir: home,
        cwd,
        env: {
          PI_PROFILE: "personal",
          PI_CODING_AGENT_DIR: "/ignored/override",
        },
      }),
    ).toMatchObject({
      agentDirectory: "/Users/dev/.omp/profiles/personal/agent",
      profile: "personal",
      override: false,
    });
  });

  it("Scenario: OMP_PROFILE 为 default 或空串时退回非命名 profile 并允许 PI_CODING_AGENT_DIR 生效", () => {
    expect(
      resolveActiveOmpAgentDirectory({
        homedir: home,
        cwd,
        env: {
          OMP_PROFILE: "default",
          PI_PROFILE: "personal",
          PI_CODING_AGENT_DIR: "/custom/agent",
        },
      }),
    ).toMatchObject({
      agentDirectory: "/custom/agent",
      globalAgentsPath: "/custom/agent/AGENTS.md",
      profile: null,
      override: true,
    });
  });

  it("Scenario: 相对 PI_CODING_AGENT_DIR 按 cwd 词法解析且不展开波浪号", () => {
    expect(
      resolveActiveOmpAgentDirectory({
        homedir: home,
        cwd,
        env: { PI_CODING_AGENT_DIR: "local-agent" },
      }),
    ).toMatchObject({
      agentDirectory: "/work/repo/local-agent",
      globalAgentsPath: "/work/repo/local-agent/AGENTS.md",
      override: true,
    });

    expect(
      resolveActiveOmpAgentDirectory({
        homedir: home,
        cwd,
        env: { PI_CODING_AGENT_DIR: "~/literal-tilde" },
      }),
    ).toMatchObject({
      agentDirectory: "/work/repo/~/literal-tilde",
      override: true,
    });
  });

  it("Scenario: PI_CODING_AGENT_DIR 等于派生默认路径时视为未覆盖", () => {
    expect(
      resolveActiveOmpAgentDirectory({
        homedir: home,
        cwd,
        env: { PI_CODING_AGENT_DIR: "/Users/dev/.omp/agent" },
      }),
    ).toMatchObject({
      agentDirectory: "/Users/dev/.omp/agent",
      override: false,
    });
  });

  it("Scenario: 非法 profile 名或相对 homedir 失败关闭", () => {
    for (const invalid of ["../escape", "UPPER", "bad.", "CON", "a/b"]) {
      expect(() =>
        resolveActiveOmpAgentDirectory({
          homedir: home,
          cwd,
          env: { OMP_PROFILE: invalid },
        }),
      ).toThrow(/Invalid active OMP profile name/);
    }
    expect(() =>
      resolveActiveOmpAgentDirectory({
        homedir: "relative/home",
        cwd,
        env: {},
      }),
    ).toThrow(/absolute homedir/);
  });
});
