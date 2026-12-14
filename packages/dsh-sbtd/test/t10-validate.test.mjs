import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { apply, inject, name } from "../dist/index.js";
import { getSession } from "../dist/state.js";
import {
  createValidateTool,
  discoverProjectTestCommand,
  modelSchemaForbidsTrustHandles,
  pickValidateInput,
  SBTD_VALIDATE_TOOL_NAME,
  sbtdValidate,
} from "../dist/tools/validate.js";

function fixtureRoot(label) {
  return mkdtempSync(join(tmpdir(), `dsh-sbtd-t10-${label}-`));
}

function loadPlugin() {
  const tools = [];
  apply({
    systemPrompt: { section() {} },
    tools: {
      register(definition) {
        tools.push(definition);
      },
    },
    on() {},
  });
  return { tools };
}

test("apply registers sbtd_validate (Q5A)", () => {
  const { tools } = loadPlugin();
  assert.equal(name, "dsh-sbtd");
  assert.deepEqual([...inject], ["tools", "systemPrompt", "commands"]);
  assert.equal(tools.length, 9);
  assert.equal(tools[5].name, SBTD_VALIDATE_TOOL_NAME);
});

test("Q1A: model schema forbids cwd/mcp/runRefresh/serverName/toolNames", () => {
  const tool = createValidateTool();
  assert.equal(tool.name, SBTD_VALIDATE_TOOL_NAME);
  assert.equal(modelSchemaForbidsTrustHandles(tool.parameters), true);
  const props = tool.parameters.properties;
  assert.deepEqual(Object.keys(props).sort(), [
    "direction",
    "phase",
    "scope",
    "target",
    "workflow_mode",
  ]);
  assert.deepEqual(tool.parameters.required, ["phase"]);
  assert.equal(tool.parameters.additionalProperties, false);
  const outProps = tool.output.schema.properties;
  assert.ok(outProps.structuralEvidence);
  assert.equal("graft" in outProps, false);
  assert.equal("graftEvidence" in outProps, false);
  assert.doesNotMatch(tool.description, /graft/i);
});

test("v2.2.0 retirement: validate.ts has no Graft backend or MCP bridge imports", () => {
  const src = readFileSync(
    join(import.meta.dirname, "..", "src", "tools", "validate.ts"),
    "utf8",
  );
  assert.doesNotMatch(src, /backends\/graft/);
  assert.doesNotMatch(src, /createToolsMcpBridge/);
  assert.doesNotMatch(src, /graftEvidence/);
});

test("pre without target => validate.pre=skipped; no tests; no graft fields", async () => {
  const id = "t10-pre-no-target";
  const result = await sbtdValidate(
    id,
    { phase: "pre" },
    { cwd: fixtureRoot("pre-miss") },
  );
  assert.equal(result.phase, "pre");
  assert.equal(result.structuralEvidence.status, "skipped");
  assert.equal(result.structuralEvidence.reason, "missing-target");
  assert.deepEqual(result.structuralEvidence.preferred, [
    "source",
    "LSP",
    "contract",
  ]);
  assert.deepEqual(result.structuralEvidence.optionalTools, ["ast-grep", "rg"]);
  assert.equal("graft" in result, false);
  assert.equal("graftEvidence" in result, false);
  assert.equal(result.validate.pre, "skipped");
  assert.equal(result.tests, undefined);
  assert.equal(getSession(id).validate.pre, "skipped");
});

test("pre with target => v2.2.0 source/LSP/contract guidance and validate.pre=done", async () => {
  const id = "t10-pre-target";
  const root = fixtureRoot("pre-target");
  const result = await sbtdValidate(
    id,
    { phase: "pre", target: "Sym", direction: "upstream" },
    { cwd: root },
  );
  assert.equal(result.structuralEvidence.status, "manual-check");
  assert.match(result.structuralEvidence.summary, /Sym/);
  assert.match(result.structuralEvidence.summary, /upstream/);
  assert.match(result.structuralEvidence.summary, /source, LSP, and contracts/);
  assert.match(result.structuralEvidence.summary, /ast-grep or rg/);
  assert.match(
    result.structuralEvidence.summary,
    /empty result or exit 0 is not proof of no impact/i,
  );
  assert.equal(result.validate.pre, "done");
  assert.equal(result.tests, undefined);
  assert.equal(getSession(id).validate.pre, "done");
});

test("post records v2.2.0 structural evidence guidance and runs tests", async () => {
  const id = "t10-post-tests";
  const root = fixtureRoot("post-tests");
  let testsCalled = 0;
  const result = await sbtdValidate(
    id,
    { phase: "post", scope: "pkg" },
    {
      cwd: root,
      runTests: async () => {
        testsCalled += 1;
        return { status: "done", summary: "injected ok" };
      },
    },
  );
  assert.equal(result.structuralEvidence.status, "manual-check");
  assert.match(result.structuralEvidence.summary, /scope: pkg/);
  assert.equal("graft" in result, false);
  assert.equal("graftEvidence" in result, false);
  assert.equal(testsCalled, 1);
  assert.equal(result.tests.status, "done");
  assert.equal(result.validate.post, "done");
  assert.equal(getSession(id).validate.post, "done");
});

test("Q4A: no test script => tests skipped + residual risk; post=done; never passed", async () => {
  const id = "t10-post-no-script";
  const root = fixtureRoot("no-script");
  writeFileSync(
    join(root, "package.json"),
    JSON.stringify({ name: "x" }),
    "utf8",
  );
  const result = await sbtdValidate(id, { phase: "post" }, { cwd: root });
  assert.equal(result.tests.status, "skipped");
  assert.match(result.tests.summary, /Residual risk/i);
  assert.doesNotMatch(result.tests.summary, /\bpassed\b/i);
  assert.equal(result.validate.post, "done");
  assert.equal(getSession(id).validate.post, "done");
});

test("Q4A: failed tests => tests.failed + validate.post=blocked", async () => {
  const id = "t10-post-fail";
  const root = fixtureRoot("fail");
  const result = await sbtdValidate(
    id,
    { phase: "post" },
    {
      cwd: root,
      runTests: async () => ({
        status: "failed",
        summary: "boom fail",
      }),
    },
  );
  assert.equal(result.tests.status, "failed");
  assert.equal(result.validate.post, "blocked");
  assert.equal(getSession(id).validate.post, "blocked");
});

test("discoverProjectTestCommand prefers package.json scripts.test", () => {
  const root = fixtureRoot("discover");
  writeFileSync(
    join(root, "package.json"),
    JSON.stringify({ scripts: { test: "node --test" } }),
    "utf8",
  );
  writeFileSync(join(root, "pnpm-lock.yaml"), "", "utf8");
  const cmd = discoverProjectTestCommand(root);
  assert.ok(cmd);
  assert.equal(cmd.command, "pnpm");
  assert.deepEqual(cmd.args, ["test"]);
});

test("invalid phase throws", async () => {
  await assert.rejects(
    () => sbtdValidate("t10-bad-phase", { phase: "mid" }),
    /phase must be/,
  );
});

test("return envelope shape and render output (v2.2.0)", async () => {
  const id = "t10-envelope";
  const tool = createValidateTool({
    cwd: fixtureRoot("env"),
    runTests: async () => ({
      status: "not-applicable",
      summary: "n/a residual risk",
    }),
  });
  const result = await tool.execute({ phase: "post" }, { agent: { id } });
  assert.equal(result.phase, "post");
  assert.ok(result.structuralEvidence);
  assert.ok(result.tests);
  assert.ok(result.validate);
  assert.equal(result.validate.post, "done");
  const rendered = tool.output.render({ phase: "post" }, result)[0].text;
  assert.match(rendered, /structuralEvidence\.status: manual-check/);
  assert.doesNotMatch(rendered, /graft/i);
});

test("discoverProjectTestCommand reads non-Node AGENTS commands (pytest/go/gradle/swift)", () => {
  const cases = [
    {
      label: "pytest",
      body: "# Agents\n\n- `pytest -q`\n",
      command: "pytest",
      args: ["-q"],
    },
    {
      label: "uv-pytest",
      body: "Run tests:\n\n`uv run pytest`\n",
      command: "uv",
      args: ["run", "pytest"],
    },
    {
      label: "go",
      body: "## Test\n\ngo test ./...\n",
      command: "go",
      args: ["test", "./..."],
    },
    {
      label: "gradlew",
      body: "CI:\n./gradlew test\n",
      command: "gradlew",
      args: ["test"],
    },
    {
      label: "swift",
      body: "`swift test`\n",
      command: "swift",
      args: ["test"],
    },
  ];
  for (const c of cases) {
    const root = fixtureRoot(`docs-${c.label}`);
    writeFileSync(join(root, "AGENTS.md"), c.body, "utf8");
    const cmd = discoverProjectTestCommand(root);
    assert.ok(cmd, `${c.label} should discover`);
    assert.equal(cmd.command, c.command, c.label);
    assert.deepEqual(cmd.args, c.args, c.label);
  }
});

test("discoverProjectTestCommand: bun lockfile uses bun run test", () => {
  const root = fixtureRoot("bun-run");
  writeFileSync(
    join(root, "package.json"),
    JSON.stringify({ scripts: { test: "vitest run" } }),
    "utf8",
  );
  writeFileSync(join(root, "bun.lock"), "", "utf8");
  const cmd = discoverProjectTestCommand(root);
  assert.ok(cmd);
  assert.equal(cmd.command, "bun");
  assert.deepEqual(cmd.args, ["run", "test"]);
});

test("Q1A production: apply validateHost injects cwd/runTests and drops smuggled keys", async () => {
  const root = fixtureRoot("inject-host");
  const tools = [];
  let seenCwd;
  apply({
    systemPrompt: { section() {} },
    tools: {
      register(definition) {
        tools.push(definition);
      },
    },
    on() {},
    cwd: root,
    validateHost: {
      cwd: root,
      runTests: async (cwd) => {
        seenCwd = cwd;
        return { status: "done", summary: "host ok" };
      },
    },
  });
  const validate = tools.find((t) => t.name === SBTD_VALIDATE_TOOL_NAME);
  assert.ok(validate);
  const result = await validate.execute(
    { phase: "post", scope: "Sym", cwd: "/evil", mcp: null },
    { agent: { id: "t10-inject" } },
  );
  assert.equal(seenCwd, root);
  assert.equal(result.structuralEvidence.status, "manual-check");
  assert.equal(result.validate.post, "done");
});

test("pickValidateInput drops trust-handle keys", () => {
  const picked = pickValidateInput({
    phase: "pre",
    target: "T",
    cwd: "/nope",
    mcp: { x: 1 },
    runRefresh: () => {},
    serverName: "evil",
    toolNames: ["x"],
  });
  assert.deepEqual(picked, { phase: "pre", target: "T" });
});

test("defaultRunTests honors testTimeoutMs via sbtdValidate host", async () => {
  const root = fixtureRoot("timeout");
  const bin = join(root, "bin");
  mkdirSync(bin, { recursive: true });
  writeFileSync(
    join(bin, "pytest"),
    "#!/usr/bin/env node\nsetTimeout(() => {}, 60_000);\n",
    { mode: 0o755 },
  );
  writeFileSync(join(root, "AGENTS.md"), "`pytest`\n", "utf8");
  const oldPath = process.env.PATH;
  process.env.PATH = `${bin}:${oldPath || ""}`;
  try {
    const started = Date.now();
    const result = await sbtdValidate(
      "t10-timeout",
      { phase: "post" },
      { cwd: root, testTimeoutMs: 800 },
    );
    const elapsed = Date.now() - started;
    assert.equal(result.tests.status, "failed");
    assert.match(result.tests.summary, /timed out/i);
    assert.ok(elapsed < 15_000, `should not wait full 60s; elapsed=${elapsed}`);
    assert.equal(result.validate.post, "blocked");
  } finally {
    process.env.PATH = oldPath;
  }
});

const MULTI_CANDIDATE_AGENTS = `# Test catalog
npm run test
pytest
uv run pytest
go test ./...
`;

test("multi-candidate AGENTS: Python project selects pytest not npm", () => {
  const root = fixtureRoot("catalog-py");
  writeFileSync(join(root, "AGENTS.md"), MULTI_CANDIDATE_AGENTS, "utf8");
  writeFileSync(join(root, "pyproject.toml"), "[project]\nname='x'\n", "utf8");
  const cmd = discoverProjectTestCommand(root);
  assert.ok(cmd);
  assert.equal(cmd.command, "pytest");
  assert.deepEqual(cmd.args, []);
});

test("multi-candidate AGENTS: Go project selects go test not npm", () => {
  const root = fixtureRoot("catalog-go");
  writeFileSync(join(root, "AGENTS.md"), MULTI_CANDIDATE_AGENTS, "utf8");
  writeFileSync(
    join(root, "go.mod"),
    "module example.com/x\n\ngo 1.22\n",
    "utf8",
  );
  const cmd = discoverProjectTestCommand(root);
  assert.ok(cmd);
  assert.equal(cmd.command, "go");
  assert.deepEqual(cmd.args, ["test", "./..."]);
});

test("multi-candidate AGENTS: Node with scripts.test selects npm-family", () => {
  const root = fixtureRoot("catalog-node");
  writeFileSync(join(root, "AGENTS.md"), MULTI_CANDIDATE_AGENTS, "utf8");
  writeFileSync(
    join(root, "package.json"),
    JSON.stringify({ scripts: { test: "node --test" } }),
    "utf8",
  );
  writeFileSync(join(root, "pnpm-lock.yaml"), "", "utf8");
  const cmd = discoverProjectTestCommand(root);
  assert.ok(cmd);
  assert.equal(cmd.command, "npm");
  assert.deepEqual(cmd.args, ["run", "test"]);
});

test("multi-candidate AGENTS: no markers prefers earliest doc position (npm)", () => {
  const root = fixtureRoot("catalog-none");
  writeFileSync(join(root, "AGENTS.md"), MULTI_CANDIDATE_AGENTS, "utf8");
  const cmd = discoverProjectTestCommand(root);
  assert.ok(cmd);
  assert.equal(cmd.command, "npm");
  assert.deepEqual(cmd.args, ["run", "test"]);
});

test("Q3A: cancel aborts without persisting validate.post=blocked", async () => {
  const id = "t10-cancel-no-block";
  const root = fixtureRoot("cancel");
  const bin = join(root, "bin");
  mkdirSync(bin, { recursive: true });
  writeFileSync(
    join(bin, "pytest"),
    "#!/usr/bin/env node\nsetTimeout(() => {}, 60_000);\n",
    { mode: 0o755 },
  );
  writeFileSync(join(root, "AGENTS.md"), "`pytest`\n", "utf8");
  const oldPath = process.env.PATH;
  process.env.PATH = `${bin}:${oldPath || ""}`;
  const ac = new AbortController();
  try {
    const pending = sbtdValidate(
      id,
      { phase: "post" },
      { cwd: root, signal: ac.signal, testTimeoutMs: 60_000 },
    );
    await new Promise((r) => setTimeout(r, 150));
    ac.abort();
    await assert.rejects(pending, (err) => {
      assert.equal(err?.name, "AbortError");
      return true;
    });
    assert.equal(getSession(id).validate.post, undefined);
  } finally {
    process.env.PATH = oldPath;
  }
});

test("multi-candidate AGENTS: package-lock.json marks Node family", () => {
  const root = fixtureRoot("catalog-pkg-lock");
  writeFileSync(join(root, "AGENTS.md"), MULTI_CANDIDATE_AGENTS, "utf8");
  writeFileSync(
    join(root, "package.json"),
    JSON.stringify({ name: "x" }),
    "utf8",
  );
  writeFileSync(join(root, "package-lock.json"), "{}", "utf8");
  writeFileSync(join(root, "pyproject.toml"), "[project]\nname='x'\n", "utf8");
  const cmd = discoverProjectTestCommand(root);
  assert.ok(cmd);
  // Both node + python applicable → earliest applicable is npm run test.
  assert.equal(cmd.command, "npm");
  assert.deepEqual(cmd.args, ["run", "test"]);
});

test("collectDocCandidates: rejected NPM test does not hang discovery", () => {
  const root = fixtureRoot("npm-case");
  writeFileSync(join(root, "AGENTS.md"), "NPM test\npytest\n", "utf8");
  writeFileSync(join(root, "pyproject.toml"), "[project]\nname='x'\n", "utf8");
  const started = Date.now();
  const cmd = discoverProjectTestCommand(root);
  assert.ok(Date.now() - started < 2_000, "discovery must not infinite-loop");
  assert.ok(cmd);
  assert.equal(cmd.command, "pytest");
});

test("Q3A: cancel with no test script does not persist post=done", async () => {
  const id = "t10-cancel-no-script";
  const root = fixtureRoot("cancel-no-script");
  writeFileSync(
    join(root, "package.json"),
    JSON.stringify({ name: "x" }),
    "utf8",
  );
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(
    sbtdValidate(id, { phase: "post" }, { cwd: root, signal: ac.signal }),
    (err) => {
      assert.equal(err?.name, "AbortError");
      return true;
    },
  );
  assert.equal(getSession(id).validate.post, undefined);
});

test("Q3A: injected runTests failed after abort does not persist post=blocked", async () => {
  const id = "t10-cancel-injected-fail";
  const root = fixtureRoot("cancel-injected");
  const ac = new AbortController();
  await assert.rejects(
    sbtdValidate(
      id,
      { phase: "post" },
      {
        cwd: root,
        signal: ac.signal,
        runTests: async () => {
          ac.abort();
          return { status: "failed", summary: "late fail after abort" };
        },
      },
    ),
    (err) => {
      assert.equal(err?.name, "AbortError");
      return true;
    },
  );
  assert.equal(getSession(id).validate.post, undefined);
});
