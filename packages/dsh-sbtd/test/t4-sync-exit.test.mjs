import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const script = join(pkgRoot, "scripts", "sync-manuals.sh");
const fixtures = join(pkgRoot, "test", "fixtures", "sync-manuals");
const PIN = "170dc77a44b4064defbe1d220d65bec926960d26";
function whitelistFromScript(scriptPath) {
  const body = readFileSync(scriptPath, "utf8");
  const match = body.match(/^WHITELIST=\([\s\S]*?^\)/m);
  assert.ok(match, "WHITELIST assignment missing");
  const result = spawnSync(
    "bash",
    ["-c", match[0] + '\nprintf "%s\\n" "${WHITELIST[@]}"'],
    {
      encoding: "utf8",
    },
  );
  assert.equal(result.status, 0, result.stderr || "whitelist parse failed");
  return result.stdout.split("\n").filter(Boolean);
}
const WHITELIST = whitelistFromScript(script);

test("sync-manuals exits non-zero on missing source or SHA mismatch", () => {
  const missing = spawnSync("bash", [script, "/no/such/640-skills"], {
    encoding: "utf8",
  });
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /missing source/);
  const repoRoot = join(pkgRoot, "..", "..");
  const mismatch = spawnSync("bash", [script, repoRoot], { encoding: "utf8" });
  assert.notEqual(mismatch.status, 0);
  assert.match(mismatch.stderr, /SHA mismatch: got /);
  assert.match(
    mismatch.stderr,
    /expected 170dc77a44b4064defbe1d220d65bec926960d26/,
  );
});

function git(cwd, args) {
  const result = spawnSync(
    "git",
    ["-c", "user.name=t4", "-c", "user.email=t4@test", ...args],
    {
      cwd,
      encoding: "utf8",
    },
  );
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout.trim();
}

function layoutSkills(sourceRoot, extraRel, extraSrc) {
  const stub = join(fixtures, "SKILL.md");
  for (const id of WHITELIST) {
    const dir =
      id.startsWith("book-") || id === "sbtd-task"
        ? join(sourceRoot, "sbtd-workflow-onboard", "templates", "skills", id)
        : join(
            sourceRoot,
            "sbtd-workflow-onboard",
            "assets",
            "external-skills",
            "stable",
            "skills",
            id,
          );
    mkdirSync(dir, { recursive: true });
    cpSync(stub, join(dir, "SKILL.md"));
  }
  if (extraRel) {
    const dest = join(sourceRoot, extraRel);
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(extraSrc, dest);
  }
}

function initSourceRepo(t, label, extraRel, extraSrc, tweak) {
  const root = mkdtempSync(join(tmpdir(), `dsh-sbtd-${label}-`));
  t.after(() => {
    rmSync(root, { recursive: true, force: true });
  });
  git(root, ["init", "-q"]);
  layoutSkills(root, extraRel, extraSrc);
  if (tweak) tweak(root);
  git(root, ["add", "."]);
  git(root, ["commit", "-q", "-m", label]);
  const sha = git(root, ["rev-parse", "HEAD"]);
  return { root, sha };
}

function isolatedPkg(t, pin, corruptRel, { destAbsent = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), "dsh-sbtd-pkg-"));
  t.after(() => {
    rmSync(root, { recursive: true, force: true });
  });
  try {
    mkdirSync(join(root, "scripts"), { recursive: true });
    if (!destAbsent) {
      mkdirSync(join(root, "manuals"), { recursive: true });
      writeFileSync(join(root, "manuals", ".keep"), "\n");
    }
    let body = readFileSync(script, "utf8").replace(
      `PINNED_REVISION="${PIN}"`,
      `PINNED_REVISION="${pin}"`,
    );
    if (corruptRel) {
      body = body.replace(
        'rm -f "${DEST}/.sync-list"\nwrite_and_verify_manifest',
        `rm -f "\${DEST}/.sync-list"\nprintf x >> "\${DEST}/${corruptRel}"\nwrite_and_verify_manifest`,
      );
    }
    const isolatedScript = join(root, "scripts", "sync-manuals.sh");
    writeFileSync(isolatedScript, body, { mode: 0o755 });
    return { root, script: isolatedScript };
  } catch (err) {
    rmSync(root, { recursive: true, force: true });
    throw err;
  }
}

test("sync-manuals exits non-zero on copy-fail from in-repo fixture", (t) => {
  const source = initSourceRepo(
    t,
    "copy-fail",
    "sbtd-workflow-onboard/assets/external-skills/stable/skills/grill-me/references/install.sh",
    join(fixtures, "blocked-install.sh"),
  );
  const pkg = isolatedPkg(t, source.sha);
  try {
    const result = spawnSync("bash", [pkg.script, source.root], {
      encoding: "utf8",
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /copy fail:/);
    assert.equal(source.root.includes("/tmp/640-skills"), false);
  } finally {
    rmSync(source.root, { recursive: true, force: true });
    rmSync(pkg.root, { recursive: true, force: true });
  }
});

test("sync-manuals exits non-zero on checksum-fail from in-repo fixture", (t) => {
  const source = initSourceRepo(t, "checksum-fail");
  const pkg = isolatedPkg(t, source.sha, "grill-me/SKILL.md");
  try {
    const result = spawnSync("bash", [pkg.script, source.root], {
      encoding: "utf8",
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /checksum fail:/);
    assert.equal(source.root.includes("/tmp/640-skills"), false);
  } finally {
    rmSync(source.root, { recursive: true, force: true });
    rmSync(pkg.root, { recursive: true, force: true });
  }
});

test("sync-manuals preserves SKILL.md and non-Markdown schema blob bytes", (t) => {
  const nonewline = join(fixtures, "SKILL.nonewline.md");
  const schemaPath =
    "sbtd-workflow-onboard/templates/skills/sbtd-task/references/task-data.schema.json";
  const source = initSourceRepo(
    t,
    "ok-bytes",
    schemaPath,
    join(
      pkgRoot,
      "manuals",
      "sbtd-task",
      "references",
      "task-data.schema.json",
    ),
    (root) => {
      const sbtdTask = join(
        root,
        "sbtd-workflow-onboard",
        "templates",
        "skills",
        "sbtd-task",
        "SKILL.md",
      );
      cpSync(nonewline, sbtdTask);
    },
  );
  const pkg = isolatedPkg(t, source.sha);
  try {
    const result = spawnSync("bash", [pkg.script, source.root], {
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);
    const destSbtdTask = readFileSync(
      join(pkg.root, "manuals", "sbtd-task", "SKILL.md"),
    );
    const destBook = readFileSync(
      join(pkg.root, "manuals", "book-ddd-distilled-modeling", "SKILL.md"),
    );
    assert.notEqual(destSbtdTask[destSbtdTask.length - 1], 0x0a);
    assert.equal(destBook[destBook.length - 1], 0x0a);
    for (const rel of ["SKILL.md", "references/task-data.schema.json"]) {
      const blob = spawnSync("git", [
        "-C",
        source.root,
        "cat-file",
        "blob",
        `${source.sha}:sbtd-workflow-onboard/templates/skills/sbtd-task/${rel}`,
      ]);
      assert.equal(blob.status, 0, blob.stderr.toString());
      assert.deepEqual(
        readFileSync(join(pkg.root, "manuals", "sbtd-task", rel)),
        blob.stdout,
      );
    }
    assert.equal(source.root.includes("/tmp/640-skills"), false);
  } finally {
    rmSync(source.root, { recursive: true, force: true });
    rmSync(pkg.root, { recursive: true, force: true });
  }
});

test("sync-manuals promotes when manuals dest is absent", (t) => {
  const source = initSourceRepo(t, "dest-absent");
  const pkg = isolatedPkg(t, source.sha, undefined, { destAbsent: true });
  try {
    const result = spawnSync("bash", [pkg.script, source.root], {
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(join(pkg.root, "manuals", "MANIFEST.json")), true);
    assert.equal(
      existsSync(join(pkg.root, "manuals", "grill-me", "SKILL.md")),
      true,
    );
  } finally {
    rmSync(source.root, { recursive: true, force: true });
    rmSync(pkg.root, { recursive: true, force: true });
  }
});
