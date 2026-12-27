<p align="center">
  <a href="./README.md">EN</a>
  ·
  <a href="./README.zh.md">中文</a>
  <br />
  Verify release: <a href="https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.5">dsh-sbtd-v0.2.0-rc.5</a>
</p>

# @kunolu/dsh-sbtd

DSH-hosted SBTD workflow adapter with a short Chinese sbtd section, hooks, nine model tools, read-only manuals, and the human `/sbtd` command.

## Version

`0.2.0-rc.5` bundles `640-skills v2.3.0` manuals and pins development to
`@deepseek-ai/dsh@0.3.0-rc.2`. See [Publishing an RC release](#publishing-an-rc-release)
for artifact verification and release history.

## Requirements

- Supported host range: `peerDependencies["@deepseek-ai/dsh"]` and `engines.dsh` both declare `>=0.2.0-rc.2 <0.4.0-0` (floor host `@deepseek-ai/dsh@0.2.0-rc.2`). The REQUIRED host-compat matrix covers `0.2.0-rc.2`, `0.2.1-rc.2`, `0.3.0-rc.1`, the development pin `0.3.0-rc.2`, `0.3.0-rc.4`, and `0.3.0-rc.5`.
- No Graft backend or MCP graph launcher is required: Graft integration was retired in `0.2.0-rc.4` to align with `640-skills v2.2.0`. Structural evidence prefers actual source, LSP, and contracts, with optional local `ast-grep` or `rg` when already available.

npm may report `ERESOLVE` with cross-patch or cross-minor prerelease hosts.
See the [rc.5 installation note](CHANGELOG.md#installation-note) for alternatives.

## Install

Install the published release on npm using the exact version below.

```bash
dsh plugin --profile web add @kunolu/dsh-sbtd@0.2.0-rc.5
```

If `next` points to `0.2.0-rc.5`, `dsh plugin --profile web add @kunolu/dsh-sbtd@next`
also works. Do not substitute the bare package name, `@latest`, or a GitHub path.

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

`manuals/` contains read-only skill text synced from `KunoLu/640-skills` **v2.3.0** (sourceRevision `29c001ada4f97d0bdc90dbbc6824543b325efd49`). The same twelve-skill whitelist covers nineteen files: ten changed since `v2.2.0`, and nine are byte-identical. Each skill contributes only `SKILL.md` and its own `references/`. Do not edit manual text by hand.

For a separately authorized future manuals update, supply a SOURCE directory at the pinned SHA, or omit it to clone that pin:

```bash
packages/dsh-sbtd/scripts/sync-manuals.sh /path/to/640-skills
```

Each `manuals/MANIFEST.json` entry records `sourcePath` (relative to the 640-skills repository), `sha256`, and `sourceRevision`. Missing sources, SHA mismatches, copy failures, or checksum failures exit nonzero.

## Platform support

The package declares no `os` or `cpu` restriction. Runtime support depends on the DSH host and its Node.js environment; this is not a platform certification. The manuals sync script requires Bash. Mobile execution additionally requires the local JDK/Maestro/device/app prerequisites checked by `/sbtd maestro`.

## Publishing an RC release

`0.2.0-rc.5` was published on 2026-12-15 (UTC): [npm version](https://www.npmjs.com/package/@kunolu/dsh-sbtd/v/0.2.0-rc.5)
and [GitHub Pre-release](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.5).
The [release record](CHANGELOG.md#020-rc5---2026-12-15) separates the npm tarball
from the release host-compat gate artifact. The merged source is [PR #137](https://github.com/KunoLu/sbtd-plugins/pull/137)
(`ffda1df`); its [manuals pin CI](https://github.com/KunoLu/sbtd-plugins/actions/runs/49578444706)
does not establish publication or replace the release host-compat gate.

Run package tests, lint, typecheck, `npm pack --dry-run`, and actual-tarball checks before any separately approved publication. The same tarball must pass every REQUIRED host cell listed above; a top-level advisory success cannot hide a failed cell. The shared smoke mounts the host's native registry (`dsh-tool-registry-native` on `0.3.x`) or native executor (`dsh-tool-executor-native` on `0.2.2+`) where required. Any future tag, GitHub release, npm publish, or `next`/`latest` change requires its own authorization. See [CHANGELOG.md](CHANGELOG.md) and [CHANGELOG.zh.md](CHANGELOG.zh.md).

Historical publication records:
- `0.2.0-rc.4`: published on 2026-12-15. See the [changelog record](CHANGELOG.md#020-rc4---2026-12-15).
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
