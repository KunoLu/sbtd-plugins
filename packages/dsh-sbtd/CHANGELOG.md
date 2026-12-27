# Changelog

All notable changes to `@kunolu/dsh-sbtd` are documented here. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); newest
first. Chinese mirror: [CHANGELOG.zh.md](CHANGELOG.zh.md).

## [0.2.0-rc.5] - 2026-12-15

### Changed

- Aligned the bundled manuals to `640-skills v2.3.0`
  (`29c001ada4f97d0bdc90dbbc6824543b325efd49`): 10 files updated and
  9 byte-identical across the same 12-skill whitelist.
- Pinned the development host to `@deepseek-ai/dsh@0.3.0-rc.2` and added it
  to the REQUIRED compatibility matrix without dropping existing rows.
  Both host declarations still use `>=0.2.0-rc.2 <0.4.0-0`.

### Installation note

- npm's default peer resolution can raise `ERESOLVE` for cross-patch or
  cross-minor prerelease hosts such as `@deepseek-ai/dsh@0.2.1-rc.2` and
  `@deepseek-ai/dsh@0.3.0-rc.2`. Use the DSH plugin manager or pnpm instead.

### Release verification

- Changes merged in [PR #137](https://github.com/KunoLu/sbtd-plugins/pull/137) (`ffda1df`).
  [Manuals pin CI](https://github.com/KunoLu/sbtd-plugins/actions/runs/49578444706)
  passed on the PR; it is not the release host-compat gate.
- [Published on npm](https://www.npmjs.com/package/@kunolu/dsh-sbtd/v/0.2.0-rc.5)
  at `2026-12-15T23:37:14.832Z`. Both `next` and `latest` pointed to this RC
  when checked on 2026-12-16. Registry tarball `shasum`: `8798b41e849899adac54596c7665482cd1660dc1`;
  SHA-256: `50611dbff9fcba5881f730904e79036cba97e0e4480603b25bc369e4e1cf4caa`.
- The [GitHub Pre-release tag `dsh-sbtd-v0.2.0-rc.5`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.5)
  points to `dee1b94098a5dae313c921561247954738d7f71a` (PR #139).
  All REQUIRED cells passed in the [release host-compat gate, attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/49674691543/attempts/1)
  dispatched on `main` at that SHA. Its packed artifact has a different SHA-256
  (`35decc6c11788baaea75984beb6f02748329644728a8b6eba8793b24f8d27231`);
  the gate does not prove the npm tarball passed that matrix byte-for-byte.

### Post-release host compatibility verification

- On 2026-12-21, [PR #145](https://github.com/KunoLu/sbtd-plugins/pull/145)
  was squash-merged to `main` (`7e8cb71bfa1c72ee3dbf163ff6853901c39991f0`).
  It added `@deepseek-ai/dsh@0.3.0-rc.4` (`node: "^24.22.3"`) to the REQUIRED
  `pin-smoke` matrix in `.github/workflows/dsh-host-compat.yml` and updated
  `packages/dsh-sbtd/README.md`, `packages/dsh-sbtd/README.zh.md`, and
  `docs/spec/dsh-sbtd/frontend/index.md`. `devDependencies["@deepseek-ai/dsh"]`
  remains pinned to `0.3.0-rc.2`; the host range remains `>=0.2.0-rc.2 <0.4.0-0`.
- The cloud [`dsh-host-compat` run `50769995836`, attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/50769995836/attempts/1)
  was manually dispatched on `main` at `93dbdfca5c16fe9754d6c88e22895696e6bb6041`
  with `candidateDshVersions=0.3.0-rc.4`. All 7/7 jobs passed.
  `Advisory dsh 0.3.0-rc.4 × packed dsh-sbtd` ([job `156670440790`](https://github.com/KunoLu/sbtd-plugins/actions/runs/50769995836/job/156670440790))
  installed the packed plugin and passed the register smoke on Node `v24.24.0`
  with no peer dependency warnings (`register smoke ok 0.3.0-rc.4 0.2.0-rc.5`).
- On 2026-12-27, [PR #148](https://github.com/KunoLu/sbtd-plugins/pull/148)
  was squash-merged to `main` (`48e5fbe8d000573feb57cf36b1b66017f4dc6054`).
  It added `@deepseek-ai/dsh@0.3.0-rc.5` (`node: "^24.22.3"`) to the REQUIRED
  `pin-smoke` matrix in `.github/workflows/dsh-host-compat.yml` (six REQUIRED rows)
  and updated `packages/dsh-sbtd/README.md`, `packages/dsh-sbtd/README.zh.md`, and
  `docs/spec/dsh-sbtd/frontend/index.md`. `devDependencies["@deepseek-ai/dsh"]`
  remains pinned to `0.3.0-rc.2`; the host range remains `>=0.2.0-rc.2 <0.4.0-0`
  (`0.4.0-rc.1` is not included).
- The cloud [`dsh-host-compat` run `52064622336`, attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/52064622336/attempts/1)
  was manually dispatched on `main` at `e34fff4131020b050740ca222160289328ce2681`
  with `candidateDshVersions=0.3.0-rc.5`. All 8/8 jobs passed.
  `Advisory dsh 0.3.0-rc.5 × packed dsh-sbtd` ([job `160985474475`](https://github.com/KunoLu/sbtd-plugins/actions/runs/52064622336/job/160985474475))
  installed the packed plugin and passed the register smoke on Node `v24.24.0`
  with no peer dependency warnings (`register smoke ok 0.3.0-rc.5 0.2.0-rc.5`).
- No npm republish or dist-tag changes. This repository note is not part of
  the previously published `0.2.0-rc.5` npm tarball. The cloud matrix does not
  prove that tarball passed byte-for-byte, and does not certify interactive
  `dsh web` GUI approval behavior or the full peer range.

## [0.2.0-rc.4] - 2026-12-15

### Changed

- **Manuals aligned to `640-skills v2.2.0`** (`170dc77a44b4064defbe1d220d65bec926960d26`).
  The twelve-skill whitelist and nineteen files remain; text changes cover
  `book-ddd-distilled-modeling/SKILL.md` (glossary defaults to `GLOSSARY.md`
  while legacy `CONTEXT.md` stays read-only without automatic migration),
  `sbtd-task/SKILL.md`, `sbtd-task/references/methods.md`, and
  `sbtd-task/references/tooling.md` (replacing Graft with source/LSP/contract
  structural evidence and optional `ast-grep` / `rg`).
- **`sbtd_validate` structural evidence contract (Breaking):** replaced the
  retired `graft` and `graftEvidence` result fields with `structuralEvidence`
  (`status: "manual-check" | "skipped"`, `preferred: ["source", "LSP", "contract"]`,
  `optionalTools: ["ast-grep", "rg"]`, `summary`, optional `reason`). Empty
  results or exit 0 never prove no impact. Project test discovery, timeout,
  and `AbortSignal` cancellation semantics remain unchanged.
- **`sbtd_lessons` event evolution (Breaking on write):** replaced write event
  `"graft-mismatch"` with `"structural-mismatch"`. Calling `record` with
  `"graft-mismatch"` is refused with no file write; `match` and `read` retain
  read-only compatibility for historical `"graft-mismatch"` entries (queried
  either as `"graft-mismatch"` or `"structural-mismatch"`).
- **DSH `0.3.0-rc.1` host support:** expanded `peerDependencies["@deepseek-ai/dsh"]`
  and `engines.dsh` to `>=0.2.0-rc.2 <0.4.0-0`, bumped `devDependencies["@deepseek-ai/dsh"]`
  to `0.3.0-rc.1`, added `0.3.0-rc.1` to the REQUIRED `dsh-host-compat.yml`
  matrix alongside `0.2.0-rc.2` and `0.2.1-rc.2`, and updated the shared host
  smoke and `fu4-host-schema.test.mjs` to mount `@deepseek-ai/dsh-tool-registry-native`
  via `ctx.tools.setRoot` on `0.3.x` hosts while preserving `0.2.x` wiring.
- **Section wording:** updated `src/section.ts` to remove Graft wording and
  point to source / LSP / contract structural evidence (with optional `ast-grep` / `rg`).

### Removed

- **Breaking — Graft backend retired:** deleted `src/backends/graft.ts`,
  `test/t9-graft.test.mjs`, and the `sbtd_validate` Graft MCP bridge
  (`createToolsMcpBridge`, `bindBridgeOuter`, `bindBridgeSignal`, and the
  Graft-only `schemas` / `execute` hooks on `ToolsHost`).

### Deployment boundary

- **Graft retirement (`640-skills v2.2.0` boundary):** upgrading `@kunolu/dsh-sbtd`
  to `0.2.0-rc.4` does **not** uninstall, disconnect, or modify any existing
  Graft CLI, MCP server registration, or hook configuration on the host, and
  does not migrate or overwrite a project's legacy `docs/CONTEXT.md`.
- **Cross-prerelease npm peer resolution:** `npm install` with
  `@deepseek-ai/dsh@0.2.1-rc.2` or `@deepseek-ai/dsh@0.3.0-rc.1` can fail with
  `ERESOLVE` because npm's default peer solver omits cross-patch/cross-minor
  prereleases. Prefer pnpm or the `dsh` plugin manager path.

### Released

- Published on 2026-12-15 from [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135)
  squash-merged to `main` (`be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`), aligned
  to `KunoLu/640-skills` `v2.2.0` (`170dc77a44b4064defbe1d220d65bec926960d26`).
- Annotated tag & GitHub prerelease:
  [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4)
  (`194132b5 -> be099ddb`).
- npm: `@kunolu/dsh-sbtd@0.2.0-rc.4` published (`dist.shasum`:
  `54126b63c79f2c7d31aae78d81e25fa5125e86b2`; dist-tags `next = 0.2.0-rc.4` and
  `latest = 0.2.0-rc.4`).
- Cloud CI:
  [`dsh-host-compat`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464982214)
  PASSED (`main@be099ddb` `workflow_dispatch`);
  [`dsh-manuals-pin`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682067)
  PASSED (PR #135 `pull_request`, head `33101f05`, tree-identical to `be099ddb`).

## [0.2.0-rc.3] - 2026-11-18

### Changed

- Include [PR127](https://github.com/KunoLu/sbtd-plugins/pull/127): manuals pinned to
  `640-skills v2.1.0` / `3c835303c23d59d3157ca84121a92f1bd87d4997`.
  The twelve-skill whitelist and nineteen files remain; text changes are limited
  to `sbtd-task`, `domain-modeling`, `grilling`, and `to-tickets`.
- Retain the shared host smoke's initialization of the host-provided native
  executor where required. Existing assertions and the two REQUIRED hosts
  (`0.2.0-rc.2`, `0.2.1-rc.2`) remain; candidate `0.2.2-rc.3` must itself pass.
- Prepare matching package identity, English/Chinese documentation, and
  current-version release-state checks. Correct preparation text is allowed;
  a false current-version publication claim is rejected without rejecting
  historical rc.2 publication facts.
- Apply only the separately committed formatting and safe named-import/export
  ordering corrections to existing source. No runtime logic, host range,
  development pin, dependency, lockfile, or manuals pin changes in PR2.

### Released

- Annotated tag `dsh-sbtd-v0.2.0-rc.3`; GitHub prerelease published 2026-11-18 20:41:17 +08:00; npm publish 2026-11-18 20:28:55 +08:00; the 2026-11-26 lookup found dist-tags `next` and `latest` pointing to `0.2.0-rc.3`.

## [0.2.0-rc.2] - 2026-10-23

### Changed

- Documentation-only RC: English default `README.md` and Chinese mirror
  `README.zh.md`, with release-tag-pinned language switchers.
- No runtime or contract changes. The host range remains
  `>=0.2.0-rc.2 <0.3.0-0`; the development host stays pinned to
  `@deepseek-ai/dsh@0.2.0-rc.2`.

### Released

- Annotated tag `dsh-sbtd-v0.2.0-rc.2`; GitHub prerelease published 2026-10-23 17:55:13 +08:00; npm publish 2026-10-23 17:08:50 +08:00; dist-tags `next` and `latest` point to `0.2.0-rc.2`.

## [0.2.0-rc.1] - 2026-10-19

### Added

- **Graft analysis backend** (`sbtd_validate` pre/post phases). Read-only
  queries go through the already-wired managed launcher (default server
  name `sbtd-graft`), probed by the `mcp__<server>__graft_*` tool prefix;
  the backend calls `graft_check_freshness` and, gated on freshness,
  `graft_find_code`. The plugin never spawns, initializes, or configures
  Graft itself. Every unavailable path returns `status: "skipped"` with
  one of six reasons —
  `launcher-missing`, `version-unsupported`, `call-failed`,
  `guard-failed`, `graph-missing`, `graph-stale` — and never blocks plugin
  load. Under `strict` workflow mode a skipped Graft phase is reported as
  `graftEvidence: "未证明"` (unproven), never as passed. An empty graph
  result is not treated as proof of no impact.
- **sbtd-task read layer and layered workflow mode resolution.** Mode is
  resolved from: tool argument / host-injected `workflow_mode` → the
  `workflow_mode` field of the task file pointed at by the active-task
  pointer (read-only) → `default`. `sbtd_plan`, `sbtd_review`, and
  `sbtd_validate` now return `workflowMode` and `workflowModeSource`; the
  `/sbtd` status output shows them; hook notices carry the mode and its
  source layer. A missing pointer, missing/corrupt task file, or a branch
  mismatch falls back to `default` with the reason stated (branch mismatch
  additionally notes the task belongs to another branch) — no error, no
  load refusal.
- **Lessons v2.** Identity file is `.sbtd/developer` (`name=<name>`,
  `^[a-z0-9]+$`, never guessed; linked worktrees probe the main checkout
  read-only; symlinked identity sources are refused). Record resolution
  chain: existing `docs/lessons/index.md` layered store → existing
  `docs/spec/lessons.md` short entry → flat `docs/lessons.md` returns a
  migration skip (match/read still work) → otherwise a new
  `docs/lessons/` layered store is created. A legacy `.trellis` lessons
  tree is read-only, recognized by `.trellis/lessons/index.md` alone.
  Lesson event kind `gitnexus-mismatch` is renamed to `graft-mismatch`.
- **V4 host adaptation.** Pre-step notices are emitted with the V4 source
  kind `'dsh-sbtd'` while the legacy kind `'plugin:dsh-sbtd'` is still
  recognized on read; `runPreStep` preserves `startsRequestSeries` so the
  host's request-series semantics survive the decision round-trip.
- **sbtd-task manual** synced from `640-skills` `v2.0.2`
  (`1d82494d74f6df9bca7dccef2da409f87091883e`): `SKILL.md` plus the full
  `references/` tree including `task-data.schema.json`.
- **Two-row REQUIRED host-compat CI.** The `dsh-host-compat.yml` unit-pack
  gate now runs a pinned register smoke against both `@deepseek-ai/dsh`
  `0.2.0-rc.2` and `0.2.1-rc.2` (both REQUIRED, `workflow_dispatch`, red
  stops the line).

### Changed

- **Host range.** `peerDependencies["@deepseek-ai/dsh"]` and
  `engines.dsh` carry the same range `>=0.2.0-rc.2 <0.3.0-0`; the
  devDependency stays exactly pinned at `0.2.0-rc.2`. dsh 0.2.0-rc.2
  checks only `peerDependencies`; from 0.2.1-rc.2 on, `engines.dsh`
  decides and peers are ignored — the two fields must therefore match.
- **`sbtd_validate` contract field rename:** the analysis result field
  `gitnexus` is now `graft` (same `AnalysisResult` shape:
  `ok | skipped | advisory` + `summary` + optional `reason`). No dual
  field is kept; migrate consumers to `graft`.
- **Mode-gated enforcement.** Under `strict`: production edits without a
  plan still ask, and failed required book gates still deny. Under
  `default`/`lite`: the no-plan edit still asks, but a failed required
  book gate downgrades to an injected notice and does not block. The
  sbtd section text is now neutral static wording describing both
  behaviors instead of unconditional enforcement language.
- **Draft-only planning tools.** `sbtd_spec`, `sbtd_tickets`, and
  task-artifact writes no longer touch `.trellis/**`, `.sbtd/**`,
  `ai/tasks/**`, or any task file — they return drafts only. The task
  record writer stays sbtd-task's TaskStore.
- **Manuals supply chain.** `sync-manuals.sh` is pinned to `640-skills`
  `v2.0.2` (`1d82494d`); the MANIFEST now records a per-file sha256 for
  every synced file, and the byte-compare test covers the non-Markdown
  `task-data.schema.json`. The five `book-*` manuals are refreshed to the
  same pin.

### Removed

- **Trellis backend** and **GitNexus backend**, including the
  `trellis-workflow` manual. The plugin no longer writes `.trellis/**`
  artifacts; legacy `.trellis` lessons trees remain readable (see Lessons
  v2 above).

### Deployment boundary

- `npm install` of this plugin together with `@deepseek-ai/dsh@0.2.1-rc.2`
  can fail with `ERESOLVE`: npm's default peer resolution does not apply
  `includePrerelease`, so a prerelease peer range does not satisfy across
  patch-level prereleases (`0.2.0-rc.2` vs `0.2.1-rc.2`). The pnpm
  host-compat REQUIRED rows for both `0.2.0-rc.2` and `0.2.1-rc.2` pass.
- **The supported range stays `>=0.2.0-rc.2 <0.3.0-0`** — no retreat.
  Prefer installing via pnpm or the dsh plugin manager path; npm users on
  `@deepseek-ai/dsh@0.2.1-rc.2` may need a dependency override (e.g.
  `overrides` in `package.json`) to resolve the peer.

## [0.1.0-rc.3] - 2026-09-19

### Changed

- Synced manuals to `640-skills` `v1.0.15`
  (`bc8eec1549928fb0966254751b96b611b6334183`).
- Lesson writes resolve the author's split name from `.trellis/.developer`
  or the main worktree, append within that author's markers, and use
  `LESSON-YYYYMMDD-<name>-<slug>` IDs.

### Fixed

- Lesson lookup matches exact headings rather than longer-ID prefixes;
  topic fallback uses the enclosing author marker. Sanitization neutralizes
  forged lesson markers so content cannot escape its author's block.

## [0.1.0-rc.2] - 2026-09-13

### Added

- `sbtd_clarify`, `sbtd_spec`, `sbtd_tickets`, `sbtd_validate`, `sbtd_bdd`,
  `sbtd_e2e`, and `sbtd_lessons`, plus the human-facing `/sbtd` command.
- Trellis filesystem primitives, optional GitNexus analysis, and Maestro
  preflight support.

### Fixed

- Permit remediation writes while legacy/refactor gates require a safety
  seam or refactoring; enforce legacy review before refactoring.
- Preserve gate facts across replans and bind them to the matching set.
- Omit null `output.schema` values from clarify/spec/tickets results for
  host compatibility.

## [0.1.0-rc.1] - 2026-09-04

### Added

- Initial npm release for `@deepseek-ai/dsh@0.1.1-rc.2`, with a Chinese
  `sbtd` section, session state and handoff restoration.
- `sbtd_plan` and `sbtd_review`, plus `tools/pre-execute` and
  `agent/pre-step` hooks enforcing the Book Gate Plan.
- Read-only manuals synced from `640-skills` `v1.0.13`
  (`f8aa0d7225a26c5e00b81d2f1b05121108e63630`).
