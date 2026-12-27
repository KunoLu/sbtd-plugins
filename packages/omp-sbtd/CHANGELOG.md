# Changelog

All notable changes to `@kunolu/omp-sbtd` are documented here. The format
follows Keep a Changelog; versions are release candidates until promotion.

Full Chinese mirror: [CHANGELOG.zh.md](CHANGELOG.zh.md).

## [0.2.0-rc.5] - 2026-12-15

### Changed

- Aligned the embedded Kit and Agent Plugin with `640-skills v2.3.0`
  (`29c001ada4f97d0bdc90dbbc6824543b325efd49`, stable set `2026-12-11.1`).
  Refreshed distribution manifests, SBOM, and license notices.
- The `ui` capability now requires both `impeccable` and `shadcn`.
  Retired `ui-ux-pro-max` and other removed upstream skills are no longer bundled.
- Onboard delivers `home` as a manual skill (option 1A). Invoke it with native `/skill:home <args>`;
  it is not an auto-suggested skill or a generated OMP command.
- Pinned development and the Linux/§4 host probes to OMP `19.6.1`.
  The host peer range remains `>=19.1.0 <20`. Local probe evidence does not
  confer compatibility certification.

### Release verification

- Changes merged in [PR #138](https://github.com/KunoLu/sbtd-plugins/pull/138) (`6014829`).
  The [Linux Host Event probe](https://github.com/KunoLu/sbtd-plugins/actions/runs/49614284421)
  passed on the PR; it does not replace trusted §4 acceptance.
- [Published on npm](https://www.npmjs.com/package/@kunolu/omp-sbtd/v/0.2.0-rc.5)
  at `2026-12-15T23:42:16.901Z`. Both `next` and `latest` pointed to this RC
  when checked on 2026-12-16. Registry tarball `shasum`: `1e770603d2aa90b12f4dbddaee12a9519cd3edf8`;
  SHA-256: `fc7b8e7bec0fa2d1a27feedd881ffdf74019f15c428bc74534cf057583bd3fcd`.
- The [GitHub Pre-release tag `omp-sbtd-v0.2.0-rc.5`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.5)
  points to `dee1b94098a5dae313c921561247954738d7f71a` (PR #139).
  The [trusted §4 gate, attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/49674727213/attempts/1)
  passed on `main` at that SHA with OMP `19.6.1`. Its packed artifact has a
  different SHA-256 (`f49c82c613e0d2674e1b893fe14371e45430b2865b90aba924b6f591424c2396`);
  §4 success is not proof on the exact npm bytes.

### Post-release compatibility certification

- After [PR #140](https://github.com/KunoLu/sbtd-plugins/pull/140) merged
  (`d2fbb4fb79104f64276cb73525cd5d55eb902a96`), the user dispatched
  [certification, attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/49748504608/attempts/1)
  from that SHA. The [ledger merged in PR #141](https://github.com/KunoLu/sbtd-plugins/blob/13c1791a9f7b5823c0624c48f987c483ec65869b/packages/omp-sbtd/validation/p0/compatibility-ledger.v1.json)
  records `certified` for the Registry tarball with exactly OMP `19.1.0`, `19.6.1`, and `19.7.0`.
  Runtime Capability and Command Surface passed; Host Event Surface passed with diagnostics.
  This evidence stays in the repository; it is not part of the previously published npm tarball
  and does not certify the entire peer range, interactive CLI/TUI, or model end-to-end behavior.
- The user also dispatched [ledger validation, attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/49750583027/attempts/1)
  on `main` at `7e2ace7c25772a70794e9f7fca478b8c2584f0e7` before [PR #141](https://github.com/KunoLu/sbtd-plugins/pull/141)
  merged. Both runs succeeded; neither has a recorded human environment approval.
  The user accepted that as a one-time exception for these attempts, not a policy change.
- **OMP `19.8.6` certified.** The [certification run `50752707256`, attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/50752707256/attempts/1)
  (`newRuntime=19.8.6`, 7/7 jobs succeeded) produced [PR #143](https://github.com/KunoLu/sbtd-plugins/pull/143)
  (HEAD `0980afdd7d3a0a21017fdbaf91551b1b73e8e661`). The
  [ledger validation run `50754770295`, attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/50754770295/attempts/1)
  succeeded (4/4 jobs), and `omp-compatibility-ledger-validate` reached `SUCCESS`
  before merge commit `fcb0976534188ea173fdc2ff5b9cd0b644471d30`. Both runs were
  manually dispatched on `main` at `6a19afc1db1f8d7543e37c3d933488d4989ad085`.
  KunoLu completed all three required environment approvals in the GitHub web UI:
  `omp-compatibility-certification` once and `omp-compatibility-ledger-status`
  separately for pending and final. No exception was used.
- The [merged ledger](https://github.com/KunoLu/sbtd-plugins/blob/fcb0976534188ea173fdc2ff5b9cd0b644471d30/packages/omp-sbtd/validation/p0/compatibility-ledger.v1.json)
  adds two `omp-extension-v2` `certified` entries: OMP `19.1.0` continues
  `9ee73759b6a69fccce690deff6d5203debb167660d1e4036dc33d862522cb1a9` with
  `b948484dea39301c3b3b0213c25774ab1233c675bb4627f656bab7618e113f06`;
  OMP `19.8.6` starts its chain with
  `88a6b5ced6ee31e1a933cd1e8fde0673dbaf6a69ebf0815172d51c6ee3496392` (`previousEntrySha256: null`).
  Both reused the published Registry tarball (SHA-256
  `fc7b8e7bec0fa2d1a27feedd881ffdf74019f15c428bc74534cf057583bd3fcd`).
  No npm republish or dist-tag change occurred. The certification does not
  cover the entire peer range, interactive CLI/TUI, or model end-to-end behavior.
- **OMP `19.8.14` certified.** The [certification run `52064243943`, attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/52064243943/attempts/1)
  (`newRuntime=19.8.14`, 7/7 jobs succeeded) was manually dispatched on `main` at
  `e34fff4131020b050740ca222160289328ce2681` and produced [PR #147](https://github.com/KunoLu/sbtd-plugins/pull/147)
  (HEAD `156e084528661947c749b70fef87bc3f0bb0f8c0`). The
  [ledger validation run `52067026387`, attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/52067026387/attempts/1)
  was manually dispatched on `main` at `48e5fbe8d000573feb57cf36b1b66017f4dc6054`
  and succeeded (4/4 jobs). `omp-compatibility-ledger-validate` reached `SUCCESS`
  before merge commit `884c73a2d7ef8a7c8b04a3553cb9cf3ce7f62f82` on 2026-12-27.
  KunoLu completed all three required environment approvals in the GitHub web UI:
  `omp-compatibility-certification` once and `omp-compatibility-ledger-status`
  separately for pending and final. No exception was used.
- The [merged ledger](https://github.com/KunoLu/sbtd-plugins/blob/884c73a2d7ef8a7c8b04a3553cb9cf3ce7f62f82/packages/omp-sbtd/validation/p0/compatibility-ledger.v1.json)
  (13 total entries) adds two `omp-extension-v2` `certified` entries: OMP `19.1.0` continues
  `b948484dea39301c3b3b0213c25774ab1233c675bb4627f656bab7618e113f06` with
  `27f79cbffffb9c11e1d44d64b81ce530d33ba31c11b8c29dd68c32655f342e22`;
  OMP `19.8.14` starts its chain with
  `cf7eddcafaa365ac64700f24a2b00150da5ddde608b02304d8cee7595e49dcbe` (`previousEntrySha256: null`).
  Both reused the published Registry tarball (SHA-256
  `fc7b8e7bec0fa2d1a27feedd881ffdf74019f15c428bc74534cf057583bd3fcd`).
  No npm republish or dist-tag change occurred. The certification does not
  cover the entire peer range, interactive CLI/TUI, or model end-to-end behavior.

## [0.2.0-rc.4] - 2026-12-15

### Breaking

- **OMP 19 host contract (`>=19.1.0 <20`).** Upgraded `peerDependencies` for
  `@oh-my-pi/pi-coding-agent` from `>=18 <19` to `>=19.1.0 <20` and pinned
  `devDependencies` to `19.1.0` (verified locally against pinned `19.1.0` and
  local `omp/19.6.1`). OMP 18.x and 17.x are out of range.
- **Complete removal of legacy Trellis, GitNexus, and Graft.** Removed all
  Trellis/GitNexus/Graft runtime code, overlays, rules
  (`no-trellis-init-outside-onboard`, `gitnexus-requires-mcp-and-index`),
  composite onboard CLI auto-install/MCP/bootstrap paths
  (`/sbtd onboard bootstrap`, `--trellis-user`, `--mcp gitnexus`), and
  `trellis`/`gitnexus` catalog capabilities.

### Added

- **Full upstream sync to `KunoLu/640-skills v2.2.0`.** Upgraded canonical
  vendor & lock to `170dc77a44b4064defbe1d220d65bec926960d26` (`stableSet`
  `2026-11-11.1`), retired temporary `r1-manuals` partial cherry-picking,
  added the 12 new `v2.2.0` Python scripts and official
  `assets/external-skills/notices/*`, and updated overlays, `THIRD_PARTY_NOTICES.md`,
  `SBOM.spdx.json`, and `package.json` `files` (including `CHANGELOG.zh.md`).
- **OMP 18.19+ global `AGENTS.md` path resolution.** Added
  `resolveActiveOmpAgentDirectory` mirroring upstream `sbtd_omp_sources.py`
  (`OMP_PROFILE` > `PI_PROFILE` > `PI_CODING_AGENT_DIR` > `PI_CONFIG_DIR`/`.omp`;
  named profiles ignore `PI_CODING_AGENT_DIR`; relative `PI_CODING_AGENT_DIR`
  resolves lexically against `cwd`).
- **Read-only `/sbtd doctor` `languageTooling` summary.** Added a strictly
  read-only language tooling inspection (`python`, `rust`, `typescript`, `go`,
  `julia`) reporting detected languages, PATH availability for built-in LSPs,
  and fixed `~/.omp/agent/{config.yml,lsp.yml}` readiness without ever writing
  host config or installing binaries.

### Changed

- **Python bridge & preflight (`v2.2.0`).** Updated `externalInstallResultSchema`
  to support `v2.2.0` single-root merged JSON, `transaction.status = "outcome-unknown"`,
  `transaction.retainedPaths`, `results[].phase = "prepare" | "preflight-legacy-identity" | "cleanup" | "transaction"`,
  and optional top-level `languageTooling` / `graftRetirement`. Updated
  `dependency-preflight.ts` to remove `sbtd_graft_deployment` and cover all
  new `v2.2.0` retirement/deployment/language-tooling/external-notice scripts.
- **OMP `19.1.0`–`19.6.x` event & tool-risk contract.** Updated `omp-extension-v2.ts`
  `.strict()` schemas for `before_agent_start.reason` (`prompt` | `revive`),
  optional `parentToolCallId` on `tool_call` / `tool_result`, optional
  `approvalId` / `by` on `tool_approval_resolved` (emitted by `omp/19.6.1`),
  and optional `19.1.0` metadata keys on `credential_disabled` (still projecting
  only `{ type, provider }`), and registered new OMP 19.x built-in tools
  (`find`, `wait`, `context_notes`, `new_context`, `manage_skill`) in
  `src/tool-risk/index.ts`.
- **CI, harness & compatibility metadata.** Updated `compatibility.v2.json`,
  `omp-runtime-linux-probe.yml`, `omp-section4-publish-gate.yml`,
  `omp-compatibility-certification.yml` (migrated from legacy `17.x` to `19.x`,
  `--minimum 19.1.0`), `scripts/p0/host-event/*` target version constants and
  `19.x` harness flags (`--no-extensions --no-lsp`, `## Goal` handoff stub),
  and hardened `resolveDevelopmentRuntimeVersionFromLockfile` to parse pnpm 11
  peer-dependency version suffixes (for example `19.1.0(yauzl@3.4.0)`).

### Released

- Published on 2026-12-15 from [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135)
  squash-merged to `main` (`be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`), aligned
  to `KunoLu/640-skills` `v2.2.0` (`170dc77a44b4064defbe1d220d65bec926960d26`).
- Annotated tag & GitHub prerelease:
  [`omp-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.4)
  (`8e9db52a -> be099ddb`).
- npm: `@kunolu/omp-sbtd@0.2.0-rc.4` published (`dist.shasum`:
  `5321d5d4a36895c9ff725dec4ae7e5393353c98e`; dist-tags `next = 0.2.0-rc.4` and
  `latest = 0.2.0-rc.4`).
- Cloud CI:
  [`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146)
  PASSED (`main@be099ddb` `workflow_dispatch`, covering four-command SDK/RPC
  acceptance without a Provider request);
  [`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029)
  PASSED (PR #135 `pull_request`, head `33101f05`, tree-identical to `be099ddb`).

## [0.2.0-rc.3] - 2026-11-26

### Changed

- Retain the exact reviewed old, mixed and domain-only projection/ledger
  pairings and add one closed R1 identity with its complete ledger, selection,
  source ownership and overlay set. R1 stage validation delegates to the strict
  release identity; the mutable old stage legal profile is unchanged.
  Unknown roots and unclassified assets remain fail-closed; per-file SPDX
  licenses preserve MIT versus Apache-2.0.
- Freeze complete historical test inputs, including outer package metadata,
  independently of the current generated/embedded Kit. Old release and
  promotion assertions no longer depend on a changing live-output fallback.
- Configure the generation/check entrypoints for the closed `r1-manuals`
  source selection with exact upstream `grilling` and `to-tickets` originals
  alongside the selected domain glossary and presentation reference.
  R1 is six source operations across four Skills,
  not a whole `640-skills` v2.1.0 sync; the canonical vendor/lock stays pinned
  to `1d82494d74f6df9bca7dccef2da409f87091883e`.
- Clarify the existing OMP global overlay's version-aware vocabulary and
  handoff roles: GLOSSARY holds domain terms, technical CONTEXT stays separate,
  and legacy profiles without GLOSSARY-FORMAT retain their convention.
  Frontier rounds require user confirmation; ticket generation remains
  explicit-user-only, with dependency edges and one local file per ticket.
  The upstream setup command is not an installed OMP command; configuration,
  installation and external posting still require their own authorization.
- Preserve exact third-party originals and the full original Phosphor MIT
  text and attribution in both notices. The R1 projection/ledger identity
  remains fixed in the existing closed release profile; source adoption and
  bundle loading are not publication acceptance or live agent/tracker proof.
- Harden the four-command driver: same-request ACK plus completed, settled,
  no-agent terminal and content are required; validate the actual loaded
  installation before/after the Host, await bounded close/drain, and compare
  the requested exact Host version. Shared optional/readonly evidence types
  retain the existing schema and rejection guards.
- Prepare package/plugin metadata for `0.2.0-rc.3` and align bilingual runtime
  guidance with official 18.11.1's Bun requirement and the trusted same-digest
  §4 publication gate.

Merged via [#132](https://github.com/KunoLu/sbtd-plugins/pull/132) as
`1f188641c594bb51e701c51b6d2692be65218214` (`1f18864`), while the remote
annotated tag `omp-sbtd-v0.2.0-rc.3` targets the subsequent documentation
commit `c4fe01690b723188166fc99e81a12ff78ca7e878` (`c4fe0169`,
[#134](https://github.com/KunoLu/sbtd-plugins/pull/134));
`@kunolu/omp-sbtd@0.2.0-rc.3` is present in npm version history (later
superseded by `0.2.0-rc.4`). Scope was the partial-source R1
selection (not a full upstream upgrade), with peer `>=18 <19`, development pin
`18.11.1`, and unchanged dependency locks. Prior local rc.2 package/SDK
evidence did not transfer to rc.3. The temporary 2026-11-26 15:47 pack tarball
(`91f8ecf51ce89152874b0427f99ac7b9214bbb8b9fa8039f26be87c6b781158c`, deleted by
`afterEach`) and CI probe pack hashes are not release identities.

## [0.2.0-rc.2] - 2026-10-23

### Breaking

- **Host event evidence v2.** The current contract and evidence profile are
  `omp-extension-v2` / `omp-host-events-v2`. Evidence consumers must use v2;
  historical v1 ledger records remain read-only and are not relabeled as v2.
- **Required handoff proof.** `session_compact` is now a required Host Event:
  13 required events plus 1 optional event make 14 subscriptions. A successful
  handoff must be proven by a correlated `session_compact` with
  `compactionEntry.method === "handoff"`. A missing method or competing compact
  in the window fails; `HANDOFF_EVENT_UNOBSERVABLE` is a hard failure again.

### Changed

- Renamed the Chinese README from `README_zh.md` to `README.zh.md` and included
  it in the npm package, with both language links pinned to the rc.2 release tag.

Sources: [#123](https://github.com/KunoLu/sbtd-plugins/pull/123) (implementation)
and [#122](https://github.com/KunoLu/sbtd-plugins/pull/122) (contract decisions).
This entry's date records preparation, not publication.

### Released

- Annotated tag `omp-sbtd-v0.2.0-rc.2`; GitHub prerelease published 2026-10-23 20:41:17 +08:00; npm publish 2026-10-23 20:44:10 +08:00; dist-tags `next` and `latest` point to `0.2.0-rc.2`.

## [0.2.0-rc.1] - 2026-10-22

### Breaking

- No longer supports omp 17.x; tested only on 18.11.1; as of the D11 lock on 2026-10-19, upstream latest was 18.12.2
- Unversioned installs (`omp plugin install @kunolu/omp-sbtd`) now resolve to
  0.2.0-rc.1, because npm dist-tags `latest` and `next` both point to it;
  it requires omp `>=18 <19`. omp 17.x users must explicitly pin an older
  0.1.x version.

### Added

- **Expanded onboard runtime bundle.** Includes all 33 upstream Python
  scripts, nine runtime assets, `onboard-contracts.schema.json`,
  `upgrade.schema.json`, and the `sbtd-task` template tree (eight template files, plus LICENSE and NOTICE).
- **Python dependency preflight.** Ships `kit/onboard/runtime/requirements.txt`
  with five pinned dependencies: `jsonschema`, `PyYAML`, `markdown-it-py`,
  `tomlkit`, and `cryptography`. Recognized dependency-requiring SBTD
  Python commands, including upgrade and migration, are checked in isolation
  before execution and fail closed if any dependency is missing; signature
  verification refuses to run without `cryptography`. No automatic
  installation or skipped fallback. Standard-library-only onboard commands
  remain usable; this host guard is not a general shell sandbox.
- **Install-path host smoke.** Verified the packed plugin on omp `18.11.1`
  through installation and discovery via `omp.extensions`, real command,
  tool and hook registration, and project onboard. This is smoke evidence,
  not model end-to-end testing or full host-event certification.

### Changed

- **Kit ownership.** Moved sync, projection and generation into
  `packages/omp-sbtd/scripts/` and `packages/omp-sbtd/upstream/`, then
  deleted the private `packages/sbtd-workflow-kit` workspace package.
  Supply-chain `sourceId` remains `sbtd-workflow-kit-upstream`.
- **Upstream sync.** Updated to `640-skills` `v2.0.2`
  (`1d82494d74f6df9bca7dccef2da409f87091883e`) with
  `transformVersion: p0-v4`. Both embedded AGENTS templates now use that
  revision; third-party notices were regenerated.
- **Canonical runtime projection.** Expanded the `PROJECTION_FORBIDDEN_TOKEN`
  exemption from `onboard.py` to the canonical onboard runtime Python
  scripts, assets and two schemas. Content remains digest-bound to the
  canonical manifest; overlays cannot use the exemption for non-canonical
  content.
- **Portable Skill candidates.** Removed the deleted upstream
  `trellis-workflow` candidate; missing candidates still fail closed.
- **Onboard Skill catalog.** Replaced `skill:trellis-workflow` and
  `skill:trellis-channel` with `skill:sbtd-task`.
- **omp 18 host contract.** The peer range is `>=18 <19`, with the development
  dependency pinned to `18.11.1`. Event schemas accept `session_branch`
  reasons `branch`, `fork`, `btw` and `session_switch` reasons `new`,
  `resume`, `fork`.
- **v2.0.2 task routing.** The optional `trellis` capability now maps to
  `sbtd-task`, without requiring `.trellis/workflow.md` for Skill readiness.
  Read-only task observation recognizes `in-progress` and `checking` records
  under `ai/tasks/**` and `.sbtd/tasks/**`; legacy `.trellis` observation
  remains read-only. Task state writing stays with sbtd-task.

### Known limitations

- **Handoff evidence on omp 18.x.** Handoff is not observable as
  `session_switch`. The p0 host-event live cell temporarily records
  `HANDOFF_EVENT_UNOBSERVABLE` as a diagnostic rather than a hard failure.
  A registered follow-up will first update the PRD, then implement
  `session_compact` observation in a separate code PR and restore the hard
  failure for missing handoff evidence after that code PR merges.

## [0.1.0-rc.14] - 2026-09-01

### Changed

- Synced embedded Kit from `640-skills` `v1.0.13` (`f8aa0d7225a26c5e00b81d2f1b05121108e63630`) via workflow-only `sync-upstream`.
- Updated OMP distribution map for new stable assets (ponytail, ui-ux-pro-max) and AGENTS section map for upstream renames.
- Retargeted `docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md` from KPi to sbtd-plugins package paths.

## [0.1.0-rc.13] - 2026-08-27

Widened-peer RC published to npm `next` after cloud §4 run `33052112414`.
Registry SHA-256 `b0e1f1332c3d9d5799423ab23ae1936b05efeb492cfb3ff65131c146b3028185`.
Not `certified`. The candidate envelope tarball `61610988…f9c7` is a
different pre-publication pack and is not the Registry identity.



### Changed

- The peer dependency on `@oh-my-pi/pi-coding-agent` is widened from exact
  `17.3.5` to the range `>=17.3.5 <18`. The development dependency and the
  lockfile-installed OMP stay exact `17.3.5`; OMP 18 remains out of range.
- Compatibility Policy v2 (`validation/p0/compatibility.v2.json`) is the
  packaged installability contract and is listed in `package.json` `files`.
  Target catalog, ledger, and evidence stay repository-side and are not packed.
  The v1 exact-current policy file and semantics are removed.
- Compatibility certification (`published` / `installable` / `certified`)
  stays decoupled from npm publication: the release validator derives the
  overall compatibility state from trusted profile evidence only, and that
  state never authorizes or blocks publication.

## [0.1.0-rc.12] - 2026-08-20

Hybrid Plugin M2 package assembly candidate. Published to npm under the
`next` dist-tag on 2026-08-20 after the handbook §4 isolated exact-tarball
four-command acceptance; the Registry tarball SHA-256 is
`49edb4b7cab68f851359179b2c27bb53be8eff5682f16285f5caf9a351c39a33`. Its peer
dependency stays exact `17.3.5` and its identity remains immutable; its
compatibility certification state starts at `eligible` and the four-command
result is retained only as a Command Surface baseline.

### Added

- Root `plugin.json` (Agent Plugins schema 1.0.0) with the standard field set
  from the migration plan §5. `plugin.json.version` is the single version
  fact and equals `package.json.version`.
- Root `skills/**`: the certified portable Skill projection
  (`generated-agent-plugin/skills/**`, Workflow Kit `4222b15`,
  `transformVersion=agent-plugin-p0-v1`, `certifiedCount=12`, digest
  `e97e283c…`) copied at build time by `scripts/embed-agent-skills.mjs`.
  The copy is build-owned and digest-verified against the Kit manifest;
  hand edits, missing or extra directories, and symbolic links fail the
  build. `trellis-workflow` stays onboard-owned;
  `sbtd-workflow-onboard` and `trellis-channel` remain explicit
  non-candidates and are not packaged.
- `plugin.json` and `skills/**` join the npm `files` whitelist and the SPDX
  SBOM inventory.

### Unchanged

- `kit/**` still embeds only the `generated-omp/**` projection; the portable
  tree is not embedded into `kit/**`.
- `/sbtd` runtime semantics, the exact `@oh-my-pi/pi-coding-agent@17.3.5`
  peer, and the Onboard/Doctor skill sources are unchanged.
- No `mcp.json` and no `commands/`, `hooks/`, `tools/`, or `runtime/` root
  directories are added.

## [0.1.0-rc.11] - 2026-08-18

Next RC candidate. Includes the eight confirmed RC6 findings, the
reviewer follow-up fixes, Workflow Kit `4222b15`, and exact OMP `17.3.5`.

### Fixed (RC6 review findings)

- **P1-01** Tool approvals are typed one-shot descriptors: dependency-install
  and secret-read approvals live in separate risk classes, bind the exact
  SHA-256 input fingerprint, are consumed by the tool result, and never
  interchange or survive deny/replay/turn boundaries.
- **P1-02** The deterministic task classifier is multilingual (EN/ZH/JA):
  per-line instruction detection (context-before-instruction), case-fixed
  `Review`, JA change-intent/bug vocabulary (`不具合`, `バグ`, `障害`,
  `修正してください`, `レビュー`), ZH `问题/故障/错误`, and a versioned
  synthetic regression corpus. `/sbtd route` override is unchanged. The
  NeoX 100+ production corpus remains deferred promotion evidence.
- **P1-04** BDD delivery evidence no longer uses `.feature` file mtimes. A
  version-aware observer runs the promoted Kit
  `validate_validation_evidence.py` (SHA-pinned from the embedded manifest)
  with repository revision binding; v1 envelopes never satisfy BDD scenario
  traceability; specification presence and execution evidence are reported
  separately.
- **P1-06** `release-readiness ready` is derived from a verified, current,
  exact-revision evidence observation and a persisted hash-bound descriptor —
  never from a caller-supplied boolean. A later repository mutation invalidates
  that descriptor and resets the gate to `planned`.
- **P2-01** A capability registry decides tool blocking: safe diagnostics
  (read/grep/glob/lsp/ast_grep/debug/recall/web_search/todo/ask) stay
  available in preflight-only/blocked states; unknown tools and remote
  (`ssh://`) locators fail closed.
- **P2-02** Dependency mutation detection covers npm/pnpm/yarn/bun, pip/uv,
  cargo, brew, go, npx/bunx, dotnet, nuget, choco, winget, composer, and
  PowerShell `Install-Package`, including `powershell`/`pwsh` `-Command` and
  `-CommandWithArgs` wrappers, across `&&`, `;`, `|`, and newlines, with
  `sudo`/`corepack` prefixes. Pure queries (`npm ls`, `pip show`, `go list`)
  are not flagged.
- **P2-03** The secret inventory expanded to `.envrc`, `.netrc`,
  `.git-credentials`, `.npmrc`, `.pypirc`, Docker/Kube/AWS/Azure/gcloud
  credentials, `*.p12/pfx/keystore/jks`, usersecrets, and redirect/git-show
  read forms. Public certs, `.env.example`-style templates, `appsettings.*`
  and public keys are observable mixed assets, not hard blocks.
- **P3-01** Package metadata (repository/bugs/homepage), SECURITY.md, this
  changelog, and README support/data-handling/uninstall sections now ship in
  the tarball.

### Changed

- Public OMP target is exact `17.3.5`. `17.2.9` is historical. `17.3.5`
  stays `unverified` until isolated four-command acceptance passes;
  publication remains blocked until then.

### Fixed (post-implementation review)

- Missing `jsonschema` is `VALIDATOR_UNAVAILABLE` (fail-closed). The
  embedded Skill ships `requirements.txt`. Kit lock is `4222b15`.
- Staged promotion copies `SECURITY.md` and `CHANGELOG.md` so SBOM
  inventory matches the declared package files.

## [0.1.0-rc.10] - 2026-08-14

- Prior RC. Workflow Kit was later rebound from `078267f` to `4222b15` in
  0.1.0-rc.11.

### Migration notes

- Sessions predating this release keep `stateVersion = 1`; an optional
  `validationEvidence` descriptor field is additive and ignored by older
  readers.
- Hosts that relied on "touch any .feature file to unblock delivery" must now
  produce a v2 evidence envelope (see the project-validation skill's
  validation-evidence contract references) verified against the current
  commit.
- Recording `release-readiness ready` no longer survives a later write/edit;
  re-observe current evidence before advancing.
- Validator hosts need `jsonschema` (`python3 -m pip install -r
  requirements.txt` from the installed `project-validation` Skill root).

## [0.1.0-rc.6] - 2026-08-06

### Changed

- Pinned the OMP peer to `17.2.9` (from `17.1.3` in rc.2).
- Published the 253-file candidate whose tarball matches the archived
  isolated OMP `17.2.9` four-command acceptance record.
- Other changes: Published; change details not recoverable.

## [0.1.0-rc.2] - 2026-07-28

### Added

- Package README with installation and compatibility guidance. Compared
  with rc.1, the published tarball adds only `README.md` and changes only
  `package.json` and `SBOM.spdx.json`; runtime files are unchanged.

## [0.1.0-rc.1] - 2026-07-28

### Added

- Initial npm release of the OMP SBTD plugin, including `dist/extension.js`,
  the embedded workflow Kit, and SPDX SBOM (356 files).
- Exact peer dependency on `@oh-my-pi/pi-coding-agent@17.1.3`.
