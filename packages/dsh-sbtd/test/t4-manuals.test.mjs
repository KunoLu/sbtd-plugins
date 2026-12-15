import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const manuals = join(pkgRoot, "manuals");
const PIN = "29c001ada4f97d0bdc90dbbc6824543b325efd49";
const script = join(pkgRoot, "scripts", "sync-manuals.sh");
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
const SOURCE_PATH_RE =
  /(?:templates|assets\/external-skills\/stable)\/skills\/([^/]+)\/(.+)$/;

function destFromSourcePath(sourcePath) {
  const match = sourcePath.match(SOURCE_PATH_RE);
  assert.ok(match, `sourcePath must be under a search root: ${sourcePath}`);
  return join(manuals, match[1], match[2]);
}

test("manuals whitelist and MANIFEST checksums", () => {
  const manifest = JSON.parse(
    readFileSync(join(manuals, "MANIFEST.json"), "utf8"),
  );
  assert.equal(manifest.sourceRevision, PIN);
  assert.equal(manifest.source, "KunoLu/640-skills");
  assert.equal(manifest.version, "2.3.0");
  const dirs = readdirSync(manuals, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  assert.deepEqual(dirs, [...WHITELIST].sort());
  const hashedDest = new Set();
  for (const file of manifest.files) {
    assert.equal(file.sourceRevision, PIN);
    const dest = destFromSourcePath(file.sourcePath);
    const rest = file.sourcePath.match(SOURCE_PATH_RE)[2];
    assert.ok(
      rest === "SKILL.md" || rest.startsWith("references/"),
      `MANIFEST must only list SKILL.md or references/: ${file.sourcePath}`,
    );
    assert.equal(statSync(dest).isFile(), true);
    const digest = createHash("sha256")
      .update(readFileSync(dest))
      .digest("hex");
    assert.equal(digest, file.sha256);
    hashedDest.add(dest);
  }
  for (const id of dirs) {
    const skillDir = join(manuals, id);
    assert.equal(hashedDest.has(join(skillDir, "SKILL.md")), true);
    const rootNames = readdirSync(skillDir).sort();
    const allowed = rootNames.includes("references")
      ? ["SKILL.md", "references"]
      : ["SKILL.md"];
    assert.deepEqual(
      rootNames,
      allowed,
      `${id} root must be SKILL.md and optional references/`,
    );
    if (allowed.includes("references")) {
      assert.equal(statSync(join(skillDir, "references")).isDirectory(), true);
    }
  }
  const skip = new Set(["node_modules", "dist"]);
  const stack = [pkgRoot];
  while (stack.length) {
    const dir = stack.pop();
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(entry.name)) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        stack.push(path);
        continue;
      }
      assert.notEqual(entry.name, "install.sh");
      assert.notEqual(entry.name, "onboard.py");
    }
  }
  assert.equal(dirs.length, 12);
  assert.ok(dirs.includes("sbtd-task"));
  assert.ok(!dirs.includes("trellis-workflow"));
  assert.ok(
    hashedDest.has(
      join(manuals, "sbtd-task", "references", "task-data.schema.json"),
    ),
    "task-data.schema.json must be covered by MANIFEST checksum verification",
  );
});
