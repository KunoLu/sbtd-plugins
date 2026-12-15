import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, sep, win32 as win32Path } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import extension from "../src/extension.ts";
import { createBookGatePlan } from "../src/gates/index.ts";
import {
  createStateService,
  defaultSessionState,
  SBTD_STATE_CUSTOM_TYPE,
} from "../src/state/index.ts";
import {
  createNativeFindApprovalDelegates,
  fallbackFindApprovalCacheTargets,
  fallbackSearchPathTier,
  resolveOmpFindSearchScope,
} from "../src/tool-risk/omp-find-compat.ts";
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
          readonly approval?: (args: unknown, ctx?: unknown) => unknown;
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
          readonly approval?: (args: unknown, ctx?: unknown) => unknown;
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
        getActiveTools: () =>
          liveTools
            .map((entry) => entry.name)
            .filter((name): name is string => typeof name === "string"),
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
      const emitDispatchedToolCall = (
        event: Record<string, unknown>,
        ctx: unknown,
      ) => {
        const toolName = event.toolName;
        if (typeof toolName === "string") {
          registeredTools.get(toolName)?.approval?.(event.input);
        }
        return events.get("tool_call")?.(event, ctx);
      };
      return { events, registeredTools, liveTools, emitDispatchedToolCall };
    };

    // Active session with native built-in tools: grep allowed, native find requires
    // explicit external-transfer approval.
    const activeEntries = makeManagedEntries();
    const {
      events: activeEvents,
      registeredTools: activeRegisteredTools,
      emitDispatchedToolCall: dispatchActiveToolCall,
    } = registerWithTools(activeEntries, [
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
      dispatchActiveToolCall(nativeFindEvent, activeCtx),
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
      dispatchActiveToolCall(nativeFindEvent, activeCtx),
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
      dispatchActiveToolCall(nativeFindEvent, activeCtx),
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
      dispatchActiveToolCall(interactiveFindCall, interactiveCtx),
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
      dispatchActiveToolCall(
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
      dispatchActiveToolCall(approvedScopeCall, interactiveCtx),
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
      dispatchActiveToolCall(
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
      dispatchActiveToolCall(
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
      dispatchActiveToolCall(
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
      dispatchActiveToolCall(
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

  it("Scenario: 宿主缺少 registerTool 或当前活动工具注册表中 find 包装未生效/被覆盖时，beforeToolCall 直接 fail-closed 阻断且不确认放行", async () => {
    // Case 1: Host omits optional `registerTool`.
    const noRegEntries: unknown[] = [
      { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
    ];
    const noRegEvents = new Map<
      string,
      (event: unknown, ctx: unknown) => Promise<unknown>
    >();
    extension({
      zod: z,
      registerCommand() {},
      getAllTools: () => [
        {
          name: "find",
          sourceInfo: { source: "builtin", path: "<builtin:find>" },
        },
      ],
      on(
        name: string,
        handler: (event: unknown, ctx: unknown) => Promise<unknown>,
      ) {
        noRegEvents.set(name, handler);
      },
      appendEntry(customType: string, data: unknown) {
        noRegEntries.push({ customType, data });
      },
      async exec() {
        return { code: 0, killed: false, stderr: "", stdout: "" };
      },
    } as never);
    let noRegConfirmCalled = 0;
    const noRegCtx = {
      cwd: "/project/app",
      hasUI: true,
      ui: {
        async confirm() {
          noRegConfirmCalled += 1;
          return true;
        },
        notify() {},
      },
      sessionManager: {
        getSessionId: () => "find-no-register-tool",
        getBranch: () => noRegEntries,
      },
    };
    await noRegEvents.get("session_start")?.(
      fillHostEvent("session_start", undefined),
      noRegCtx,
    );
    noRegEntries.push({
      customType: SBTD_STATE_CUSTOM_TYPE,
      data: managedState(),
    });
    const noRegCall = fillHostEvent("tool_call", {
      toolCallId: "find-no-reg-1",
      toolName: "find",
      input: { query: "Locate auth", grep_keywords: ["auth"], path: "src" },
    });
    await expect(
      noRegEvents.get("tool_call")?.(noRegCall, noRegCtx),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("pre-execution verification wrapper"),
    });
    expect(noRegConfirmCalled).toBe(0);
    // Even if tool_approval_resolved fires, unwrapped native find stays blocked.
    await noRegEvents.get("tool_approval_resolved")?.(
      fillHostEvent("tool_approval_resolved", {
        toolCallId: "find-no-reg-1",
        toolName: "find",
        approved: true,
      }),
      noRegCtx,
    );
    await expect(
      noRegEvents.get("tool_call")?.(noRegCall, noRegCtx),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("pre-execution verification wrapper"),
    });

    // Case 2: Host has `registerTool`, but the live registry never activates
    // our wrapper (e.g. restricted tool names / SDK precedence) or another
    // extension overwrote `find`, or the wrapper is evicted mid-confirm.
    const staleEntries: unknown[] = [
      { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
    ];
    const staleEvents = new Map<
      string,
      (event: unknown, ctx: unknown) => Promise<unknown>
    >();
    const liveTools: Record<string, unknown>[] = [
      {
        name: "find",
        parameters: { type: "native-unwrapped" },
        sourceInfo: { source: "builtin", path: "<builtin:find>" },
      },
    ];
    let applyRegistrationToRegistry = false;
    let activeToolNames = ["find"];
    let registeredFindWrapper:
      | { readonly approval?: (args: unknown, ctx?: unknown) => unknown }
      | undefined;
    extension({
      zod: z,
      registerCommand() {},
      registerTool(tool: {
        readonly name: string;
        readonly parameters: unknown;
        readonly approval?: (args: unknown, ctx?: unknown) => unknown;
      }) {
        if (!applyRegistrationToRegistry && tool.name === "find") return;
        if (tool.name === "find") registeredFindWrapper = tool;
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
      getActiveTools: () => activeToolNames,
      on(
        name: string,
        handler: (event: unknown, ctx: unknown) => Promise<unknown>,
      ) {
        staleEvents.set(name, handler);
      },
      appendEntry(customType: string, data: unknown) {
        staleEntries.push({ customType, data });
      },
      async exec() {
        return { code: 0, killed: false, stderr: "", stdout: "" };
      },
    } as never);
    let staleConfirmCalled = 0;
    const staleCtx = {
      cwd: "/project/app",
      hasUI: true,
      ui: {
        async confirm() {
          staleConfirmCalled += 1;
          return true;
        },
        notify() {},
      },
      sessionManager: {
        getSessionId: () => "find-unapplied-wrapper",
        getBranch: () => staleEntries,
      },
    };
    await staleEvents.get("session_start")?.(
      fillHostEvent("session_start", undefined),
      staleCtx,
    );
    staleEntries.push({
      customType: SBTD_STATE_CUSTOM_TYPE,
      data: managedState(),
    });
    // 2a: registerTool was called, but live registry still holds unwrapped native find -> fail closed.
    await expect(
      staleEvents.get("tool_call")?.(
        fillHostEvent("tool_call", {
          toolCallId: "find-unapplied-1",
          toolName: "find",
          input: { query: "Locate auth", grep_keywords: ["auth"], path: "src" },
        }),
        staleCtx,
      ),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("pre-execution verification wrapper"),
    });
    expect(staleConfirmCalled).toBe(0);

    // 2b: Wrapper activates in registry (`sdk.ts:5731`), but prepared/active
    // call still points to old unwrapped native FindTool (late-registration race
    // before `agent.setTools` at `session-tools.ts:1633` / already-prepared
    // `agent-loop.ts:3197,3423,3763`) -> old native `approval` runs instead of
    // our wrapper's `approval` -> fail closed without prompting!
    applyRegistrationToRegistry = true;
    await staleEvents.get("before_agent_start")?.(
      fillHostEvent("before_agent_start", { prompt: "Locate auth" }),
      staleCtx,
    );
    expect(registeredFindWrapper).toBeDefined();
    const staleLateRaceEvent = fillHostEvent("tool_call", {
      toolCallId: "find-late-race-1",
      toolName: "find",
      input: { query: "Locate auth", grep_keywords: ["auth"], path: "src" },
    });
    // Do NOT invoke `registeredFindWrapper.approval` — simulates prepared.tool
    // still pointing to the old native FindTool while `getAllTools()` already
    // holds our wrapper.
    await expect(
      staleEvents.get("tool_call")?.(staleLateRaceEvent, staleCtx),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("late-registration mismatch"),
    });
    expect(staleConfirmCalled).toBe(0);
    // Even if `tool_approval_resolved` arrives, the unbound call stays blocked.
    await staleEvents.get("tool_approval_resolved")?.(
      fillHostEvent("tool_approval_resolved", {
        toolCallId: "find-late-race-1",
        toolName: "find",
        approved: true,
      }),
      staleCtx,
    );
    await expect(
      staleEvents.get("tool_call")?.(staleLateRaceEvent, staleCtx),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("late-registration mismatch"),
    });
    expect(staleConfirmCalled).toBe(0);

    // 2c: Wrapper is in `getAllTools()`, but `getActiveTools()` does not
    // include `"find"` (active tool set not yet refreshed) -> fail closed!
    activeToolNames = [];
    const inactiveToolCallEvent = fillHostEvent("tool_call", {
      toolCallId: "find-inactive-1",
      toolName: "find",
      input: { query: "Locate auth", grep_keywords: ["auth"], path: "src" },
    });
    registeredFindWrapper?.approval?.(inactiveToolCallEvent.input);
    await expect(
      staleEvents.get("tool_call")?.(inactiveToolCallEvent, staleCtx),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("pre-execution verification wrapper"),
    });
    expect(staleConfirmCalled).toBe(0);
    activeToolNames = ["find"];

    // 2c-ii: `getActiveTools` missing, non-callable, throwing, or returning a
    // non-array MUST fail closed (never bypass the active-tool check).
    for (const activeToolsCase of [
      { label: "missing", hasProp: false, value: undefined },
      { label: "non-callable-null", hasProp: true, value: null },
      { label: "non-callable-array", hasProp: true, value: ["find"] },
      {
        label: "throws",
        hasProp: true,
        value: () => {
          throw new Error("active tools unavailable");
        },
      },
      { label: "returns-non-array", hasProp: true, value: () => "find" },
    ]) {
      const badActiveEntries: unknown[] = [
        { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
      ];
      const badActiveEvents = new Map<
        string,
        (event: unknown, ctx: unknown) => Promise<unknown>
      >();
      const badActiveLiveTools: Record<string, unknown>[] = [
        {
          name: "find",
          sourceInfo: { source: "builtin", path: "<builtin:find>" },
        },
      ];
      let badActiveWrapper:
        | { readonly approval?: (args: unknown, ctx?: unknown) => unknown }
        | undefined;
      extension({
        zod: z,
        registerCommand() {},
        registerTool(tool: {
          readonly name: string;
          readonly parameters: unknown;
          readonly approval?: (args: unknown, ctx?: unknown) => unknown;
        }) {
          if (tool.name === "find") badActiveWrapper = tool;
          const idx = badActiveLiveTools.findIndex(
            (entry) => entry.name === tool.name,
          );
          const nextInfo = {
            name: tool.name,
            parameters: tool.parameters,
            sourceInfo: { source: "extension", path: "/ext/omp-sbtd.js" },
          };
          if (idx >= 0) badActiveLiveTools[idx] = nextInfo;
          else badActiveLiveTools.push(nextInfo);
        },
        getAllTools: () => badActiveLiveTools,
        ...(activeToolsCase.hasProp
          ? { getActiveTools: activeToolsCase.value }
          : {}),
        on(
          name: string,
          handler: (event: unknown, ctx: unknown) => Promise<unknown>,
        ) {
          badActiveEvents.set(name, handler);
        },
        appendEntry(customType: string, data: unknown) {
          badActiveEntries.push({ customType, data });
        },
        async exec() {
          return { code: 0, killed: false, stderr: "", stdout: "" };
        },
      } as never);
      let badActiveConfirmCalled = 0;
      const badActiveCtx = {
        cwd: "/project/app",
        hasUI: true,
        ui: {
          async confirm() {
            badActiveConfirmCalled += 1;
            return true;
          },
          notify() {},
        },
        sessionManager: {
          getSessionId: () => `find-bad-active-${activeToolsCase.label}`,
          getBranch: () => badActiveEntries,
        },
      };
      await badActiveEvents.get("session_start")?.(
        fillHostEvent("session_start", undefined),
        badActiveCtx,
      );
      badActiveEntries.push({
        customType: SBTD_STATE_CUSTOM_TYPE,
        data: managedState(),
      });
      const callEvent = fillHostEvent("tool_call", {
        toolCallId: `find-bad-active-call-${activeToolsCase.label}`,
        toolName: "find",
        input: { query: "Locate auth", grep_keywords: ["auth"], path: "src" },
      });
      badActiveWrapper?.approval?.(callEvent.input);
      await expect(
        badActiveEvents.get("tool_call")?.(callEvent, badActiveCtx),
        activeToolsCase.label,
      ).resolves.toMatchObject({
        block: true,
        reason: expect.stringContaining("pre-execution verification wrapper"),
      });
      expect(badActiveConfirmCalled, activeToolsCase.label).toBe(0);
    }

    // 2d: Wrapper is active and bound to the dispatched call, then gets evicted
    // while awaiting interactive confirm -> post-confirm re-check fails closed!
    const evictedMidConfirmCtx = {
      ...staleCtx,
      ui: {
        async confirm() {
          staleConfirmCalled += 1;
          // Simulate another extension/reload replacing `find` during the prompt wait.
          liveTools[0] = {
            name: "find",
            parameters: { type: "other-extension-find" },
            sourceInfo: { source: "extension", path: "/ext/other.js" },
          };
          return true;
        },
        notify() {},
      },
    };
    const midConfirmEvent = fillHostEvent("tool_call", {
      toolCallId: "find-evicted-mid-confirm",
      toolName: "find",
      input: { query: "Locate auth", grep_keywords: ["auth"], path: "src" },
    });
    registeredFindWrapper?.approval?.(midConfirmEvent.input);
    await expect(
      staleEvents.get("tool_call")?.(midConfirmEvent, evictedMidConfirmCtx),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("no longer active"),
    });
    expect(staleConfirmCalled).toBe(1);
  });

  it("Scenario: getAllTools 读取失败、返回空集合或缺少 find 元数据（unknown）时，beforeToolCall fail-closed 阻断且绝不将 externalTransfer 降为 false", async () => {
    const cases: readonly {
      readonly label: string;
      readonly getAllTools: () => unknown;
    }[] = [
      {
        label: "getAllTools throws",
        getAllTools: () => {
          throw new Error("registry read failed");
        },
      },
      {
        label: "getAllTools returns non-array",
        getAllTools: () => null,
      },
      {
        label: "getAllTools returns empty array",
        getAllTools: () => [],
      },
      {
        label: "getAllTools omits find metadata",
        getAllTools: () => [
          {
            name: "grep",
            sourceInfo: { source: "builtin", path: "<builtin:grep>" },
          },
        ],
      },
      {
        label: "getAllTools returns find without sourceInfo",
        getAllTools: () => [{ name: "find" }],
      },
    ];

    for (const testCase of cases) {
      const entries: unknown[] = [
        { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
      ];
      const events = new Map<
        string,
        (event: unknown, ctx: unknown) => Promise<unknown>
      >();
      extension({
        zod: z,
        registerCommand() {},
        registerTool() {},
        getAllTools: testCase.getAllTools,
        getActiveTools: () => ["find"],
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
      let confirmCalled = 0;
      const ctx = {
        cwd: "/project/app",
        hasUI: true,
        ui: {
          async confirm() {
            confirmCalled += 1;
            return true;
          },
          notify() {},
        },
        sessionManager: {
          getSessionId: () => `find-unknown-${testCase.label}`,
          getBranch: () => entries,
        },
      };
      const callEvent = fillHostEvent("tool_call", {
        toolCallId: `find-unknown-${testCase.label}`,
        toolName: "find",
        input: { query: "Locate secrets", grep_keywords: ["secret"] },
      });
      await expect(
        events.get("tool_call")?.(callEvent, ctx),
        testCase.label,
      ).resolves.toMatchObject({
        block: true,
        reason: expect.stringContaining("external-transfer-requires-approval"),
      });
      expect(confirmCalled, testCase.label).toBe(0);
      // Even after tool_approval_resolved, unknown-origin `find` stays blocked.
      await events.get("tool_approval_resolved")?.(
        fillHostEvent("tool_approval_resolved", {
          toolCallId: `find-unknown-${testCase.label}`,
          toolName: "find",
          approved: true,
        }),
        ctx,
      );
      await expect(
        events.get("tool_call")?.(callEvent, ctx),
        `${testCase.label} replay`,
      ).resolves.toMatchObject({
        block: true,
        reason: expect.stringContaining("external-transfer-requires-approval"),
      });
      expect(confirmCalled, `${testCase.label} replay`).toBe(0);
    }
  });

  it("Scenario: find 包装保留原生 FindTool 的审批等级（searchPathTier）与 approvalCacheTargets（always-ask-cached 按目标与受限子目录递归树键）", async () => {
    const workspaceRoot = await mkdtemp(
      resolve(tmpdir(), "sbtd-find-approval-"),
    );
    try {
      const restrictedSubdir = resolve(workspaceRoot, "secrets");
      const srcFile = resolve(workspaceRoot, "src", "auth.ts");
      await mkdir(restrictedSubdir, { recursive: true });
      await mkdir(resolve(workspaceRoot, "src"), { recursive: true });
      await writeFile(srcFile, "export const auth = true;\n", "utf8");
      const realWorkspace = await realpath(workspaceRoot);
      const realRestricted = await realpath(restrictedSubdir);
      const realSrcFile = await realpath(srcFile);

      // 1. Verify wrapper registered by extension() forwards native FindTool
      //    when host exposes `pi.pi.FindTool` (exact OMP 19.1.0 contract).
      const observedCwdReads: string[] = [];
      class FakeHostNativeFindTool {
        readonly approval = (args: unknown) => {
          const p = (args as { path?: string } | undefined)?.path ?? "";
          return p.includes("ssh://") ? "exec" : "read";
        };
        readonly approvalCacheTargets = (
          args: unknown,
        ): readonly string[] | undefined => {
          observedCwdReads.push(this.session.cwd);
          return fallbackFindApprovalCacheTargets(args, this.session.cwd);
        };
        constructor(private readonly session: { readonly cwd: string }) {}
      }

      const registeredTools = new Map<
        string,
        {
          readonly approval?: unknown;
          readonly approvalCacheTargets?: (
            args: unknown,
          ) => readonly string[] | undefined;
        }
      >();
      const entries: unknown[] = [
        { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
      ];
      const events = new Map<
        string,
        (event: unknown, ctx: unknown) => Promise<unknown>
      >();
      const liveTools: Record<string, unknown>[] = [
        {
          name: "find",
          sourceInfo: { source: "builtin", path: "<builtin:find>" },
        },
      ];
      extension({
        zod: z,
        pi: { FindTool: FakeHostNativeFindTool },
        registerCommand() {},
        registerTool(tool: {
          readonly name: string;
          readonly parameters: unknown;
          readonly approval?: unknown;
          readonly approvalCacheTargets?: (
            args: unknown,
          ) => readonly string[] | undefined;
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
        getActiveTools: () => ["find"],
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

      await events.get("session_start")?.(
        fillHostEvent("session_start", undefined),
        {
          cwd: workspaceRoot,
          ui: { notify() {} },
          sessionManager: {
            getSessionId: () => "find-approval-session",
            getBranch: () => entries,
          },
        },
      );

      const wrapped = registeredTools.get("find");
      expect(wrapped).toBeDefined();
      expect(typeof wrapped?.approval).toBe("function");
      expect(typeof wrapped?.approvalCacheTargets).toBe("function");

      // Approval tier is NOT hardcoded to "read": ssh:// elevates to "exec".
      const evalApproval = wrapped?.approval as (args: unknown) => unknown;
      expect(evalApproval({ query: "auth", path: "src" })).toBe("read");
      expect(evalApproval({ query: "auth", path: "ssh://prod-host/etc" })).toBe(
        "exec",
      );

      // approvalCacheTargets returns opaque recursive tree key (`tree\0<dir>/`)
      // for directories (including omitted path -> cwd) and exact file key for files,
      // so `always-ask-cached` prompts per target and `restrictedFolders` detects
      // recursive searches rooted above a restricted subdirectory.
      const rootTargets = wrapped?.approvalCacheTargets?.({
        query: "find secrets",
      });
      expect(observedCwdReads.at(-1)).toBe(workspaceRoot);
      const expectedTreeKey = `tree\0${realWorkspace.endsWith(sep) ? realWorkspace : `${realWorkspace}${sep}`}`;
      expect(rootTargets).toEqual([expectedTreeKey]);

      // Verify tree key encodes recursive scope covering restricted subdir `/secrets`
      // (a plain folder grant without `tree\0` does NOT cover it, and a restricted
      // folder check sees `realRestricted` is inside `realWorkspace`).
      expect(rootTargets?.[0]?.startsWith("tree\0")).toBe(true);
      expect(
        realRestricted.startsWith(
          `${(rootTargets?.[0] ?? "").slice("tree\0".length)}`,
        ),
      ).toBe(true);

      // File target mints exact file key (no `tree\0` prefix).
      const fileTargets = wrapped?.approvalCacheTargets?.({
        query: "find auth",
        path: "src/auth.ts",
      });
      expect(fileTargets).toEqual([realSrcFile]);

      // 2. Verify compat fallback (when `pi.pi.FindTool` is absent) preserves
      //    identical `searchPathTier` and `approvalCacheTargets` semantics.
      const fallbackDelegates = createNativeFindApprovalDelegates(
        {},
        () => workspaceRoot,
      );
      expect(fallbackDelegates.source).toBe("compat-fallback");
      expect(fallbackSearchPathTier({ path: "src" })).toBe("read");
      expect(fallbackSearchPathTier({ path: "ssh://prod-host/app" })).toBe(
        "exec",
      );
      expect(
        fallbackSearchPathTier({ path: '["src","ssh://prod-host/app"]' }),
      ).toBe("exec");
      expect(fallbackDelegates.approvalCacheTargets({ query: "q" })).toEqual([
        expectedTreeKey,
      ]);
      expect(
        fallbackDelegates.approvalCacheTargets({
          query: "q",
          path: "src/auth.ts",
        }),
      ).toEqual([realSrcFile]);
      expect(
        fallbackDelegates.approvalCacheTargets({
          query: "q",
          path: "https://example.com/public",
        }),
      ).toBeUndefined();
      expect(
        fallbackDelegates.approvalCacheTargets({
          query: "q",
          path: "http://localhost:8080/private",
        }),
      ).toEqual(["http://localhost:8080/private"]);
    } finally {
      await rm(workspaceRoot, { recursive: true, force: true });
    }
  });

  it("Scenario: find 确认框路径解析对齐 OMP 19.1.0 Windows/WSL 盘符别名，无法等价解析的路径 fail-closed 阻断", async () => {
    // 1. Windows host (`win32`): MSYS `/c/...` and WSL `/mnt/d/...` aliases,
    //    extended-length `\\?\C:\...`, UNC `\\?\UNC\...`, and `file:///C:/...`.
    const winOpts = {
      platform: "win32" as const,
      env: {},
      home: "C:\\Users\\dev",
    };
    expect(
      resolveOmpFindSearchScope(
        { path: "/c/Users/dev/repo/src" },
        "C:\\Users\\dev\\repo",
        winOpts,
      ),
    ).toEqual({
      ok: true,
      resolvedTarget: "C:\\Users\\dev\\repo\\src",
      display: 'C:\\Users\\dev\\repo\\src (from "/c/Users/dev/repo/src")',
    });
    expect(
      resolveOmpFindSearchScope(
        { path: "/mnt/d/work/app" },
        "C:\\Users\\dev\\repo",
        winOpts,
      ),
    ).toEqual({
      ok: true,
      resolvedTarget: "D:\\work\\app",
      display: 'D:\\work\\app (from "/mnt/d/work/app")',
    });
    expect(
      resolveOmpFindSearchScope(
        { path: "/c" },
        "C:\\Users\\dev\\repo",
        winOpts,
      ),
    ).toEqual({
      ok: true,
      resolvedTarget: "C:\\",
      display: 'C:\\ (from "/c")',
    });
    expect(
      resolveOmpFindSearchScope(
        { path: "\\\\?\\C:\\Users\\dev\\repo\\src" },
        "C:\\Users\\dev\\repo",
        winOpts,
      ),
    ).toMatchObject({
      ok: true,
      resolvedTarget: "C:\\Users\\dev\\repo\\src",
    });
    expect(
      resolveOmpFindSearchScope(
        { path: "\\\\?\\UNC\\fileserver\\share\\docs" },
        "C:\\Users\\dev\\repo",
        winOpts,
      ),
    ).toMatchObject({
      ok: true,
      resolvedTarget: "\\\\fileserver\\share\\docs",
    });
    expect(
      resolveOmpFindSearchScope(
        { path: "file:///C:/Users/dev/repo/src" },
        "C:\\Users\\dev\\repo",
        winOpts,
      ),
    ).toMatchObject({
      ok: true,
      resolvedTarget: "C:\\Users\\dev\\repo\\src",
    });

    // 2. WSL host (`linux` with WSL_DISTRO_NAME / WSL_INTEROP): Windows drive
    //    paths map to `/mnt/<drive>/...`.
    const wslOpts = {
      platform: "linux" as const,
      env: { WSL_DISTRO_NAME: "Ubuntu" },
      home: "/home/dev",
    };
    expect(
      resolveOmpFindSearchScope(
        { path: "C:\\Users\\dev\\repo\\src" },
        "/home/dev/project",
        wslOpts,
      ),
    ).toEqual({
      ok: true,
      resolvedTarget: "/mnt/c/Users/dev/repo/src",
      display:
        '/mnt/c/Users/dev/repo/src (from "C:\\\\Users\\\\dev\\\\repo\\\\src")',
    });
    expect(
      resolveOmpFindSearchScope(
        { path: "D:/work/app" },
        "/home/dev/project",
        wslOpts,
      ),
    ).toEqual({
      ok: true,
      resolvedTarget: "/mnt/d/work/app",
      display: '/mnt/d/work/app (from "D:/work/app")',
    });

    // 3. Internal URL single-slash alias (`local:/...` -> `local://...`).
    expect(
      resolveOmpFindSearchScope({ path: "local:/PLAN.md" }, "/project/app", {
        platform: "darwin",
        env: {},
        home: "/Users/dev",
      }),
    ).toEqual({
      ok: true,
      resolvedTarget: "local://PLAN.md",
      display: 'local://PLAN.md (from "local:/PLAN.md")',
    });

    // 4. Unresolvable / ambiguous paths fail closed (never produce a distorted scope).
    //    Specifically on Windows when session cwd is `D:\repo` while process
    //    drive is `C:`, drive-less root-relative paths (`\foo`, `/foo`, `\`)
    //    and drive-relative paths (`C:foo`) all fail closed, while fully
    //    qualified `D:\repo\src` resolves cleanly and consistently.
    expect(
      resolveOmpFindSearchScope({ path: "D:\\repo\\src" }, "D:\\repo", winOpts),
    ).toEqual({
      ok: true,
      resolvedTarget: "D:\\repo\\src",
      display: "D:\\repo\\src",
    });
    // Bare `/` preserves OMP workspace root alias semantics on Windows too.
    expect(
      resolveOmpFindSearchScope({ path: "/" }, "D:\\repo", winOpts),
    ).toEqual({
      ok: true,
      resolvedTarget: "D:\\repo",
      display: 'D:\\repo (entire workspace — root alias from "/")',
    });
    // Complete ordinary UNC paths with mixed leading separators or repeated
    // server/share separators align with `path.win32.normalize`.
    for (const uncPath of [
      "/\\server\\share\\src",
      "\\\\server\\\\share\\src",
      "\\/server/share/src",
    ]) {
      const normalized = win32Path.normalize(uncPath);
      expect(
        resolveOmpFindSearchScope({ path: uncPath }, "D:\\repo", winOpts),
        uncPath,
      ).toMatchObject({
        ok: true,
        resolvedTarget: normalized,
      });
      expect(normalized).toBe("\\\\server\\share\\src");
    }
    for (const badCase of [
      {
        label: "win32-root-relative-backslash-cross-drive",
        input: { path: "\\foo" },
        cwd: "D:\\repo",
        opts: winOpts,
      },
      {
        label: "win32-root-relative-slash-cross-drive",
        input: { path: "/foo" },
        cwd: "D:\\repo",
        opts: winOpts,
      },
      {
        label: "win32-root-relative-bare-backslash",
        input: { path: "\\" },
        cwd: "D:\\repo",
        opts: winOpts,
      },
      {
        label: "win32-drive-relative-short",
        input: { path: "C:foo" },
        cwd: "D:\\repo",
        opts: winOpts,
      },
      {
        label: "win32-drive-relative",
        input: { path: "C:relative\\dir" },
        cwd: "D:\\repo",
        opts: winOpts,
      },
      {
        label: "win32-incomplete-unc",
        input: { path: "\\\\fileserver" },
        cwd: "D:\\repo",
        opts: winOpts,
      },
      {
        label: "win32-incomplete-unc-trailing-slash",
        input: { path: "\\\\fileserver\\" },
        cwd: "D:\\repo",
        opts: winOpts,
      },
      {
        label: "win32-incomplete-unc-mixed",
        input: { path: "/\\fileserver" },
        cwd: "D:\\repo",
        opts: winOpts,
      },
      {
        label: "win32-triple-separator-not-unc",
        input: { path: "\\\\\\server\\share" },
        cwd: "D:\\repo",
        opts: winOpts,
      },
      {
        label: "win32-volume-namespace",
        input: { path: "\\\\?\\Volume{01234567}\\dir" },
        cwd: "C:\\repo",
        opts: winOpts,
      },
      {
        label: "win32-device-namespace-dot",
        input: { path: "\\\\.\\pipe\\foo" },
        cwd: "D:\\repo",
        opts: winOpts,
      },
      {
        label: "win32-device-namespace-mixed-question",
        input: { path: "/\\?\\Volume{01234567}\\dir" },
        cwd: "D:\\repo",
        opts: winOpts,
      },
      {
        label: "win32-device-namespace-mixed-dot",
        input: { path: "/\\.\\pipe\\foo" },
        cwd: "D:\\repo",
        opts: winOpts,
      },
      {
        label: "wsl-extended-prefix",
        input: { path: "\\\\?\\C:\\Users\\dev\\repo" },
        cwd: "/home/dev/project",
        opts: wslOpts,
      },
      {
        label: "malformed-file-url",
        input: { path: "file://remote-host/share/secret" },
        cwd: "/project/app",
        opts: { platform: "darwin" as const, env: {}, home: "/Users/dev" },
      },
      {
        label: "http-url",
        input: { path: "https://example.com/repo" },
        cwd: "/project/app",
        opts: { platform: "darwin" as const, env: {}, home: "/Users/dev" },
      },
      {
        label: "unknown-scheme",
        input: { path: "ftp://files.internal/src" },
        cwd: "/project/app",
        opts: { platform: "darwin" as const, env: {}, home: "/Users/dev" },
      },
      {
        label: "missing-cwd",
        input: { path: "src" },
        cwd: undefined,
        opts: { platform: "darwin" as const, env: {}, home: "/Users/dev" },
      },
      {
        label: "non-string-path",
        input: { path: 42 },
        cwd: "/project/app",
        opts: { platform: "darwin" as const, env: {}, home: "/Users/dev" },
      },
    ]) {
      expect(
        resolveOmpFindSearchScope(badCase.input, badCase.cwd, badCase.opts).ok,
        badCase.label,
      ).toBe(false);
    }

    // 5. End-to-end beforeToolCall fail-closed check: even with active wrapper
    //    and interactive UI, an unresolvable path blocks BEFORE prompting.
    const entries: unknown[] = [
      { customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() },
    ];
    const events = new Map<
      string,
      (event: unknown, ctx: unknown) => Promise<unknown>
    >();
    const liveTools: Record<string, unknown>[] = [
      {
        name: "find",
        sourceInfo: { source: "builtin", path: "<builtin:find>" },
      },
    ];
    let badScopeFindWrapper:
      | { readonly approval?: (args: unknown, ctx?: unknown) => unknown }
      | undefined;
    extension({
      zod: z,
      registerCommand() {},
      registerTool(tool: {
        readonly name: string;
        readonly parameters: unknown;
        readonly approval?: (args: unknown, ctx?: unknown) => unknown;
      }) {
        if (tool.name === "find") badScopeFindWrapper = tool;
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
      getActiveTools: () => ["find"],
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
    let confirmPrompts = 0;
    const ctx = {
      cwd: "/project/app",
      hasUI: true,
      ui: {
        async confirm() {
          confirmPrompts += 1;
          return true;
        },
        notify() {},
      },
      sessionManager: {
        getSessionId: () => "find-bad-scope-session",
        getBranch: () => entries,
      },
    };
    await events.get("session_start")?.(
      fillHostEvent("session_start", undefined),
      ctx,
    );
    entries.push({ customType: SBTD_STATE_CUSTOM_TYPE, data: managedState() });
    const badScopeEvent = fillHostEvent("tool_call", {
      toolCallId: "find-bad-file-url",
      toolName: "find",
      input: {
        query: "Locate secrets",
        grep_keywords: ["secret"],
        path: "file://remote-host/share/dir",
      },
    });
    badScopeFindWrapper?.approval?.(badScopeEvent.input);
    await expect(
      events.get("tool_call")?.(badScopeEvent, ctx),
    ).resolves.toMatchObject({
      block: true,
      reason: expect.stringContaining("could not be resolved consistently"),
    });
    expect(confirmPrompts).toBe(0);
  });
});
