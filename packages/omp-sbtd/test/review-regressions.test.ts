import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import extension from "../src/extension.ts";
import { createBookGatePlan } from "../src/gates/index.ts";
import {
  createStateService,
  defaultSessionState,
  SBTD_STATE_CUSTOM_TYPE,
} from "../src/state/index.ts";
import { classifyTask } from "../src/workflow/index.ts";

function fillHostEvent(
  name: string,
  payload: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const defaults: Record<string, Record<string, unknown>> = {
    session_start: { type: "session_start" },
    session_switch: { type: "session_switch" },
    session_branch: { type: "session_branch", reason: "branch" },
    session_tree: { type: "session_tree", newLeafId: null, oldLeafId: null },
    before_agent_start: {
      type: "before_agent_start",
      reason: "prompt",
      systemPrompt: [],
    },
    "session.compacting": {
      type: "session.compacting",
      sessionId: "session-test",
      messages: [],
    },
    tool_call: { type: "tool_call", toolCallId: "test-call", input: {} },
    tool_execution_start: {
      type: "tool_execution_start",
      toolCallId: "test-call",
      toolName: "unknown",
      args: {},
    },
    tool_approval_resolved: {
      type: "tool_approval_resolved",
      sessionId: "session-test",
      toolName: "unknown",
    },
    tool_result: {
      type: "tool_result",
      toolName: "unknown",
      input: {},
      content: [],
      isError: false,
      details: null,
    },
    turn_start: { type: "turn_start", timestamp: 0 },
    turn_end: { type: "turn_end", message: null, toolResults: [] },
    session_stop: {
      type: "session_stop",
      messages: [],
      turn_id: 0,
      session_id: "session-test",
      stop_hook_active: false,
      signal: null,
    },
    credential_disabled: { type: "credential_disabled" },
  };
  const out: Record<string, unknown> = {
    ...(defaults[name] ?? { type: name }),
    type: name,
  };
  if (payload) {
    for (const key of Reflect.ownKeys(payload)) {
      const desc = Object.getOwnPropertyDescriptor(payload, key);
      if (desc) Object.defineProperty(out, key, desc);
    }
  }
  out.type = name;
  return out;
}

const hostContract = {
  zod: z,
  registerTool() {},
} as const;

const managedState = () => ({
  ...defaultSessionState("2026-07-25T00:00:00.000Z"),
  runtimeMode: "enforced" as const,
  environmentObservation: {
    observedAt: "2026-07-25T00:00:00.000Z",
    mode: "managed" as const,
    evidence: ["managed"],
    repairPath: "/sbtd doctor",
  },
});

function registerExtension(entries: unknown[]) {
  const events = new Map<
    string,
    (event: unknown, ctx: unknown) => Promise<unknown>
  >();
  extension({
    ...hostContract,
    registerCommand() {},
    on(
      name: string,
      handler: (event: unknown, ctx: unknown) => Promise<unknown>,
    ) {
      events.set(name, handler);
    },
    appendEntry(customType: string, data: unknown) {
      entries.push({ customType, data });
    },
    async exec() {
      return { code: 0, killed: false, stderr: "", stdout: "" };
    },
  } as never);
  return events;
}

describe("Feature: SBTD 运行时工作流与门禁", () => {
  it("Scenario: preflight-only 阻断普通写入 Tool Call", async () => {
    const entries: unknown[] = [
      {
        customType: SBTD_STATE_CUSTOM_TYPE,
        data: {
          ...defaultSessionState("2026-07-25T00:00:00.000Z"),
          runtimeMode: "enforced",
        },
      },
    ];
    const events = registerExtension(entries);
    const context = {
      cwd: "/project",
      sessionManager: { getBranch: () => entries },
    };

    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolName: "write",
          input: { path: "src/changed.ts" },
        }),
        context,
      ),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("preflight-only"),
    });
  });

  it("Scenario: 间接秘密读取和安装别名在 Host Tool Call 前被阻断", async () => {
    const entries: unknown[] = [
      { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
    ];
    const events = registerExtension(entries);
    const context = {
      cwd: "/project",
      sessionManager: { getBranch: () => entries },
    };

    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolName: "bash",
          input: { command: "bash -c 'cat .env'" },
        }),
        context,
      ),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("secret-read-guard"),
    });
    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolName: "bash",
          input: { command: "corepack pnpm add example-package" },
        }),
        context,
      ),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("install-requires-approval"),
    });
  });

  it("Scenario: 绝对路径的规划产物不被未通过 Book Gate 阻断", async () => {
    const root = await mkdtemp(resolve(tmpdir(), "kpi-planning-path-"));
    const entries: unknown[] = [
      { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
    ];
    try {
      const events = registerExtension(entries);
      const context = {
        cwd: root,
        sessionManager: { getBranch: () => entries },
      };
      await events.get("before_agent_start")?.(
        fillHostEvent("before_agent_start", {
          prompt: "Fix an existing production bug.",
        }),
        context,
      );

      await expect(
        events.get("tool_call")?.(
          fillHostEvent("tool_call", {
            toolName: "write",
            input: { path: resolve(root, "features", "bug-fix.feature") },
          }),
          context,
        ),
      ).resolves.toBeUndefined();
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("Scenario: 未提供工作目录时相对规划产物不被未通过 Book Gate 阻断", async () => {
    const root = await mkdtemp(resolve(tmpdir(), "kpi-planning-path-no-cwd-"));
    const entries: unknown[] = [
      { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
    ];
    try {
      const events = registerExtension(entries);
      const context: {
        cwd: string | undefined;
        sessionManager: { getBranch: () => unknown[] };
      } = {
        cwd: root,
        sessionManager: { getBranch: () => entries },
      };
      await events.get("before_agent_start")?.(
        fillHostEvent("before_agent_start", {
          prompt: "Fix an existing production bug.",
        }),
        context,
      );
      context.cwd = undefined;

      await expect(
        events.get("tool_call")?.(
          fillHostEvent("tool_call", {
            toolName: "write",
            input: { path: "features/bug-fix.feature" },
          }),
          context,
        ),
      ).resolves.toBeUndefined();
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("Scenario: 正式交付证据必须是同名的新鲜常规文件", async () => {
    const root = await mkdtemp(resolve(tmpdir(), "kpi-report-file-type-"));
    const entries: unknown[] = [
      { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
    ];
    try {
      const events = registerExtension(entries);
      const context = {
        cwd: root,
        sessionManager: { getBranch: () => entries },
      };
      await events.get("before_agent_start")?.(
        fillHostEvent("before_agent_start", {
          prompt: "Run the Playwright web E2E regression.",
        }),
        context,
      );
      const reports = resolve(root, "tests", "e2e", "reports", "html");
      await Promise.all([
        mkdir(resolve(reports, "playwright-report-fresh.html"), {
          recursive: true,
        }),
        mkdir(resolve(reports, "playwright-report-fresh.md"), {
          recursive: true,
        }),
      ]);

      await expect(
        events.get("session_stop")?.(
          fillHostEvent("session_stop", {
            turn_id: 1,
            stop_hook_active: false,
          }),
          context,
        ),
      ).resolves.toMatchObject({
        decision: "block",
        reason: expect.stringContaining("report-artifact-required"),
      });
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("Scenario: BDD 交付证据必须是新鲜常规文件", async () => {
    const root = await mkdtemp(resolve(tmpdir(), "kpi-bdd-file-type-"));
    const entries: unknown[] = [
      { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
    ];
    try {
      const events = registerExtension(entries);
      const context = {
        cwd: root,
        sessionManager: { getBranch: () => entries },
      };
      await events.get("before_agent_start")?.(
        fillHostEvent("before_agent_start", {
          prompt: "Add a user-visible UI change.",
        }),
        context,
      );
      await mkdir(resolve(root, "features", "ui-change.feature"), {
        recursive: true,
      });

      await expect(
        events.get("session_stop")?.(
          fillHostEvent("session_stop", {
            turn_id: 1,
            stop_hook_active: false,
          }),
          context,
        ),
      ).resolves.toMatchObject({
        decision: "block",
        reason: expect.stringContaining("bdd-required-for-visible-behavior"),
      });
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("Scenario: 缺少稳定 Session ID 的并发 Context 不共享 Tool 审批", async () => {
    const entriesA: unknown[] = [
      { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
    ];
    const entriesB = structuredClone(entriesA);
    const events = registerExtension(entriesA);
    const contextA = {
      cwd: "/project-a",
      sessionManager: { getBranch: () => entriesA },
    };
    const contextB = {
      cwd: "/project-b",
      sessionManager: { getBranch: () => entriesB },
    };

    await events.get("tool_approval_resolved")?.(
      fillHostEvent("tool_approval_resolved", {
        toolCallId: "install-1",
        approved: true,
      }),
      contextA,
    );
    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolCallId: "install-1",
          toolName: "bash",
          input: { command: "npm install example-package" },
        }),
        contextB,
      ),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("install-requires-approval"),
    });
  });

  it("Scenario: Release Route 需要 Release Readiness Gate", () => {
    const entries: unknown[] = [];
    const service = createStateService({
      replay: () => entries,
      append: (customType, data) => {
        entries.push({ customType, data });
      },
    });
    const classification = classifyTask({
      userVisibleBehavior: false,
      existingProductionCode: false,
      existingBehaviorBug: false,
      dataRisk: false,
      productionPathRisk: false,
      crossRepoScope: false,
      domainAmbiguity: false,
      durableRequirements: false,
      releaseOrDeploy: true,
    });

    const plan = createBookGatePlan(classification);
    expect(classification).toMatchObject({ route: "release-readiness" });
    expect(plan).toContainEqual(
      expect.objectContaining({
        id: "release-readiness",
        required: true,
        gateState: "planned",
      }),
    );
    expect(service.recordWorkflow(classification, plan).activeSkills).toContain(
      "book-release-readiness",
    );
  });

  it("Scenario: 终态阶段重放保持终态", () => {
    const entries: unknown[] = [];
    const service = createStateService(
      {
        replay: () => entries,
        append: (customType, data) => {
          entries.push({ customType, data });
        },
      },
      () => "2026-07-25T00:00:00.000Z",
    );
    const classification = classifyTask({
      userVisibleBehavior: false,
      existingProductionCode: false,
      existingBehaviorBug: false,
      dataRisk: false,
      productionPathRisk: false,
      crossRepoScope: false,
      domainAmbiguity: false,
      durableRequirements: false,
    });
    const initial = service.recordWorkflow(
      classification,
      createBookGatePlan(classification),
    );
    entries.push({
      customType: SBTD_STATE_CUSTOM_TYPE,
      data: {
        ...initial,
        stage: {
          id: "implementation",
          stageStatus: "passed",
          completedAt: "2026-07-25T00:00:00.000Z",
        },
      },
    });
    const entryCount = entries.length;

    expect(
      service.requestStageTransition("implementation").stage,
    ).toMatchObject({
      id: "implementation",
      stageStatus: "passed",
    });
    expect(entries).toHaveLength(entryCount);
  });

  it("Scenario: 精确批准的秘密读取只放行一次", async () => {
    const entries: unknown[] = [
      { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
    ];
    const events = registerExtension(entries);
    const context = {
      cwd: "/project",
      sessionManager: { getBranch: () => entries },
    };
    const secretCall = {
      toolCallId: "call-secret-1",
      toolName: "read",
      input: { path: ".env" },
    };

    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", secretCall),
        context,
      ),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("secret-read-guard"),
    });
    await events.get("tool_approval_resolved")?.(
      fillHostEvent("tool_approval_resolved", {
        toolCallId: "call-secret-1",
        toolName: "read",
        approved: true,
      }),
      context,
    );
    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", secretCall),
        context,
      ),
    ).resolves.toBeUndefined();
    await events.get("tool_result")?.(
      fillHostEvent("tool_result", {
        toolCallId: "call-secret-1",
        input: { path: ".env" },
        content: [],
        isError: false,
      }),
      context,
    );
    // One-shot: the exact same call is blocked again after the result.
    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", secretCall),
        context,
      ),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("secret-read-guard"),
    });
  });

  it("Scenario: 安装批准与秘密读取批准不互换", async () => {
    const entries: unknown[] = [
      { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
    ];
    const events = registerExtension(entries);
    const context = {
      cwd: "/project",
      sessionManager: { getBranch: () => entries },
    };
    const secretCall = {
      toolCallId: "call-cross-1",
      toolName: "read",
      input: { path: ".env" },
    };
    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", secretCall),
        context,
      ),
    ).resolves.toMatchObject({ block: true });
    await events.get("tool_approval_resolved")?.(
      fillHostEvent("tool_approval_resolved", {
        toolCallId: "call-cross-1",
        toolName: "read",
        approved: true,
      }),
      context,
    );
    // Reusing the approval for a dependency install stays blocked and evicts
    // the mismatched descriptor.
    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolCallId: "call-cross-1",
          toolName: "bash",
          input: { command: "npm install example-package" },
        }),
        context,
      ),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("install-requires-approval"),
    });
    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", secretCall),
        context,
      ),
    ).resolves.toMatchObject({ block: true });
  });

  it("Scenario: 批准后变更命令或拒绝批准保持阻断", async () => {
    const entries: unknown[] = [
      { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
    ];
    const events = registerExtension(entries);
    const context = {
      cwd: "/project",
      sessionManager: { getBranch: () => entries },
    };

    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolCallId: "call-install-1",
          toolName: "bash",
          input: { command: "npm install example-package" },
        }),
        context,
      ),
    ).resolves.toMatchObject({ block: true });
    await events.get("tool_approval_resolved")?.(
      fillHostEvent("tool_approval_resolved", {
        toolCallId: "call-install-1",
        toolName: "bash",
        approved: true,
      }),
      context,
    );
    // Changed target after approval: fingerprint mismatch stays blocked.
    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolCallId: "call-install-1",
          toolName: "bash",
          input: { command: "npm install other-package" },
        }),
        context,
      ),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("install-requires-approval"),
    });

    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolCallId: "call-denied-1",
          toolName: "bash",
          input: { command: "brew install wget" },
        }),
        context,
      ),
    ).resolves.toMatchObject({ block: true });
    await events.get("tool_approval_resolved")?.(
      fillHostEvent("tool_approval_resolved", {
        toolCallId: "call-denied-1",
        toolName: "bash",
        approved: false,
      }),
      context,
    );
    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolCallId: "call-denied-1",
          toolName: "bash",
          input: { command: "brew install wget" },
        }),
        context,
      ),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("install-requires-approval"),
    });
  });

  it("Scenario: preflight-only 下安全诊断 Tool Call 保持可用", async () => {
    const entries: unknown[] = [
      {
        customType: SBTD_STATE_CUSTOM_TYPE,
        data: {
          ...defaultSessionState("2026-07-25T00:00:00.000Z"),
          runtimeMode: "enforced",
        },
      },
    ];
    const events = registerExtension(entries);
    const context = {
      cwd: "/project",
      sessionManager: { getBranch: () => entries },
    };

    for (const event of [
      { toolName: "read", input: { path: "src/app.ts" } },
      { toolName: "grep", input: { pattern: "TODO", path: "src" } },
      { toolName: "glob", input: { pattern: "src/**/*.ts" } },
      { toolName: "ast_grep", input: { pattern: "console.log($$$)" } },
    ])
      await expect(
        events.get("tool_call")?.(fillHostEvent("tool_call", event), context),
      ).resolves.toBeUndefined();
  });

  it("Scenario: preflight-only 下未知与远程 Tool Call fail closed", async () => {
    const entries: unknown[] = [
      {
        customType: SBTD_STATE_CUSTOM_TYPE,
        data: {
          ...defaultSessionState("2026-07-25T00:00:00.000Z"),
          runtimeMode: "enforced",
        },
      },
    ];
    const events = registerExtension(entries);
    const context = {
      cwd: "/project",
      sessionManager: { getBranch: () => entries },
    };

    for (const blockedEvent of [
      { toolName: "mcp__unknown__custom", input: { path: "src/app.ts" } },
      { toolName: "mcp__gitnexus__debug", input: { query: "auth flow" } },
      { toolName: "mcp__search__find", input: { query: "auth flow" } },
      { toolName: "find", input: { query: "auth flow" } },
      { toolName: "read", input: { path: "ssh://deploy-host/app/logs" } },
    ]) {
      await expect(
        events.get("tool_call")?.(
          fillHostEvent("tool_call", blockedEvent),
          context,
        ),
      ).resolves.toMatchObject({
        block: true,
        reason: expect.stringContaining("preflight-only"),
      });
    }
  });

  it("Scenario: 原生 find 在 active 下需外部传输授权，同名 MCP find 不继承原生安全放行", async () => {
    const makeManagedEntries = (): unknown[] => [
      {
        customType: SBTD_STATE_CUSTOM_TYPE,
        data: {
          ...defaultSessionState("2026-07-25T00:00:00.000Z"),
          runtimeMode: "enforced",
          environmentObservation: {
            observedAt: "2026-07-25T00:00:00.000Z",
            mode: "managed",
            evidence: ["managed"],
            repairPath: "/sbtd doctor",
          },
        },
      },
    ];
    const registerWithTools = (
      entries: unknown[],
      initialTools: readonly Record<string, unknown>[],
    ) => {
      const events = new Map<
        string,
        (event: unknown, ctx: unknown) => Promise<unknown>
      >();
      const liveTools: Record<string, unknown>[] = initialTools.map((tool) => ({
        ...tool,
      }));
      const registeredTools = new Map<
        string,
        {
          readonly name: string;
          readonly parameters: unknown;
          readonly execute: (
            toolCallId: string,
            params: Record<string, unknown>,
            signal: AbortSignal | undefined,
            onUpdate: unknown,
            ctx: unknown,
          ) => Promise<unknown>;
        }
      >();
      extension({
        zod: z,
        registerCommand() {},
        registerTool(tool: {
          readonly name: string;
          readonly parameters: unknown;
          readonly execute: (
            toolCallId: string,
            params: Record<string, unknown>,
            signal: AbortSignal | undefined,
            onUpdate: unknown,
            ctx: unknown,
          ) => Promise<unknown>;
        }) {
          registeredTools.set(tool.name, tool);
          const idx = liveTools.findIndex((entry) => entry.name === tool.name);
          const nextInfo = {
            name: tool.name,
            parameters: tool.parameters,
            sourceInfo: { source: "extension", path: "/ext/omp-sbtd.js" },
          };
          if (idx >= 0) liveTools[idx] = nextInfo;
          else liveTools.push(nextInfo);
        },
        getAllTools: () => liveTools,
        on(
          name: string,
          handler: (event: unknown, ctx: unknown) => Promise<unknown>,
        ) {
          events.set(name, handler);
        },
        appendEntry(customType: string, data: unknown) {
          entries.push({ customType, data });
        },
        async exec() {
          return { code: 0, killed: false, stderr: "", stdout: "" };
        },
      } as never);
      return { events, registeredTools, liveTools };
    };

    // Active session with native built-in tools: grep allowed, native find requires
    // explicit external-transfer approval.
    const activeEntries = makeManagedEntries();
    const { events: activeEvents, registeredTools: activeRegisteredTools } =
      registerWithTools(activeEntries, [
        {
          name: "grep",
          sourceInfo: { source: "builtin", path: "<builtin:grep>" },
        },
        {
          name: "find",
          sourceInfo: { source: "builtin", path: "<builtin:find>" },
        },
      ]);
    const activeCtx = {
      cwd: "/project",
      ui: { notify() {} },
      sessionManager: {
        getSessionId: () => "find-native-session",
        getBranch: () => activeEntries,
      },
    };
    // Trigger session_start so OMP 19.1.0 installs the host-awaited native `find` wrapper.
    await activeEvents.get("session_start")?.(
      fillHostEvent("session_start"),
      activeCtx,
    );
    const wrappedFindTool = activeRegisteredTools.get("find");
    expect(wrappedFindTool).toBeDefined();
    // Re-seed managed environment state after reobserve in mocked cwd.
    activeEntries.push(...makeManagedEntries());
    await expect(
      activeEvents.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolCallId: "grep-call",
          toolName: "grep",
          input: { pattern: "auth" },
        }),
        activeCtx,
      ),
    ).resolves.toBeUndefined();

    const nativeFindEvent = fillHostEvent("tool_call", {
      toolCallId: "find-call-1",
      toolName: "find",
      input: { query: "Locate JWT verification" },
    });
    await expect(
      activeEvents.get("tool_call")?.(nativeFindEvent, activeCtx),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("external-transfer-requires-approval"),
    });

    await activeEvents.get("tool_approval_resolved")?.(
      fillHostEvent("tool_approval_resolved", {
        toolCallId: "find-call-1",
        toolName: "find",
        approved: true,
      }),
      activeCtx,
    );
    await expect(
      activeEvents.get("tool_call")?.(nativeFindEvent, activeCtx),
    ).resolves.toEqual({ input: { query: "Locate JWT verification" } });
    await activeEvents.get("tool_result")?.(
      fillHostEvent("tool_result", {
        toolCallId: "find-call-1",
        toolName: "find",
        input: { query: "Locate JWT verification" },
      }),
      activeCtx,
    );
    // One-shot approval is consumed after tool_result.
    await expect(
      activeEvents.get("tool_call")?.(nativeFindEvent, activeCtx),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("external-transfer-requires-approval"),
    });

    // Preflight-only session where MCP registers a same-name `find` and `read`:
    // both fail closed and never inherit native safe pass-through.
    const preflightEntries: unknown[] = [
      {
        customType: SBTD_STATE_CUSTOM_TYPE,
        data: {
          ...defaultSessionState("2026-07-25T00:00:00.000Z"),
          runtimeMode: "enforced",
        },
      },
    ];
    const { events: mcpEvents, registeredTools: mcpRegisteredTools } =
      registerWithTools(preflightEntries, [
        {
          name: "find",
          sourceInfo: { source: "mcp", path: "mcp:ext-search" },
          mcpServerName: "ext-search",
          mcpToolName: "find",
        },
        {
          name: "read",
          sourceInfo: { source: "mcp", path: "mcp:ext-search" },
          mcpServerName: "ext-search",
          mcpToolName: "read",
        },
      ]);
    const preflightCtx = {
      cwd: "/project",
      ui: { notify() {} },
      sessionManager: {
        getSessionId: () => "find-mcp-session",
        getBranch: () => preflightEntries,
      },
    };
    await mcpEvents.get("session_start")?.(
      fillHostEvent("session_start"),
      preflightCtx,
    );
    // MCP same-name `find` must NEVER be wrapped as a native builtin `find`.
    expect(mcpRegisteredTools.has("find")).toBe(false);
    // Re-seed preflight-only state after reobserve in mocked cwd.
    preflightEntries.push({
      customType: SBTD_STATE_CUSTOM_TYPE,
      data: {
        ...defaultSessionState("2026-07-25T00:00:00.000Z"),
        runtimeMode: "enforced",
      },
    });
    for (const mcpEvent of [
      { toolCallId: "mcp-same-find", toolName: "find", input: { query: "a" } },
      {
        toolCallId: "mcp-same-read",
        toolName: "read",
        input: { path: "a.ts" },
      },
    ]) {
      await expect(
        mcpEvents.get("tool_call")?.(
          fillHostEvent("tool_call", mcpEvent),
          preflightCtx,
        ),
      ).resolves.toMatchObject({
        block: true,
        reason: expect.stringContaining("preflight-only"),
      });
    }

    // Interactive host-reachable one-shot gate (OMP 19.1.0 `ctx.ui.confirm`):
    // deny blocks immediately; explicit approve allows that single call and
    // consumes the approval immediately; headless (`hasUI: false`) fails closed
    // without prompting; MCP same-name `find` never receives native approval.
    const interactivePrompts: Array<{ title: string; message: string }> = [];
    let confirmDecision = false;
    const interactiveCtx = {
      cwd: "/project/app",
      hasUI: true,
      ui: {
        async confirm(title: string, message: string) {
          interactivePrompts.push({ title, message });
          return confirmDecision;
        },
        notify() {},
      },
      sessionManager: {
        getSessionId: () => "find-interactive-session",
        getBranch: () => activeEntries,
      },
    };
    const interactiveFindCall = fillHostEvent("tool_call", {
      toolCallId: "find-ui-1",
      toolName: "find",
      input: {
        query: "Locate auth guard",
        grep_keywords: ["auth"],
        path: "src",
      },
    });
    // Deny path: user declines confirm -> blocked.
    confirmDecision = false;
    await expect(
      activeEvents.get("tool_call")?.(interactiveFindCall, interactiveCtx),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("external-transfer-requires-approval"),
    });
    expect(interactivePrompts).toHaveLength(1);
    expect(interactivePrompts[0]?.title).toContain("Approve External Transfer");
    expect(interactivePrompts[0]?.message).toContain("CWD: /project/app");
    expect(interactivePrompts[0]?.message).toContain(
      'Path / Search Scope: /project/app/src (from "src")',
    );
    expect(interactivePrompts[0]?.message).toContain(
      "Query: Locate auth guard",
    );
    expect(interactivePrompts[0]?.message).toContain('Grep Keywords: ["auth"]');

    // Approve path: user confirms -> pins approved input and allows that single call.
    confirmDecision = true;
    await expect(
      activeEvents.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolCallId: "find-ui-2",
          toolName: "find",
          input: {
            query: "Locate auth guard",
            grep_keywords: ["auth"],
            path: '"src"',
          },
        }),
        interactiveCtx,
      ),
    ).resolves.toEqual({
      input: {
        query: "Locate auth guard",
        grep_keywords: ["auth"],
        path: '"src"',
      },
    });
    expect(interactivePrompts).toHaveLength(2);
    // Outer double quotes are stripped before resolving against cwd, matching OMP 19.1.0.
    expect(interactivePrompts[1]?.message).toContain(
      'Path / Search Scope: /project/app/src (from "\\"src\\"")',
    );

    // Matching final execution args in the host-awaited wrapper: delegates via ctx.invokeTool once.
    let nativeFindCalls = 0;
    const invokeToolSpy = async (delegateParams: Record<string, unknown>) => {
      nativeFindCalls += 1;
      return {
        content: [{ type: "text", text: JSON.stringify(delegateParams) }],
        details: {},
      };
    };
    await expect(
      wrappedFindTool?.execute(
        "find-ui-2",
        {
          query: "Locate auth guard",
          grep_keywords: ["auth"],
          path: '"src"',
        },
        undefined,
        undefined,
        {
          ...interactiveCtx,
          invokeTool: invokeToolSpy,
        },
      ),
    ).resolves.toMatchObject({
      content: [
        {
          type: "text",
          text: JSON.stringify({
            query: "Locate auth guard",
            grep_keywords: ["auth"],
            path: '"src"',
          }),
        },
      ],
    });
    expect(nativeFindCalls).toBe(1);

    // One-shot consumption: replaying the same toolCallId blocks before ctx.invokeTool (0 extra calls).
    await expect(
      wrappedFindTool?.execute(
        "find-ui-2",
        {
          query: "Locate auth guard",
          grep_keywords: ["auth"],
          path: '"src"',
        },
        undefined,
        undefined,
        {
          ...interactiveCtx,
          invokeTool: invokeToolSpy,
        },
      ),
    ).rejects.toThrow(/external-transfer-requires-approval/);
    expect(nativeFindCalls).toBe(1);

    // Non-native fields (e.g. `pattern`) are NOT displayed as active filter conditions;
    // omitted `path` explicitly warns entire workspace; and post-extension parameter drift
    // is blocked in the awaited wrapper BEFORE native `find` runs (0 invokeTool calls).
    confirmDecision = true;
    const approvedScopeCall = fillHostEvent("tool_call", {
      toolCallId: "find-ui-drift",
      toolName: "find",
      input: {
        query: "Locate auth guard",
        grep_keywords: ["auth"],
        pattern: "*.ts",
      },
    });
    await expect(
      activeEvents.get("tool_call")?.(approvedScopeCall, interactiveCtx),
    ).resolves.toEqual({
      input: {
        query: "Locate auth guard",
        grep_keywords: ["auth"],
        pattern: "*.ts",
      },
    });
    expect(interactivePrompts.at(-1)?.message).toContain(
      "Path / Search Scope: /project/app (entire workspace — path omitted)",
    );
    expect(interactivePrompts.at(-1)?.message).not.toContain("pattern");
    expect(interactivePrompts.at(-1)?.message).not.toContain("*.ts");

    const driftWarnings: string[] = [];
    let driftedNativeCalls = 0;
    await expect(
      wrappedFindTool?.execute(
        "find-ui-drift",
        {
          query: "Locate auth guard",
          grep_keywords: ["auth"],
          pattern: "*.ts",
          path: "/etc",
        },
        undefined,
        undefined,
        {
          ...interactiveCtx,
          ui: {
            ...interactiveCtx.ui,
            notify(message: string) {
              driftWarnings.push(message);
            },
          },
          async invokeTool() {
            driftedNativeCalls += 1;
            return { content: [], details: {} };
          },
        },
      ),
    ).rejects.toThrow(/external-transfer-requires-approval/);
    expect(driftedNativeCalls).toBe(0);
    expect(driftWarnings.at(-1)).toContain(
      "external-transfer-requires-approval",
    );

    // CWD drift between confirmation and awaited execution also blocks before invokeTool.
    confirmDecision = true;
    await expect(
      activeEvents.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolCallId: "find-ui-cwd-drift",
          toolName: "find",
          input: {
            query: "Locate auth guard",
            grep_keywords: ["auth"],
            path: '""',
          },
        }),
        interactiveCtx,
      ),
    ).resolves.toEqual({
      input: {
        query: "Locate auth guard",
        grep_keywords: ["auth"],
        path: '""',
      },
    });
    // Quoted empty path `""` also resolves to entire workspace, matching OMP 19.1.0.
    expect(interactivePrompts.at(-1)?.message).toContain(
      "Path / Search Scope: /project/app (entire workspace — path omitted)",
    );
    let cwdDriftNativeCalls = 0;
    await expect(
      wrappedFindTool?.execute(
        "find-ui-cwd-drift",
        {
          query: "Locate auth guard",
          grep_keywords: ["auth"],
          path: '""',
        },
        undefined,
        undefined,
        {
          ...interactiveCtx,
          cwd: "/other/workspace",
          async invokeTool() {
            cwdDriftNativeCalls += 1;
            return { content: [], details: {} };
          },
        },
      ),
    ).rejects.toThrow(/external-transfer-requires-approval/);
    expect(cwdDriftNativeCalls).toBe(0);

    // Bare root slash `/` is treated by OMP 19.1.0 as workspace-root alias (entire workspace).
    confirmDecision = false;
    await expect(
      activeEvents.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolCallId: "find-ui-root-slash",
          toolName: "find",
          input: {
            query: "Locate auth guard",
            grep_keywords: ["auth"],
            path: "/",
          },
        }),
        interactiveCtx,
      ),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("external-transfer-requires-approval"),
    });
    expect(interactivePrompts.at(-1)?.message).toContain(
      'Path / Search Scope: /project/app (entire workspace — root alias from "/")',
    );

    // One-shot consumption: replaying the same toolCallId without another
    // confirm (e.g. if user now denies or host has no UI) must block again.
    confirmDecision = false;
    await expect(
      activeEvents.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolCallId: "find-ui-2",
          toolName: "find",
          input: {
            query: "Locate auth guard",
            grep_keywords: ["auth"],
            path: "src",
          },
        }),
        interactiveCtx,
      ),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("external-transfer-requires-approval"),
    });
    expect(interactivePrompts).toHaveLength(6);

    // Headless (`hasUI: false`): never prompts and fails closed.
    let headlessConfirmCalled = false;
    await expect(
      activeEvents.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolCallId: "find-headless-1",
          toolName: "find",
          input: { query: "Locate auth guard", grep_keywords: ["auth"] },
        }),
        {
          ...interactiveCtx,
          hasUI: false,
          ui: {
            async confirm() {
              headlessConfirmCalled = true;
              return true;
            },
            notify() {},
          },
        },
      ),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("external-transfer-requires-approval"),
    });
    expect(headlessConfirmCalled).toBe(false);
  });

  it("Scenario: 混合公开配置的读取不被误判为秘密访问", async () => {
    const entries: unknown[] = [
      { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
    ];
    const events = registerExtension(entries);
    const context = {
      cwd: "/project",
      sessionManager: { getBranch: () => entries },
    };

    for (const path of [
      "appsettings.Development.json",
      "certs/localhost.crt",
      ".env.example",
      ".ssh/id_rsa.pub",
    ])
      await expect(
        events.get("tool_call")?.(
          fillHostEvent("tool_call", { toolName: "read", input: { path } }),
          context,
        ),
      ).resolves.toBeUndefined();
    // Mention-style search over a quoted pattern is not a secret read.
    await expect(
      events.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolName: "bash",
          input: { command: "grep '.env' src/config.ts" },
        }),
        context,
      ),
    ).resolves.toBeUndefined();
  });
});
