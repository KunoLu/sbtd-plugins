<p align="center">
  <a href="./README.md">EN</a>
  ·
  <a href="./README.zh.md">中文</a>
  <br />
  Release snapshot at tag <code>dsh-sbtd-v0.2.0-rc.4</code> (retains pre-publish preparation wording):
  <a href="https://github.com/KunoLu/sbtd-plugins/blob/dsh-sbtd-v0.2.0-rc.4/packages/dsh-sbtd/README.md">EN</a>
  ·
  <a href="https://github.com/KunoLu/sbtd-plugins/blob/dsh-sbtd-v0.2.0-rc.4/packages/dsh-sbtd/README.zh.md">中文</a>
</p>

# @kunolu/dsh-sbtd

DSH-hosted SBTD workflow adapter with a short Chinese sbtd section, hooks, nine model tools, read-only manuals, and the human `/sbtd` command.

## Release status

| Plugin version | Release state |
| --- | --- |
| `0.2.0-rc.4` | Published on 2026-12-15 |
| `0.2.0-rc.3` | Published on 2026-11-18 (historical) |
| `0.2.0-rc.2` | Published on 2026-10-23 (historical) |

The top language switcher links directly between the current corrected `./README.md` and `./README.zh.md`. The separate snapshot links point to the published annotated tag `dsh-sbtd-v0.2.0-rc.4` (`194132b5 -> be099ddb`, from [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) on `main` `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`, which retains the pre-publish preparation wording) and its GitHub prerelease [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4).

## Requirements

- Supported host range: `peerDependencies["@deepseek-ai/dsh"]` and `engines.dsh` both declare `>=0.2.0-rc.2 <0.4.0-0` (floor host `@deepseek-ai/dsh@0.2.0-rc.2`, development host pin `@deepseek-ai/dsh@0.3.0-rc.1`; REQUIRED host-compat matrix covers `0.2.0-rc.2`, `0.2.1-rc.2`, and `0.3.0-rc.1`).
- No Graft backend or MCP graph launcher is required: Graft integration was retired in `0.2.0-rc.4` to align with `640-skills v2.2.0`. Structural evidence prefers actual source, LSP, and contracts, with optional local `ast-grep` or `rg` when already available.

With `@deepseek-ai/dsh@0.2.1-rc.2` or `@deepseek-ai/dsh@0.3.0-rc.1`, npm can report `ERESOLVE` because its default peer resolution does not include cross-patch/cross-minor prereleases. Prefer pnpm or the dsh plugin manager; see the [deployment boundary in CHANGELOG.md](CHANGELOG.md#deployment-boundary).

## Install

Install from dist-tag `next`.

Current release: `0.2.0-rc.4` was published on 2026-12-15 to npm (`dist.shasum`: `54126b63c79f2c7d31aae78d81e25fa5125e86b2`; dist-tags `next` and `latest` both point to `0.2.0-rc.4`) and as GitHub prerelease [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4) (`194132b5 -> be099ddb`, merged via [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) at `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`). Cloud CI: [`dsh-host-compat`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464982214) PASSED (`main@be099ddb` `workflow_dispatch`); [`dsh-manuals-pin`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682067) PASSED (PR #135 `pull_request`, head `33101f05`, tree-identical to `be099ddb`).
Historical releases:
- `0.2.0-rc.3` was published to npm on 2026-11-18 20:28:55 +08:00; GitHub prerelease [`dsh-sbtd-v0.2.0-rc.3`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.3) was published on 2026-11-18 20:41:17 +08:00.
- `0.2.0-rc.2` was published to npm on 2026-10-23 17:08:50 +08:00; GitHub prerelease [`dsh-sbtd-v0.2.0-rc.2`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.2) was published on 2026-10-23 17:55:13 +08:00.

Use `@next`, not the bare package name, `@latest`, or a GitHub path:

```bash
dsh plugin --profile web add @kunolu/dsh-sbtd@next
```

On load, `apply()` registers the short Chinese sbtd section (name `sbtd`, order 50), hooks, all nine tools listed below, and `/sbtd`. Registration does not write user files or `AGENTS.md`. The plugin does not modify the `640-skills` source repository, run `trellis init`, silently install an app/JDK/Maestro, or modify any existing host Graft configuration.

## Embedded workflow

`apply()` registers `sbtd_plan`, `sbtd_review`, `sbtd_clarify`, `sbtd_spec`, `sbtd_tickets`, `sbtd_validate`, `sbtd_bdd`, `sbtd_e2e`, and `sbtd_lessons`.

Without a plan, production-code write/edit operations ask for `sbtd_plan` first; README edits are allowed. Under `strict`, applicable required book gates must pass through `sbtd_review`. Under `default`/`lite`, other pending book gates produce notices rather than blocking; full docs-grill DDD remains mandatory in every workflow mode. A missing workflow mode resolves to `default`, not an implicit strict book-gate requirement.

Mode resolution is tool argument / host injection → active-task's `task.md` (read-only) → `default`. Missing or corrupt task data and branch mismatches fall back with a reason. `sbtd_plan`, `sbtd_review`, and `sbtd_validate` return `workflowMode` and `workflowModeSource`; `/sbtd` and hook notices also show the mode and source.

### /sbtd

Human commands (`ctx.commands`, not model tools):

- `/sbtd` — read-only: current Book Gate Plan or `no-plan`, workflow mode/source, and maestro missing summary; installs nothing.
- `/sbtd plan` — shows the session plan or explicitly reports its absence; does not create a plan.
- `/sbtd maestro` — reuses T12 `preflight()`; guidance requires consent before installation, never silent installation.

### sbtd_clarify

The first call must pass `mode`: `docs` (grill-with-docs) or `generic` (grill-me). Later calls inherit it when omitted. Changing mode throws until `reset: true` (Interview Reset). Compaction snapshot restoration preserves mode and `clarifyStatus`; it is not Reset.

Ask one `question` per round. `clarifyStatus=complete` requires both `frontier_empty` and `user_confirmed`; merely reading manuals is not Complete. Partial can proceed without a plan; Complete requires `sbtd_plan` first. docs Complete adds the haystack fact `完整执行 grill-with-docs`, elevates `ddd` to required, and uses the shared `sbtd_review kind=ddd` path. generic Complete does not automatically require DDD. If Complete has a required DDD review that is not `confirmed`, it returns blocked once and no longer suggests PRD/implementation; further clarify calls are not the resume path.

### sbtd_review

`kind` accepts only five values: `legacy`, `refactor`, `ddd`, `ddia`, `release`. Aliases and skill IDs are rejected.

| kind | status values | 3.4 passing state |
|---|---|---|
| `legacy` | `characterized` `needs-safety-net` `seam-required` `blocked` | `characterized` → `passed` |
| `refactor` | `proceed` `refactor-first` `blocked` | `proceed` → `passed` |
| `ddd` | `confirmed` `needs-clarification` `blocked` | `confirmed` → `passed` |
| `ddia` | `confirmed` `needs-design-change` `blocked` | `confirmed` → `passed` |
| `release` | `ready` `needs-mitigation` `blocked` | `ready` → `passed` |

3.4 mapping: `needs-*`, `seam-required`, and `refactor-first` remain `running`; `blocked` maps to `blocked`. The mapping does not change `requirement`.

Example:

```js
await sbtd_review({
  kind: "legacy",
  status: "characterized",
  conclusions: "Safety net in t5-review.test.mjs",
});
```

### Other tools

- `sbtd_plan` builds the session Book Gate Plan. `sbtd_spec` and `sbtd_tickets` return drafts only; they do not write task files. Task-record ownership stays with sbtd-task's TaskStore.
- `sbtd_validate` runs pre/post validation using project tests and `v2.2.0` `structuralEvidence` guidance (prefer actual source, LSP, and contracts, with optional local `ast-grep` or `rg` when already available; an empty result or exit 0 never proves no impact). The retired Graft backend and `graft` / `graftEvidence` fields are removed.
- `sbtd_bdd` supports feature discovery and generation; `sbtd_e2e` supports Web/Mobile test generation and execution with local prerequisites and host-provided trust boundaries. These tools can write selected feature/test/report files; they do not silently install missing dependencies.
- `sbtd_lessons` matches, reads, and records lessons. Write event kinds are `bug-fix`, `rollback`, `tool-misjudge`, `validation-fail`, and `structural-mismatch` (retired `graft-mismatch` is refused on record and remains readable on match/read for historical entries). Identity comes from `.sbtd/developer`, never a guessed name. Writes use the v2 layered store `docs/lessons/{index,topics,archive}` or an existing `docs/spec/lessons.md` short entry; no new short entry is created. Legacy flat `docs/lessons.md` and `.trellis/lessons` remain readable, but recording requires migration rather than automatic conversion.

### Manuals

`manuals/` contains read-only skill text synced from `KunoLu/640-skills` **v2.2.0** (sourceRevision `170dc77a44b4064defbe1d220d65bec926960d26`). The twelve-skill whitelist and nineteen files are retained; relative to `v2.1.0`, text updates cover `book-ddd-distilled-modeling/SKILL.md`, `sbtd-task/SKILL.md`, `sbtd-task/references/methods.md`, and `sbtd-task/references/tooling.md`. Each skill contributes only `SKILL.md` and its own `references/`. Do not edit manual text by hand.

For a separately authorized future manuals update, supply a SOURCE directory at the pinned SHA, or omit it to clone that pin:

```bash
packages/dsh-sbtd/scripts/sync-manuals.sh /path/to/640-skills
```

Each `manuals/MANIFEST.json` entry records `sourcePath` (relative to the 640-skills repository), `sha256`, and `sourceRevision`. Missing sources, SHA mismatches, copy failures, or checksum failures exit nonzero.

## Platform support

The package declares no `os` or `cpu` restriction. Runtime support depends on the DSH host and its Node.js environment; this is not a platform certification. The manuals sync script requires Bash. Mobile execution additionally requires the local JDK/Maestro/device/app prerequisites checked by `/sbtd maestro`.

## Publishing an RC release

`@kunolu/dsh-sbtd@0.2.0-rc.4` is published (2026-12-15): annotated tag [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4) (`194132b5 -> be099ddb`, from [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) squash-merged on `main` at `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`), GitHub prerelease published, npm published with dist-tags `next = 0.2.0-rc.4` and `latest = 0.2.0-rc.4` (`dist.shasum`: `54126b63c79f2c7d31aae78d81e25fa5125e86b2`), and cloud CI passed ([`dsh-host-compat`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464982214) on `main@be099ddb` `workflow_dispatch`; [`dsh-manuals-pin`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682067) on PR #135 `pull_request`, head `33101f05`, tree-identical to `be099ddb`). The direct language switcher above targets the current corrected `./README.md` and `./README.zh.md`, while the labeled snapshot links remain bound to tag `dsh-sbtd-v0.2.0-rc.4`. For a future RC, after separate merge and publication approvals, the release owner must verify the final commit, tag-bound links, and bilingual release notes.

Run package tests, lint, typecheck, `npm pack --dry-run`, and actual-tarball checks before any separately approved publication. The same tarball must pass the three REQUIRED host cells (`0.2.0-rc.2`, `0.2.1-rc.2`, `0.3.0-rc.1`); a top-level advisory success cannot hide a failed cell. The shared smoke mounts the host's native registry (`dsh-tool-registry-native` on `0.3.x`) or native executor (`dsh-tool-executor-native` on `0.2.2+`) where required. Any future tag, GitHub release, npm publish, or `next`/`latest` change requires its own authorization. See [CHANGELOG.md](CHANGELOG.md) and [CHANGELOG.zh.md](CHANGELOG.zh.md).

Historical publication records:
- `0.2.0-rc.3`: annotated tag `dsh-sbtd-v0.2.0-rc.3`, GitHub prerelease published 2026-11-18 20:41:17 +08:00, npm publish 2026-11-18 20:28:55 +08:00; the 2026-11-26 lookup found `next` and `latest` pointing to `0.2.0-rc.3`.
- `0.2.0-rc.2` (2026-10-23; lookup at 22:10 +08:00): annotated tag `dsh-sbtd-v0.2.0-rc.2` (object `43798d6518d6c7fd2a8bfdbe8b7e1a3839ae983e`, target commit `548a0bf125e3b3fe1407de11094409e55c2e779e`) created 2026-10-23 17:55:10 +08:00; GitHub prerelease published 2026-10-23 17:55:13 +08:00; npm publish 2026-10-23 17:08:50.745 +08:00.

## Support

Report reproducible issues at <https://github.com/KunoLu/sbtd-plugins/issues>. Include plugin/host versions, workflow mode, and sanitized reproduction steps; do not include credentials or private session contents.

## Data handling and telemetry

The plugin has no telemetry client. Session plan, gate, clarification, and Maestro state live in an in-process map, with explicit serialize/restore support. Registration itself does not write user files; later BDD/E2E/lessons operations can write the project artifacts described above. Task files are read-only to the plugin.

Optional host MCP tools and invoked project tests, Playwright, or Maestro may access external systems according to their own configuration. Do not interpret the absence of plugin telemetry as a no-network guarantee for those tools or the DSH host.

## Uninstall and rollback

1. Remove or disable this plugin's `sbtd` entry using the DSH profile/plugin configuration that installed it, then restart the host.
2. Restarting clears the plugin's in-process state; host-managed snapshots are separate. Preserve generated features, tests, reports, and lessons unless you explicitly choose to remove them—unloading the plugin does not delete them.
3. For rollback, restore the previous plugin version through the DSH plugin manager with a compatible host. Note that `0.2.0-rc.4` retires the Graft backend (`sbtd_validate` fields and `graft-mismatch` lesson writes); existing host Graft configurations are untouched by upgrading or rolling back, and historical `graft-mismatch` lessons remain readable.

## License

Apache-2.0. See [LICENSE](./LICENSE).
