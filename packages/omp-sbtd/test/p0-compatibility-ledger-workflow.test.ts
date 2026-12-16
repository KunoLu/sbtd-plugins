// Trace: features/p0-conformance-release.feature, 送验 subject 字节必须匹配账本摘要.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { parse } from "yaml";

const workflow = parse(
  readFileSync(
    new URL(
      "../../../.github/workflows/omp-compatibility-ledger-validate.yml",
      import.meta.url,
    ),
    "utf8",
  ),
) as {
  jobs: Record<string, { steps: { name: string; run?: string }[] }>;
};
const verifySubjects = workflow.jobs["content-validate"]?.steps.find(
  (step) => step.name === "Cryptographically verify new attestation bundles",
)?.run;
const evidence = "packages/omp-sbtd/validation/p0/evidence";
const bytes = "exact subject for this ledger slot";
const digest = createHash("sha256").update(bytes).digest("hex");
const head = "a".repeat(40);

it.each([
  "raw",
  "staged",
  "suffixed",
] as const)("Scenario: 送验 subject 字节必须匹配账本摘要 (%s)", (source) => {
  expect(verifySubjects).toBeTypeOf("string");
  const root = mkdtempSync(join(tmpdir(), "ledger-subjects-"));
  try {
    const stage = join(root, "pr-head-tree", evidence);
    const data = join(root, "pr-head-data");
    mkdirSync(stage, { recursive: true });
    mkdirSync(data);
    writeFileSync(join(root, "main-locators.txt"), "");
    const bundle = "bundle.json";
    writeFileSync(
      join(stage, bundle),
      "fixture, independent of signature verification",
    );
    writeFileSync(
      join(data, "compatibility-ledger.v1.json"),
      JSON.stringify({
        entries: [
          {
            provenance: {
              attestationBundleLocator: `validation/p0/evidence/${bundle}`,
              subjectDigests: { pluginTarball: digest },
            },
          },
        ],
      }),
    );
    // The stub treats either payload as signed by the bundle. Only the
    // workflow can ensure the verified payload is the requested ledger slot.
    writeFileSync(
      join(root, "gh"),
      `#!/usr/bin/env node
const { appendFileSync, readFileSync } = require("node:fs");
const args = process.argv.slice(2);
if (args[0] === "api" && args.at(-1) === process.env.EXPECTED_SUBJECT_URL) {
  if (process.env.SOURCE !== "raw") process.exit(1);
  process.stdout.write(readFileSync(process.env.FIXTURE_SUBJECT));
} else if (args[0] === "attestation" && args[1] === "verify") {
  appendFileSync(process.env.VERIFIED, readFileSync(args[2]));
} else process.exit(2);
`,
      { mode: 0o700 },
    );
    const payload =
      source === "raw"
        ? join(root, "subject")
        : join(stage, source === "suffixed" ? `${digest}.json` : digest);
    const verified = join(root, "verified");
    const run = (subject: string) => {
      if (source === "raw") rmSync(join(stage, digest), { force: true });
      writeFileSync(payload, subject);
      writeFileSync(verified, "");
      return spawnSync("bash", ["-s"], {
        input: verifySubjects,
        encoding: "utf8",
        env: {
          PATH: `${root}:${process.env.PATH ?? ""}`,
          GITHUB_REPOSITORY: "KunoLu/sbtd-plugins",
          HEAD_SHA: head,
          RUNNER_TEMP: root,
          SOURCE: source,
          EXPECTED_SUBJECT_URL: `repos/KunoLu/sbtd-plugins/contents/${evidence}/${digest}?ref=${head}`,
          FIXTURE_SUBJECT: payload,
          VERIFIED: verified,
        },
      });
    };
    const valid = run(bytes);
    expect(valid.status, valid.stderr).toBe(0);
    expect(readFileSync(verified, "utf8")).toBe(bytes);
    const wrong = run("different, also signed subject");
    expect(wrong.status).toBe(1);
    expect(wrong.stderr).toContain(`attested subject ${digest}`);
    expect(readFileSync(verified, "utf8")).toBe("");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
