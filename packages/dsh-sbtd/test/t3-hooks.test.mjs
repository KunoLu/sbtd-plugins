import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isSbtdSource,
  LEGACY_SBTD_SOURCE_KIND,
  PRE_EXECUTE_EVENT,
  PRE_STEP_EVENT,
  SBTD_SOURCE_KIND,
} from "../dist/hooks.js";
import { apply, inject, name } from "../dist/index.js";
import { getSession } from "../dist/state.js";
import { sbtdClarify } from "../dist/tools/clarify.js";
import { sbtdPlan } from "../dist/tools/plan.js";

function loadPlugin(host = { workflowMode: "strict" }) {
  const tools = [];
  const hooks = new Map();
  apply({
    ...host,
    systemPrompt: {
      section() {},
    },
    tools: {
      register(definition) {
        tools.push(definition);
      },
    },
    on(event, handler) {
      hooks.set(event, handler);
    },
  });
  return { tools, hooks };
}

async function nextAllow() {
  return { kind: "allow" };
}

function writeSrc(sessionId, file = "src/foo.ts") {
  return {
    name: "write",
    arguments: { path: file },
    agent: { id: sessionId },
  };
}

test("apply 注册 pre-execute 与 pre-step，且五个 sbtd_* tool", () => {
  const { tools, hooks } = loadPlugin();
  assert.equal(name, "dsh-sbtd");
  assert.deepEqual([...inject], ["tools", "systemPrompt", "commands"]);
  assert.equal(tools.length, 9);
  assert.equal(tools[0].name, "sbtd_plan");
  assert.equal(tools[1].name, "sbtd_review");
  assert.equal(tools[2].name, "sbtd_clarify");
  assert.equal(tools[3].name, "sbtd_spec");
  assert.equal(tools[4].name, "sbtd_tickets");
  assert.equal(typeof hooks.get(PRE_EXECUTE_EVENT), "function");
  assert.equal(typeof hooks.get(PRE_STEP_EVENT), "function");
});

test("无 plan 时写 src 被 ask 去 sbtd_plan", async () => {
  const { hooks } = loadPlugin();
  let nextCalled = false;
  const result = await hooks.get(PRE_EXECUTE_EVENT)(
    writeSrc("t3-no-plan"),
    async () => {
      nextCalled = true;
      return { kind: "allow" };
    },
  );
  assert.equal(nextCalled, false);
  assert.equal(result.kind, "ask");
  assert.match(result.reason, /sbtd_plan/);
});

test("README 编辑放行", async () => {
  const { hooks } = loadPlugin();
  let nextCalled = false;
  const result = await hooks.get(PRE_EXECUTE_EVENT)(
    {
      name: "edit",
      arguments: { file_path: "README.md" },
      agent: { id: "t3-readme" },
    },
    async () => {
      nextCalled = true;
      return { kind: "allow" };
    },
  );
  assert.equal(nextCalled, true);
  assert.equal(result.kind, "allow");
});

test("cwd 外实现文件与无路径 mutating bash 不是生产代码", async () => {
  const { hooks } = loadPlugin();
  const pre = hooks.get(PRE_EXECUTE_EVENT);
  for (const exec of [
    writeSrc("t3-offroot", "scripts/foo.ts"),
    {
      name: "bash",
      arguments: { command: "mkdir tmp" },
      agent: { id: "t3-mkdir" },
    },
  ]) {
    let nextCalled = false;
    const result = await pre(exec, async () => {
      nextCalled = true;
      return { kind: "allow" };
    });
    assert.equal(
      nextCalled,
      true,
      exec.arguments.path ?? exec.arguments.command,
    );
    assert.equal(result.kind, "allow");
  }
});

test("str_replace_editor command=view 放行", async () => {
  const { hooks } = loadPlugin();
  let nextCalled = false;
  const result = await hooks.get(PRE_EXECUTE_EVENT)(
    {
      name: "str_replace_editor",
      arguments: { command: "view", path: "src/foo.ts" },
      agent: { id: "t3-sre-view" },
    },
    async () => {
      nextCalled = true;
      return { kind: "allow" };
    },
  );
  assert.equal(nextCalled, true);
  assert.equal(result.kind, "allow");
});

test("view 与 git commit status log diff show 放行", async () => {
  const { hooks } = loadPlugin();
  const pre = hooks.get(PRE_EXECUTE_EVENT);
  for (const exec of [
    {
      name: "view",
      arguments: { path: "src/foo.ts" },
      agent: { id: "t3-view" },
    },
    {
      name: "bash",
      arguments: { command: "git commit -m wip" },
      agent: { id: "t3-git" },
    },
    {
      name: "bash",
      arguments: { command: "git status" },
      agent: { id: "t3-git" },
    },
    {
      name: "bash",
      arguments: { command: "git log -1" },
      agent: { id: "t3-git" },
    },
    {
      name: "bash",
      arguments: { command: "git diff" },
      agent: { id: "t3-git" },
    },
    {
      name: "bash",
      arguments: { command: "git show HEAD" },
      agent: { id: "t3-git" },
    },
  ]) {
    let nextCalled = false;
    const result = await pre(exec, async () => {
      nextCalled = true;
      return { kind: "allow" };
    });
    assert.equal(nextCalled, true, exec.arguments.command ?? exec.name);
    assert.equal(result.kind, "allow");
  }
});

test("required unpassed 时 deny 去 sbtd_review，顺序 legacy 然后 refactor 然后 ddd", async () => {
  const id = "t3-order";
  sbtdPlan(id, {
    task_summary: "change existing production after completed grill-with-docs",
    facts: [
      "existing behavior",
      "existing production",
      "completed grill-with-docs",
    ],
  });
  const { hooks } = loadPlugin();
  const pre = hooks.get(PRE_EXECUTE_EVENT);
  const first = await pre(writeSrc(id), nextAllow);
  assert.equal(first.kind, "deny");
  assert.match(first.reason, /sbtd_review kind=legacy/);

  getSession(id).plan.gates.legacy.state = "passed";
  const second = await pre(writeSrc(id), nextAllow);
  assert.equal(second.kind, "deny");
  assert.match(second.reason, /sbtd_review kind=refactor/);

  getSession(id).plan.gates.refactor.state = "passed";
  const third = await pre(writeSrc(id), nextAllow);
  assert.equal(third.kind, "deny");
  assert.match(third.reason, /sbtd_review kind=ddd/);

  getSession(id).plan.gates.ddd.state = "passed";
  let nextCalled = false;
  const fourth = await pre(writeSrc(id), async () => {
    nextCalled = true;
    return { kind: "allow" };
  });
  assert.equal(nextCalled, true);
  assert.equal(fourth.kind, "allow");
});

test("ddia 只拦数据路径", async () => {
  const id = "t3-ddia";
  sbtdPlan(id, { task_summary: "persist schema cache" });
  const { hooks } = loadPlugin();
  const pre = hooks.get(PRE_EXECUTE_EVENT);
  let nextCalled = false;
  const code = await pre(writeSrc(id), async () => {
    nextCalled = true;
    return { kind: "allow" };
  });
  assert.equal(nextCalled, true);
  assert.equal(code.kind, "allow");

  const data = await pre(
    {
      name: "str_replace_editor",
      arguments: { filePath: "src/schema.sql" },
      agent: { id },
    },
    nextAllow,
  );
  assert.equal(data.kind, "deny");
  assert.match(data.reason, /sbtd_review kind=ddia/);
});

test("release 不拦编辑但拦 publish bash", async () => {
  const id = "t3-release";
  sbtdPlan(id, { task_summary: "deploy production path job" });
  const { hooks } = loadPlugin();
  const pre = hooks.get(PRE_EXECUTE_EVENT);
  let nextCalled = false;
  const edit = await pre(writeSrc(id), async () => {
    nextCalled = true;
    return { kind: "allow" };
  });
  assert.equal(nextCalled, true);
  assert.equal(edit.kind, "allow");

  const publish = await pre(
    {
      name: "bash",
      arguments: { command: "npm publish" },
      agent: { id },
    },
    nextAllow,
  );
  assert.equal(publish.kind, "deny");
  assert.match(publish.reason, /sbtd_review kind=release/);
});

test("豁免路径无 plan 时 ask，有 plan 时不硬拦", async () => {
  const { hooks } = loadPlugin();
  const pre = hooks.get(PRE_EXECUTE_EVENT);
  const exemptFiles = [
    "src/foo.test.ts",
    "features/t3-hooks-gate.feature",
    "maestro/flow/smoke.yml",
    ".trellis/spec/dsh-sbtd/backend/index.md",
  ];
  for (const file of exemptFiles) {
    const asked = await pre(
      {
        name: "write",
        arguments: { path: file },
        agent: { id: "t3-exempt-noplan" },
      },
      nextAllow,
    );
    assert.equal(asked.kind, "ask", file);
    assert.match(asked.reason, /sbtd_plan/);
  }

  const id = "t3-exempt-plan";
  sbtdPlan(id, {
    task_summary: "fix existing behavior",
    facts: ["existing behavior"],
  });
  for (const file of exemptFiles) {
    let nextCalled = false;
    const result = await pre(
      { name: "write", arguments: { path: file }, agent: { id } },
      async () => {
        nextCalled = true;
        return { kind: "allow" };
      },
    );
    assert.equal(nextCalled, true, file);
    assert.equal(result.kind, "allow", file);
  }
});

test("rm 或包管理器改业务代码要 ask", async () => {
  const { hooks } = loadPlugin();
  const pre = hooks.get(PRE_EXECUTE_EVENT);
  for (const command of [
    "rm src/foo.ts",
    "pnpm add ./packages/foo",
    "npm uninstall ./src/legacy",
  ]) {
    const result = await pre(
      { name: "bash", arguments: { command }, agent: { id: "t3-rm" } },
      nextAllow,
    );
    assert.equal(result.kind, "ask", command);
    assert.match(result.reason, /sbtd_plan/);
  }
});

test("无 plan 时 rm src 被 ask", async () => {
  const { hooks } = loadPlugin();
  const result = await hooks.get(PRE_EXECUTE_EVENT)(
    {
      name: "bash",
      arguments: { command: "rm src/foo.ts" },
      agent: { id: "t3-rm-src-noplan" },
    },
    nextAllow,
  );
  assert.equal(result.kind, "ask");
  assert.match(result.reason, /sbtd_plan/);
});

test("有 plan 且 required unpassed 时 rm src 被 deny 去 sbtd_review", async () => {
  const id = "t3-rm-src-plan";
  sbtdPlan(id, {
    task_summary: "change existing production after completed grill-with-docs",
    facts: [
      "existing behavior",
      "existing production",
      "completed grill-with-docs",
    ],
  });
  const { hooks } = loadPlugin();
  const result = await hooks.get(PRE_EXECUTE_EVENT)(
    {
      name: "bash",
      arguments: { command: "rm src/foo.ts" },
      agent: { id },
    },
    nextAllow,
  );
  assert.equal(result.kind, "deny");
  assert.match(result.reason, /sbtd_review kind=legacy/);
});

test("有 plan 时 rm features/test 放行", async () => {
  const id = "t3-rm-exempt-plan";
  sbtdPlan(id, {
    task_summary: "change existing production after completed grill-with-docs",
    facts: [
      "existing behavior",
      "existing production",
      "completed grill-with-docs",
    ],
  });
  const { hooks } = loadPlugin();
  let nextCalled = false;
  const result = await hooks.get(PRE_EXECUTE_EVENT)(
    {
      name: "bash",
      arguments: { command: "rm features/test" },
      agent: { id },
    },
    async () => {
      nextCalled = true;
      return { kind: "allow" };
    },
  );
  assert.equal(nextCalled, true);
  assert.equal(result.kind, "allow");
});

test("pre-step 先 await next，开发意图无 plan 时注入 dsh-sbtd notice，不自己 reject", async () => {
  const { hooks } = loadPlugin();
  const preStep = hooks.get(PRE_STEP_EVENT);
  let nextCalled = false;
  const entered = await preStep(
    {
      agent: { id: "t3-prestep" },
      messages: [
        { content: [{ type: "text", text: "实现这个功能，改 src/ 生产代码" }] },
      ],
    },
    async () => {
      nextCalled = true;
      return {
        kind: "enter",
        messages: [
          {
            content: [{ type: "text", text: "实现这个功能，改 src/ 生产代码" }],
          },
        ],
      };
    },
  );
  assert.equal(nextCalled, true);
  assert.equal(entered.kind, "enter");
  const notice = entered.messages.at(-1);
  // V4 (session format v4): producer-owned kind; the retired V3 wrapper
  // {kind:'plugin',plugin:'dsh-sbtd'} is refused by V4 native admission.
  assert.equal(notice.source.kind, "dsh-sbtd");
  assert.equal(notice.source.plugin, undefined);
  assert.equal(notice.source.form, "notice");
  assert.match(notice.source.summary, /sbtd_plan/);
  assert.match(JSON.stringify(notice.content), /sbtd_plan/);
  assert.ok(isSbtdSource(notice.source));

  const rejected = await preStep(
    {
      agent: { id: "t3-prestep-reject" },
      messages: [{ content: [{ type: "text", text: "实现" }] }],
    },
    async () => ({ kind: "reject" }),
  );
  assert.equal(rejected.kind, "reject");
});

test("pre-step 保留 next 决策的 startsRequestSeries", async () => {
  const { hooks } = loadPlugin();
  const preStep = hooks.get(PRE_STEP_EVENT);
  const payload = {
    agent: { id: "t3-prestep-series" },
    messages: [{ content: [{ type: "text", text: "实现这个功能" }] }],
  };
  const withSeries = await preStep(payload, async () => ({
    kind: "enter",
    messages: [],
    startsRequestSeries: true,
  }));
  assert.equal(withSeries.kind, "enter");
  assert.equal(withSeries.startsRequestSeries, true);

  const withoutSeries = await preStep(payload, async () => ({
    kind: "enter",
    messages: [],
  }));
  assert.equal(withoutSeries.kind, "enter");
  assert.equal(withoutSeries.startsRequestSeries, undefined);
});

test("isSbtdSource 识别 V4 kind 与迁移后的 plugin:dsh-sbtd，拒绝退役 wrapper", () => {
  assert.equal(SBTD_SOURCE_KIND, "dsh-sbtd");
  assert.equal(LEGACY_SBTD_SOURCE_KIND, "plugin:dsh-sbtd");
  assert.ok(isSbtdSource({ kind: "dsh-sbtd", form: "notice", summary: "x" }));
  // V3→V4 session migration rewrites our V3 wrapper to this form.
  assert.ok(
    isSbtdSource({ kind: "plugin:dsh-sbtd", form: "notice", summary: "x" }),
  );
  // Retired V3 wrapper: refused by V4 native admission, never recognized.
  assert.equal(isSbtdSource({ kind: "plugin", plugin: "dsh-sbtd" }), false);
  assert.equal(isSbtdSource({ kind: "plugin:other-plugin" }), false);
  assert.equal(isSbtdSource({ kind: "user" }), false);
  assert.equal(isSbtdSource(undefined), false);
  assert.equal(isSbtdSource(null), false);
  assert.equal(isSbtdSource("dsh-sbtd"), false);
});

test("门禁按 sessionIdFromExec 隔离", async () => {
  sbtdPlan("t3-sess-a", {
    task_summary: "fix existing behavior in production",
    facts: ["existing behavior"],
  });
  const { hooks } = loadPlugin();
  const pre = hooks.get(PRE_EXECUTE_EVENT);
  const planned = await pre(writeSrc("t3-sess-a"), nextAllow);
  assert.equal(planned.kind, "deny");
  assert.match(planned.reason, /sbtd_review/);
  const other = await pre(writeSrc("t3-sess-b"), nextAllow);
  assert.equal(other.kind, "ask");
  assert.match(other.reason, /sbtd_plan/);
});

test("Loop1 legacy required running seam-required 允许生产 write（whole-window allow, no classifier）", async () => {
  // Known limitation: no byte-level seam-vs-feature classifier.
  // Opening the window allows ALL production-class writes while reviewStatus
  // is seam-required. Q4A still-deny-non-remediation is prompt/honor only.
  const id = "t3-fu1-loop1";
  sbtdPlan(id, {
    task_summary: "fix existing behavior",
    facts: ["existing behavior"],
  });
  const gates = getSession(id).plan.gates;
  gates.legacy.state = "running";
  gates.legacy.reviewStatus = "seam-required";
  const { hooks } = loadPlugin();
  let nextCalled = false;
  const result = await hooks.get(PRE_EXECUTE_EVENT)(writeSrc(id), async () => {
    nextCalled = true;
    return { kind: "allow" };
  });
  assert.equal(nextCalled, true);
  assert.equal(result.kind, "allow");
});

test("Loop2 legacy passed; refactor required running refactor-first 允许生产 write（whole-window allow, no classifier）", async () => {
  // Known limitation: no byte-level seam-vs-feature classifier.
  // Opening the window allows ALL production-class writes while reviewStatus
  // is refactor-first. Q4A still-deny-non-remediation is prompt/honor only.
  const id = "t3-fu1-loop2";
  sbtdPlan(id, {
    task_summary: "change existing production",
    facts: ["existing behavior", "existing production"],
  });
  const gates = getSession(id).plan.gates;
  gates.legacy.state = "passed";
  gates.refactor.state = "running";
  gates.refactor.reviewStatus = "refactor-first";
  const { hooks } = loadPlugin();
  let nextCalled = false;
  const result = await hooks.get(PRE_EXECUTE_EVENT)(writeSrc(id), async () => {
    nextCalled = true;
    return { kind: "allow" };
  });
  assert.equal(nextCalled, true);
  assert.equal(result.kind, "allow");
});

test("legacy required running needs-clarification 仍 deny legacy", async () => {
  const id = "t3-fu1-needs";
  sbtdPlan(id, {
    task_summary: "fix existing behavior",
    facts: ["existing behavior"],
  });
  const gates = getSession(id).plan.gates;
  gates.legacy.state = "running";
  gates.legacy.reviewStatus = "needs-clarification";
  const { hooks } = loadPlugin();
  const result = await hooks.get(PRE_EXECUTE_EVENT)(writeSrc(id), nextAllow);
  assert.equal(result.kind, "deny");
  assert.match(result.reason, /sbtd_review kind=legacy/);
});

test("legacy 未 remediation 且 refactor refactor-first 仍先 deny legacy", async () => {
  const id = "t3-fu1-legacy-first";
  sbtdPlan(id, {
    task_summary: "change existing production",
    facts: ["existing behavior", "existing production"],
  });
  const gates = getSession(id).plan.gates;
  gates.legacy.state = "running";
  gates.refactor.state = "running";
  gates.refactor.reviewStatus = "refactor-first";
  const { hooks } = loadPlugin();
  const result = await hooks.get(PRE_EXECUTE_EVENT)(writeSrc(id), nextAllow);
  assert.equal(result.kind, "deny");
  assert.match(result.reason, /sbtd_review kind=legacy/);
});

test("EXEMPT 在 legacy 未 passed 时仍放行", async () => {
  const id = "t3-fu1-exempt";
  sbtdPlan(id, {
    task_summary: "fix existing behavior",
    facts: ["existing behavior"],
  });
  const { hooks } = loadPlugin();
  const pre = hooks.get(PRE_EXECUTE_EVENT);
  let nextCalled = false;
  const result = await pre(
    {
      name: "write",
      arguments: { path: "src/foo.test.ts" },
      agent: { id },
    },
    async () => {
      nextCalled = true;
      return { kind: "allow" };
    },
  );
  assert.equal(nextCalled, true);
  assert.equal(result.kind, "allow");
});

test("Loop 窗口开启时 ddd required unpassed 仍 deny 生产 write（whole-window, no classifier）", async () => {
  // Known limitation: no byte-level seam-vs-feature classifier.
  // Whole-window allow does not skip other required unpassed gates.
  // Q4A still-deny-non-remediation is prompt/honor only.
  const id = "t3-fu1-win-ddd";
  sbtdPlan(id, {
    task_summary: "change existing production after completed grill-with-docs",
    facts: [
      "existing behavior",
      "existing production",
      "completed grill-with-docs",
    ],
  });
  const gates = getSession(id).plan.gates;
  gates.legacy.state = "running";
  gates.legacy.reviewStatus = "seam-required";
  gates.refactor.state = "passed";
  const { hooks } = loadPlugin();
  const pre = hooks.get(PRE_EXECUTE_EVENT);
  const seam = await pre(writeSrc(id), nextAllow);
  assert.equal(seam.kind, "deny");
  assert.match(seam.reason, /sbtd_review kind=ddd/);

  gates.legacy.state = "passed";
  gates.refactor.state = "running";
  gates.refactor.reviewStatus = "refactor-first";
  const refactorFirst = await pre(writeSrc(id), nextAllow);
  assert.equal(refactorFirst.kind, "deny");
  assert.match(refactorFirst.reason, /sbtd_review kind=ddd/);
});

test("Loop 窗口开启时 ddia required unpassed 仍 deny 数据路径（whole-window, no classifier）", async () => {
  // Known limitation: no byte-level seam-vs-feature classifier.
  // Whole-window allow does not skip other required unpassed gates.
  // Q4A still-deny-non-remediation is prompt/honor only.
  const id = "t3-fu1-win-ddia";
  sbtdPlan(id, {
    task_summary: "persist schema cache",
    facts: ["existing behavior", "existing production"],
  });
  const gates = getSession(id).plan.gates;
  gates.legacy.state = "running";
  gates.legacy.reviewStatus = "seam-required";
  gates.refactor.state = "passed";
  const { hooks } = loadPlugin();
  const pre = hooks.get(PRE_EXECUTE_EVENT);
  const schema = writeSrc(id, "src/schema.sql");
  const seam = await pre(schema, nextAllow);
  assert.equal(seam.kind, "deny");
  assert.match(seam.reason, /sbtd_review kind=ddia/);

  gates.legacy.state = "passed";
  gates.refactor.state = "running";
  gates.refactor.reviewStatus = "refactor-first";
  const refactorFirst = await pre(schema, nextAllow);
  assert.equal(refactorFirst.kind, "deny");
  assert.match(refactorFirst.reason, /sbtd_review kind=ddia/);
});

test("Loop 窗口开启时 release required unpassed 仍 deny publish bash（whole-window, no classifier）", async () => {
  // Known limitation: no byte-level seam-vs-feature classifier.
  // Whole-window allow does not skip other required unpassed gates.
  // Q4A still-deny-non-remediation is prompt/honor only.
  const id = "t3-fu1-win-release";
  sbtdPlan(id, {
    task_summary: "deploy production path job",
    facts: ["existing behavior", "existing production"],
  });
  const gates = getSession(id).plan.gates;
  gates.legacy.state = "running";
  gates.legacy.reviewStatus = "seam-required";
  gates.refactor.state = "passed";
  const { hooks } = loadPlugin();
  const pre = hooks.get(PRE_EXECUTE_EVENT);
  const publish = {
    name: "bash",
    arguments: { command: "npm publish" },
    agent: { id },
  };
  const seam = await pre(publish, nextAllow);
  assert.equal(seam.kind, "deny");
  assert.match(seam.reason, /sbtd_review kind=release/);

  gates.legacy.state = "passed";
  gates.refactor.state = "running";
  gates.refactor.reviewStatus = "refactor-first";
  const refactorFirst = await pre(publish, nextAllow);
  assert.equal(refactorFirst.kind, "deny");
  assert.match(refactorFirst.reason, /sbtd_review kind=release/);
});

test("docs Complete 后省略 grill facts 再 plan 仍因 ddd deny 生产 write", async () => {
  const id = "t3-fu3-sticky-omit-deny";
  sbtdPlan(id, { task_summary: "hello world clarify" });
  sbtdClarify(id, { mode: "docs", question: "Q?" });
  sbtdClarify(id, { frontier_empty: true, user_confirmed: true });
  sbtdPlan(id, { task_summary: "hello world clarify" });
  assert.equal(getSession(id).plan.gates.ddd.requirement, "required");
  assert.notEqual(getSession(id).plan.gates.ddd.state, "passed");

  const { hooks } = loadPlugin();
  const denied = await hooks.get(PRE_EXECUTE_EVENT)(writeSrc(id), nextAllow);
  assert.equal(denied.kind, "deny");
  assert.match(denied.reason, /sbtd_review kind=ddd/);
});

test("他任务 docs Complete 后新任务省略 grill 不因陈旧 Complete deny", async () => {
  const id = "t3-fu3-stale-complete-cross-task";
  sbtdPlan(id, { task_summary: "task alpha docs complete" });
  sbtdClarify(id, { mode: "docs", question: "Q?" });
  sbtdClarify(id, { frontier_empty: true, user_confirmed: true });

  const summaryB = "task beta grill then omit";
  sbtdPlan(id, {
    task_summary: summaryB,
    facts: ["完整执行 grill-with-docs"],
  });
  const omitted = sbtdPlan(id, { task_summary: summaryB });
  assert.equal(omitted.plan.gates.ddd.requirement, "on-demand");
  assert.equal(omitted.plan.gates.ddd.state, "not-required");

  const { hooks } = loadPlugin();
  const allowed = await hooks.get(PRE_EXECUTE_EVENT)(writeSrc(id), nextAllow);
  assert.equal(allowed.kind, "allow");
});

for (const workflowMode of ["default", "lite"]) {
  test(`${workflowMode}: required book gate warns without blocking production edit`, async () => {
    const id = `t3-mode-${workflowMode}`;
    sbtdPlan(id, {
      task_summary: "fix existing behavior in production",
      facts: ["existing behavior"],
    });
    const { hooks } = loadPlugin({ workflowMode });
    const allowed = await hooks.get(PRE_EXECUTE_EVENT)(writeSrc(id), nextAllow);
    assert.equal(allowed.kind, "allow");
    const entered = await hooks.get(PRE_STEP_EVENT)(
      { agent: { id } },
      async () => ({ kind: "enter", messages: [] }),
    );
    const notice = entered.messages.at(-1);
    assert.match(JSON.stringify(notice.content), /legacy/);
    assert.match(
      JSON.stringify(notice.content),
      new RegExp(`workflowMode: ${workflowMode}`),
    );
    assert.match(JSON.stringify(notice.content), /workflowModeSource: host/);
  });

  test(`${workflowMode}: no-plan production edit still asks; completed docs grill DDD still denies`, async () => {
    const id = `t3-docs-mode-${workflowMode}`;
    const { hooks } = loadPlugin({ workflowMode });
    const pre = hooks.get(PRE_EXECUTE_EVENT);
    assert.equal((await pre(writeSrc(id), nextAllow)).kind, "ask");
    sbtdPlan(id, { task_summary: "docs grill mode invariant" });
    sbtdClarify(id, { mode: "docs", question: "Q?" });
    sbtdClarify(id, { frontier_empty: true, user_confirmed: true });
    const denied = await pre(writeSrc(id), nextAllow);
    assert.equal(denied.kind, "deny");
    assert.match(denied.reason, /kind=ddd/);
    getSession(id).plan.gates.ddd.state = "passed";
    assert.equal((await pre(writeSrc(id), nextAllow)).kind, "allow");
  });
}

test("strict no-plan notice includes workflow mode and its source", async () => {
  const { hooks } = loadPlugin({ workflowMode: "strict" });
  const entered = await hooks.get(PRE_STEP_EVENT)(
    {
      agent: { id: "t3-notice-mode-source" },
      messages: [{ content: "implement src/foo.ts" }],
    },
    async () => ({ kind: "enter", messages: [] }),
  );
  const notice = entered.messages.at(-1);
  assert.match(JSON.stringify(notice.content), /workflowMode: strict/);
  assert.match(JSON.stringify(notice.content), /workflowModeSource: host/);
  assert.match(notice.source.summary, /workflowModeSource: host/);
});

test("strict hooks classify absolute production paths against the injected project root", async () => {
  const cwd = "/tmp/dsh-sbtd-injected-root";
  const id = "t3-injected-root-path";
  const { hooks } = loadPlugin({ cwd, workflowMode: "strict" });
  const pre = hooks.get(PRE_EXECUTE_EVENT);
  assert.equal(
    (await pre(writeSrc(id, `${cwd}/src/foo.ts`), nextAllow)).kind,
    "ask",
  );
  sbtdPlan(id, {
    task_summary: "fix existing behavior",
    facts: ["existing behavior"],
  });
  const denied = await pre(writeSrc(id, `${cwd}/src/foo.ts`), nextAllow);
  assert.equal(denied.kind, "deny");
  assert.match(denied.reason, /kind=legacy/);
});
