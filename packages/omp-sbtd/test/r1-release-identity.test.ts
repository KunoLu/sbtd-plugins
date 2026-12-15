import { createHash } from "node:crypto";
import {
  cp,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  createNodeFileSystem,
  inspectPackageMetadata,
  type P0FileSystem,
  verifyEmbeddedKitReleaseIntegrity,
  verifyPluginReleaseArtifacts,
  writePluginSpdxSbom,
} from "../scripts/p0/release-validator.ts";
import { reviewedV230ReleaseProfile } from "../scripts/p0/reviewed-r1-release-profile.ts";
import type { EmbeddedKitManifestV2 } from "../src/kit/manifest.ts";
import { readReleaseFixture } from "./fixtures/release-fixtures.ts";

const packageRoot = fileURLToPath(new URL("../", import.meta.url));
const workspaceRoot = fileURLToPath(new URL("../../../", import.meta.url));
const stableRoot = "onboard/runtime/assets/external-skills/stable";
const ledgerPath = `${stableRoot}/MANIFEST.json`;
const stableNoticePath = `${stableRoot}/THIRD_PARTY_NOTICES.md`;
const adrPath = `${stableRoot}/skills/domain-modeling/ADR-FORMAT.md`;
const v230Root =
  "02f0b8991f8acaa5b7abb0371d6cea90aecffc91b349cae76a3bd4451e566d68";
const v230RawLedger =
  "e72cdfda274ae4246bf7cb1304915e963667c184d486521f9ae4079596449b0d";
const v230SemanticLedger =
  "7937868c77b6b6164346838e634c6cba415ef2345f7624f58f7430fe13d533df";
const pairedMessage =
  "The complete asset/overlay identity is not paired with its reviewed ledger/profile.";
const semanticMessage =
  "The complete retained source ledger is not the reviewed v2.3.0 identity.";
const overlayMessage =
  "The v2.3.0 overlay set is not the exact reviewed first-party identity.";
const canonicalMessage =
  "The v2.3.0 canonical source or projection contract is not the exact reviewed identity.";
const mhMessage =
  "Embedded Kit does not satisfy the schema-v2 projection integrity contract.";
const temporaryRoots: string[] = [];
const sha256 = (bytes: string | Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");
const jsonBytes = (value: unknown) =>
  Buffer.from(`${JSON.stringify(value, null, 2)}\n`);

const expectedKitLicenses: Readonly<Record<string, "Apache-2.0" | "MIT">> =
  reviewedV230ReleaseProfile.assetLicenses;

interface Ledger {
  schemaVersion: number;
  stableSet: string;
  promotedAt: string;
  repositories: Record<
    string,
    {
      url: string;
      revision: string;
      license: string;
      licenseFiles: Array<{ source: string; stablePath: string }>;
    }
  >;
  skills: Record<
    string,
    {
      repository: string;
      sourceSubpath: string;
      stablePath: string;
      treeSha256: string;
    }
  >;
}
interface Candidate {
  kit: Map<string, Buffer>;
  manifest: EmbeddedKitManifestV2;
  ledger: Ledger;
  report: {
    canonicalManifestSha256: string;
    generatedSha256: string;
    retainedProvenanceManifestSha256: string;
    [key: string]: unknown;
  };
}
interface Mutation {
  operation: "writeText" | "makeDirectory" | "move" | "remove";
  path: string;
  to?: string;
}

function required<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("Missing required fixture value");
  return value;
}
function ordered(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(ordered);
  if (value !== null && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, child]) => [key, ordered(child)]),
    );
  return value;
}
const semantic = (value: unknown) =>
  sha256(`${JSON.stringify(ordered(value), null, 2)}\n`);
function projectionClaim(manifest: EmbeddedKitManifestV2): string {
  return sha256(
    [
      ...Object.entries(manifest.assets)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([path, hash]) => `${path}\0${hash}`),
      ...Object.entries(manifest.overlayDigests)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([path, hash]) => `overlay:${path}\0${hash}`),
    ].join("\n"),
  );
}
function fromKit(kit: Map<string, Buffer>): Candidate {
  return {
    kit,
    manifest: JSON.parse(required(kit.get("manifest.json")).toString("utf8")),
    ledger: JSON.parse(required(kit.get(ledgerPath)).toString("utf8")),
    report: JSON.parse(
      required(kit.get("projection-report.json")).toString("utf8"),
    ),
  };
}
async function filePaths(root: string, prefix = ""): Promise<string[]> {
  const paths: string[] = [];
  for (const entry of await readdir(join(root, prefix), {
    withFileTypes: true,
  })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) paths.push(...(await filePaths(root, path)));
    else {
      expect(entry.isFile(), `regular fixture file: ${path}`).toBe(true);
      paths.push(path);
    }
  }
  return paths.sort();
}
async function actualV230Candidate(): Promise<Candidate> {
  const kitRoot = join(packageRoot, "kit");
  const manifestBytes = await readFile(join(kitRoot, "manifest.json"));
  expect(sha256(manifestBytes)).toBe(
    "484394aac052dbc49e9fd056739a44b4148aac93e5b28f02e2e176992d51de4f",
  );
  const manifest: EmbeddedKitManifestV2 = JSON.parse(
    manifestBytes.toString("utf8"),
  );
  expect(manifest.canonical.resolvedRevision).toBe(
    "29c001ada4f97d0bdc90dbbc6824543b325efd49",
  );
  expect(manifest.projection.generatedSha256).toBe(v230Root);
  expect(projectionClaim(manifest)).toBe(v230Root);
  expect(Object.keys(manifest.assets).sort()).toEqual(
    Object.keys(expectedKitLicenses).sort(),
  );
  expect(await filePaths(kitRoot)).toEqual(
    [
      ...Object.keys(expectedKitLicenses),
      "manifest.json",
      "projection-report.json",
    ].sort(),
  );
  const kit = new Map<string, Buffer>();
  for (const [path, expected] of Object.entries(manifest.assets)) {
    const bytes = await readFile(join(kitRoot, path));
    expect(sha256(bytes), path).toBe(expected);
    expect((await lstat(join(kitRoot, path))).mode & 0o777).toBe(0o644);
    kit.set(path, bytes);
  }
  const report = await readFile(join(kitRoot, "projection-report.json"));
  expect(sha256(report)).toBe(
    "fac6063ca868364771ea1c3a616feb2fc045922cd7eebcadee79b8cd3d6c4130",
  );
  kit.set("manifest.json", manifestBytes);
  kit.set("projection-report.json", report);
  const candidate = fromKit(kit);
  expect(sha256(required(kit.get(ledgerPath)))).toBe(v230RawLedger);
  expect(semantic(candidate.ledger)).toBe(v230SemanticLedger);
  expect(candidate.ledger.stableSet).toBe("2026-12-11.1");
  expect(Object.keys(candidate.ledger.repositories)).toHaveLength(4);
  expect(Object.keys(candidate.ledger.skills)).toHaveLength(14);
  return candidate;
}
function rebindClaims(
  candidate: Candidate,
  ledgerBytes = jsonBytes(candidate.ledger),
): void {
  const { kit, manifest, ledger, report } = candidate;
  kit.set(ledgerPath, ledgerBytes);
  const assets: Record<string, string> = {};
  for (const [path, bytes] of [...kit].sort(([a], [b]) => a.localeCompare(b))) {
    if (path === "manifest.json" || path === "projection-report.json") continue;
    assets[path] = sha256(bytes);
  }
  const overlays: Record<string, string> = {};
  for (const path of Object.keys(manifest.overlayDigests).sort()) {
    if (assets[path] !== undefined) overlays[path] = assets[path];
  }
  manifest.assets = assets;
  manifest.overlayDigests = overlays;
  manifest.targets = {
    "AGENTS.global.md": required(assets["AGENTS.global.md"]),
    "AGENTS.project-root.md": required(assets["AGENTS.project-root.md"]),
    "AGENTS.project-omp.md": required(assets["AGENTS.project-omp.md"]),
  };
  manifest.profileCatalogSha256 = required(assets["catalog.json"]);
  manifest.retainedProvenance = {
    stableSet: ledger.stableSet,
    manifestSha256: required(assets[ledgerPath]),
    repositories: Object.fromEntries(
      Object.entries(ledger.repositories).map(
        ([name, { licenseFiles: _licenseFiles, ...repository }]) => [
          name,
          repository,
        ],
      ),
    ),
    skills: structuredClone(ledger.skills),
  };
  const root = projectionClaim(manifest);
  manifest.projection = { ...manifest.projection, generatedSha256: root };
  report.generatedSha256 = root;
  report.canonicalManifestSha256 = manifest.canonical.manifestSha256;
  report.retainedProvenanceManifestSha256 =
    manifest.retainedProvenance.manifestSha256;
  kit.set("manifest.json", jsonBytes(manifest));
  kit.set("projection-report.json", jsonBytes(report));
}
function mutateNoticeByte(candidate: Candidate, path: string): void {
  const original = required(candidate.kit.get(path));
  const target = Buffer.from("mattpocock/skills");
  const index = original.indexOf(target);
  expect(index).toBeGreaterThanOrEqual(0);
  const mutated = Buffer.from(original);
  mutated[index] = "n".charCodeAt(0);
  expect(mutated.equals(original)).toBe(false);
  candidate.kit.set(path, mutated);
}
async function snapshot(
  root: string,
): Promise<Array<{ path: string; sha256: string }>> {
  const paths = await filePaths(root);
  return Promise.all(
    paths.map(async (path) => ({
      path,
      sha256: sha256(await readFile(join(root, path))),
    })),
  );
}
async function scaffold(candidate: Candidate): Promise<Fixture> {
  const root = await mkdtemp(join(tmpdir(), "kpi-v230-identity-"));
  temporaryRoots.push(root);
  const pluginRoot = join(root, "plugin");
  const upstreamRoot = join(pluginRoot, "upstream");
  const kitRoot = join(pluginRoot, "kit");
  await Promise.all([
    mkdir(upstreamRoot, { recursive: true }),
    mkdir(kitRoot, { recursive: true }),
    mkdir(join(pluginRoot, "validation/p0"), { recursive: true }),
    mkdir(join(root, "unrelated-destination")),
  ]);
  await Promise.all([
    ...["package.json", "LICENSE"].map((path) =>
      cp(join(workspaceRoot, path), join(root, path)),
    ),
    ...["package.json", "LICENSE"].map((path) =>
      cp(join(packageRoot, "upstream", path), join(upstreamRoot, path)),
    ),
    ...[
      "package.json",
      "plugin.json",
      "LICENSE",
      "README.md",
      "README.zh.md",
      "SECURITY.md",
      "CHANGELOG.md",
      "CHANGELOG.zh.md",
      "validation/p0/compatibility.v2.json",
      "skills",
      "dist",
      "src",
    ].map((path) =>
      cp(join(packageRoot, path), join(pluginRoot, path), { recursive: true }),
    ),
    ...[...candidate.kit].map(async ([path, bytes]) => {
      const target = join(kitRoot, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, bytes);
    }),
  ]);
  const topNotice = required(candidate.kit.get("THIRD_PARTY_NOTICES.md"))
    .toString("utf8")
    .replaceAll(
      "Retained license: onboard/runtime/",
      "Retained license: kit/onboard/runtime/",
    )
    .replaceAll(
      "Retained notice: onboard/runtime/",
      "Retained notice: kit/onboard/runtime/",
    );
  await writeFile(join(pluginRoot, "THIRD_PARTY_NOTICES.md"), topNotice);
  await writeFile(
    join(root, "unrelated-destination/keep.bin"),
    Buffer.from([0, 255, 13, 10, 83, 66, 84, 68]),
  );
  const actual = createNodeFileSystem();
  const mutations: Mutation[] = [];
  const files: P0FileSystem = {
    ...actual,
    writeText: async (path, text) => {
      mutations.push({ operation: "writeText", path });
      await actual.writeText(path, text);
    },
    makeDirectory: async (path) => {
      mutations.push({ operation: "makeDirectory", path });
      await actual.makeDirectory(path);
    },
    move: async (path, to) => {
      mutations.push({ operation: "move", path, to });
      await actual.move(path, to);
    },
    remove: async (path) => {
      mutations.push({ operation: "remove", path });
      await actual.remove(path);
    },
  };
  return {
    root,
    input: { workspaceRoot: root, pluginRoot, upstreamRoot, files },
    kitRoot,
    sbomPath: join(pluginRoot, "SBOM.spdx.json"),
    mutations,
  };
}
interface Fixture {
  root: string;
  input: {
    workspaceRoot: string;
    pluginRoot: string;
    upstreamRoot: string;
    files: P0FileSystem;
  };
  kitRoot: string;
  sbomPath: string;
  mutations: Mutation[];
}
async function metadataAndMH(f: Fixture) {
  await expect(inspectPackageMetadata(f.input)).resolves.toMatchObject({
    plugin: { license: "Apache-2.0" },
  });
  return verifyEmbeddedKitReleaseIntegrity({
    kitRoot: f.kitRoot,
    files: f.input.files,
  });
}
async function rejectWithoutMutation(
  f: Fixture,
  failure: { code: string; message: string },
  releaseRoots: readonly ("source-package" | "staged-promotion")[] = [
    "source-package",
  ],
): Promise<void> {
  const before = await snapshot(f.root);
  for (const releaseRoot of releaseRoots) {
    await expect(
      writePluginSpdxSbom({ ...f.input, releaseRoot }),
    ).rejects.toMatchObject({ name: "P0ValidationError", ...failure });
    expect(f.mutations).toEqual([]);
    await expect(stat(f.sbomPath)).rejects.toMatchObject({ code: "ENOENT" });
  }
  expect(await snapshot(f.root)).toEqual(before);
}
async function rejectCoherent(
  candidate: Candidate,
  message: string,
  releaseRoots?: readonly ("source-package" | "staged-promotion")[],
): Promise<void> {
  const f = await scaffold(candidate);
  const mh = await metadataAndMH(f);
  expect(mh.projection.generatedSha256).toBe(
    candidate.manifest.projection.generatedSha256,
  );
  await rejectWithoutMutation(
    f,
    { code: "LICENSE_MISMATCH", message },
    releaseRoots,
  );
}

afterEach(async () => {
  await Promise.all(
    temporaryRoots
      .splice(0)
      .map((root) => rm(root, { force: true, recursive: true })),
  );
});

describe("exact reviewed v2.3.0 release identity", () => {
  it("real source writer -> real verifier -> strict stage uses identical v2.3.0 bytes and exact SPDX mapping", async () => {
    const candidate = await actualV230Candidate();
    const f = await scaffold(candidate);
    expect((await metadataAndMH(f)).projection.generatedSha256).toBe(v230Root);
    const before = await snapshot(f.root);
    expect(
      sha256(
        await readFile(join(f.input.pluginRoot, "THIRD_PARTY_NOTICES.md")),
      ),
    ).toBe("9bfbe59c901d8b9b95747940e002aa86273a515fcb961e088b75e6812a88ac70");
    const inventory = [];
    for (const path of await filePaths(f.input.pluginRoot)) {
      if (
        !(
          path.startsWith("kit/") ||
          path.startsWith("dist/") ||
          path.startsWith("skills/") ||
          [
            "plugin.json",
            "LICENSE",
            "README.md",
            "README.zh.md",
            "SECURITY.md",
            "CHANGELOG.md",
            "CHANGELOG.zh.md",
            "THIRD_PARTY_NOTICES.md",
            "validation/p0/compatibility.v2.json",
          ].includes(path)
        )
      )
        continue;
      const kitPath = path.slice("kit/".length);
      const license =
        !path.startsWith("kit/") ||
        ["manifest.json", "projection-report.json"].includes(kitPath)
          ? "Apache-2.0"
          : required(expectedKitLicenses[kitPath]);
      inventory.push({
        path,
        sha256: sha256(await readFile(join(f.input.pluginRoot, path))),
        license,
      });
    }
    inventory.sort((a, b) => a.path.localeCompare(b.path));
    expect(inventory.filter((file) => file.license === "MIT")).toHaveLength(44);
    const plugin = JSON.parse(
      await readFile(join(f.input.pluginRoot, "package.json"), "utf8"),
    ) as { name: string; version: string };
    const expectedSource = semantic({
      plugin: { name: plugin.name, version: plugin.version },
      kit: { generatedSha256: v230Root },
      files: inventory,
    });
    const written = await writePluginSpdxSbom(f.input);
    const bytes = await readFile(f.sbomPath);
    expect(written).toEqual({
      sourceTreeSha256: expectedSource,
      sbomSha256: sha256(bytes),
    });
    expect(f.mutations).toEqual([{ operation: "writeText", path: f.sbomPath }]);
    const sbom: {
      documentNamespace: string;
      files: Array<{
        fileName: string;
        checksums: unknown[];
        licenseConcluded: string;
        licenseInfoInFiles: string[];
      }>;
    } = JSON.parse(bytes.toString("utf8"));
    expect(sbom.documentNamespace).toBe(
      `https://kpi.local/spdx/${expectedSource}`,
    );
    expect(sbom.files).toHaveLength(inventory.length);
    expect(sbom.files.map((file) => file.fileName)).toEqual(
      inventory.map((file) => `./${file.path}`),
    );
    for (const item of inventory)
      expect(
        sbom.files.find((file) => file.fileName === `./${item.path}`),
      ).toMatchObject({
        checksums: [{ algorithm: "SHA256", checksumValue: item.sha256 }],
        licenseConcluded: item.license,
        licenseInfoInFiles: [item.license],
      });
    await expect(verifyPluginReleaseArtifacts(f.input)).resolves.toEqual(
      written,
    );
    expect(f.mutations).toHaveLength(1);
    const staged = await writePluginSpdxSbom({
      ...f.input,
      releaseRoot: "staged-promotion",
    });
    expect(staged).toEqual(written);
    expect(await readFile(f.sbomPath)).toEqual(bytes);
    expect(f.mutations).toEqual([
      { operation: "writeText", path: f.sbomPath },
      { operation: "writeText", path: f.sbomPath },
    ]);
    await expect(verifyPluginReleaseArtifacts(f.input)).resolves.toEqual(
      written,
    );
    expect(f.mutations).toHaveLength(2);
    expect(
      (await snapshot(f.root)).filter(
        (file) => file.path !== "plugin/SBOM.spdx.json",
      ),
    ).toEqual(before);
  });

  it("unknown root with known non-overlay ADR and unchanged reviewed ledger reaches the paired gate", async () => {
    const candidate = await actualV230Candidate();
    expect(candidate.manifest.overlayDigests[adrPath]).toBeUndefined();
    candidate.kit.set(
      adrPath,
      Buffer.concat([
        required(candidate.kit.get(adrPath)),
        Buffer.from("\nUnreviewed ADR content.\n"),
      ]),
    );
    rebindClaims(candidate);
    expect(sha256(required(candidate.kit.get(ledgerPath)))).toBe(v230RawLedger);
    expect(semantic(candidate.ledger)).toBe(v230SemanticLedger);
    expect(candidate.manifest.projection.generatedSha256).not.toBe(v230Root);
    await rejectCoherent(candidate, pairedMessage);
  });

  it("raw ledger reorder retains semantic identity but reaches the paired gate", async () => {
    const candidate = await actualV230Candidate();
    const raw = Buffer.from(
      `${JSON.stringify(Object.fromEntries(Object.entries(candidate.ledger).reverse()), null, 4)}\n`,
    );
    expect(semantic(JSON.parse(raw.toString("utf8")))).toBe(v230SemanticLedger);
    expect(sha256(raw)).not.toBe(v230RawLedger);
    rebindClaims(candidate, raw);
    expect(candidate.manifest.projection.generatedSha256).not.toBe(v230Root);
    await rejectCoherent(candidate, pairedMessage);
  });

  it.each([
    "THIRD_PARTY_NOTICES.md",
    stableNoticePath,
  ])("unbound single-byte %s tamper fails MH without any mutation", async (path) => {
    const candidate = await actualV230Candidate();
    mutateNoticeByte(candidate, path);
    const f = await scaffold(candidate);
    await expect(inspectPackageMetadata(f.input)).resolves.toMatchObject({
      plugin: { license: "Apache-2.0" },
    });
    await expect(
      verifyEmbeddedKitReleaseIntegrity({
        kitRoot: f.kitRoot,
        files: f.input.files,
      }),
    ).rejects.toMatchObject({
      code: "PACKAGE_CONTENT_INVALID",
      message: mhMessage,
    });
    await rejectWithoutMutation(f, {
      code: "PACKAGE_CONTENT_INVALID",
      message: mhMessage,
    });
  });

  it.each([
    "THIRD_PARTY_NOTICES.md",
    stableNoticePath,
  ])("coherent single-byte %s tamper reaches the paired gate", async (path) => {
    const candidate = await actualV230Candidate();
    mutateNoticeByte(candidate, path);
    rebindClaims(candidate);
    expect(semantic(candidate.ledger)).toBe(v230SemanticLedger);
    await rejectCoherent(candidate, pairedMessage);
  });

  it.each([
    "owner",
    "pin",
    "extra-repository",
    "extra-skill",
  ])("coherent wrong %s fails the complete v2.3.0 semantic gate", async (attack) => {
    const candidate = await actualV230Candidate();
    if (attack === "owner")
      required(candidate.ledger.skills.grilling).repository = "ponytail";
    else if (attack === "pin") {
      const repository = required(
        candidate.ledger.repositories["mattpocock-skills"],
      );
      const revision = "2222222222222222222222222222222222222222";
      candidate.kit.set(
        "THIRD_PARTY_NOTICES.md",
        Buffer.from(
          required(candidate.kit.get("THIRD_PARTY_NOTICES.md"))
            .toString("utf8")
            .replaceAll(repository.revision, revision),
        ),
      );
      repository.revision = revision;
    } else if (attack === "extra-repository")
      candidate.ledger.repositories.unreviewed = structuredClone(
        required(candidate.ledger.repositories["mattpocock-skills"]),
      );
    else
      candidate.ledger.skills.unreviewed = structuredClone(
        required(candidate.ledger.skills.grilling),
      );
    rebindClaims(candidate);
    expect(semantic(candidate.ledger)).not.toBe(v230SemanticLedger);
    await rejectCoherent(candidate, semanticMessage);
  });

  it("v2.3.0 ledger cannot borrow the old global overlay even with coherent claims", async () => {
    const candidate = await actualV230Candidate();
    const old = await readReleaseFixture("old");
    const global = required(old.get("AGENTS.global.md"));
    expect(sha256(global)).toBe(
      "7c21a5989aaa8bf3b658c3c28d56e30862ead5e70a2ad72520a95a23bd2694ea",
    );
    candidate.kit.set("AGENTS.global.md", global);
    rebindClaims(candidate);
    expect(semantic(candidate.ledger)).toBe(v230SemanticLedger);
    await rejectCoherent(candidate, overlayMessage);
  });

  it.each([
    "old",
    "mixed",
    "domain",
  ] as const)("%s ledger cannot borrow the new v2.3.0 global overlay", async (profile) => {
    const candidate = fromKit(await readReleaseFixture(profile));
    const v230 = await actualV230Candidate();
    candidate.kit.set(
      "AGENTS.global.md",
      required(v230.kit.get("AGENTS.global.md")),
    );
    rebindClaims(candidate);
    await rejectCoherent(
      candidate,
      "Overlay has no reviewed first-party license identity: AGENTS.global.md",
      profile === "old"
        ? ["source-package"]
        : ["source-package", "staged-promotion"],
    );
  });

  it.each([
    "extra",
    "missing",
  ])("%s asset in a known first-party prefix is not admitted", async (attack) => {
    const candidate = await actualV230Candidate();
    if (attack === "extra")
      candidate.kit.set(
        "onboard/runtime/unreviewed.md",
        Buffer.from("No prefix license default.\n"),
      );
    else candidate.kit.delete("onboard/runtime/templates/skills/home/NOTICE");
    rebindClaims(candidate);
    await rejectCoherent(candidate, pairedMessage);
  });

  it("extra unbound disk asset is rejected by exact inventory mapping", async () => {
    const candidate = await actualV230Candidate();
    const f = await scaffold(candidate);
    await writeFile(
      join(f.kitRoot, "onboard/runtime/unreviewed.md"),
      "Not a reviewed asset.\n",
    );
    expect((await metadataAndMH(f)).projection.generatedSha256).toBe(v230Root);
    await rejectWithoutMutation(f, {
      code: "LICENSE_MISMATCH",
      message:
        "Inventoried Kit file is unbound or differs from its classified asset: onboard/runtime/unreviewed.md",
    });
  });

  it.each([
    "canonical-tree",
    "transform",
    "projection-policy",
  ])("%s must match the exact canonical v2.3.0 contract", async (attack) => {
    const candidate = await actualV230Candidate();
    if (attack === "canonical-tree")
      candidate.manifest.canonical.sourceTreeSha256 = "0".repeat(64);
    else if (attack === "transform")
      candidate.manifest.canonical.transformVersion = "unreviewed-transform";
    else candidate.manifest.projection.policySha256 = "0".repeat(64);
    rebindClaims(candidate);
    expect(candidate.manifest.projection.generatedSha256).toBe(v230Root);
    await rejectCoherent(candidate, canonicalMessage);
  });

  it("strict stage rejects a changed Home NOTICE with a coherent asset digest", async () => {
    const candidate = await actualV230Candidate();
    const path = "onboard/runtime/templates/skills/home/NOTICE";
    const notice = required(candidate.kit.get(path));
    candidate.kit.set(
      path,
      Buffer.concat([notice, Buffer.from("\nUnreviewed attribution\n")]),
    );
    rebindClaims(candidate);
    const f = await scaffold(candidate);
    await expect(
      writePluginSpdxSbom({ ...f.input, releaseRoot: "staged-promotion" }),
    ).rejects.toMatchObject({
      code: "LICENSE_MISMATCH",
      message: expect.stringContaining(path),
    });
  });

  it("strict stage checks package notice bytes even for the exact approved v2.3.0 Kit", async () => {
    const f = await scaffold(await actualV230Candidate());
    const path = join(f.input.pluginRoot, "THIRD_PARTY_NOTICES.md");
    const notice = await readFile(path, "utf8");
    const changed = notice.replace("mattpocock/skills", "unreviewed/skills");
    expect(changed).not.toBe(notice);
    await writeFile(path, changed);
    const before = await snapshot(f.root);
    expect((await metadataAndMH(f)).projection.generatedSha256).toBe(v230Root);
    await expect(
      writePluginSpdxSbom({ ...f.input, releaseRoot: "staged-promotion" }),
    ).rejects.toMatchObject({
      code: "LICENSE_MISMATCH",
      message:
        "The staged root notice is not the exact embedded Kit attribution.",
    });
    expect(f.mutations).toEqual([]);
    await expect(stat(f.sbomPath)).rejects.toMatchObject({ code: "ENOENT" });
    expect(await snapshot(f.root)).toEqual(before);
  });
});
