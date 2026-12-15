<p align="center">
  <a href="./README.md">EN</a>
  ·
  <a href="./README_zh.md">中文</a>
</p>

# sbtd-plugins

SBTD host-plugin monorepo: OMP and DSH host adapters, with the OMP workflow kit embedded in `packages/omp-sbtd`.

## Contents

- [Packages](#packages)
- [Install](#install)
- [Roadmap](#roadmap)
- [Development](#development)
- [License](#license)

## Packages

| Package | Path | Role |
| --- | --- | --- |
| `@kunolu/omp-sbtd` | [`packages/omp-sbtd`](packages/omp-sbtd/README.md) | OMP SBTD workflow plugin. Provides `/sbtd`, an embedded kit, `doctor`, and `onboard`. Repository candidate **0.2.0-rc.4** (unpublished) aligns the embedded kit and runtime to `640-skills v2.2.0`, removes legacy Trellis/GitNexus/Graft support, adds read-only `languageTooling` to `/sbtd doctor`, and upgrades host support to `@oh-my-pi/pi-coding-agent` `>=19.1.0 <20` (dev pin `19.1.0`). Prior unpublished candidate **0.2.0-rc.3** was merged via [PR132](https://github.com/KunoLu/sbtd-plugins/pull/132) (`1f18864`); **0.2.0-rc.2** is the recorded historical release. |
| `@kunolu/dsh-sbtd` | [`packages/dsh-sbtd`](packages/dsh-sbtd/README.md) | DSH SBTD adapter: sbtd section, in-process state, `sbtd_plan`, `sbtd_review`, hooks, and `manuals/`. Repository candidate **0.2.0-rc.4** (unpublished) aligns manuals to `640-skills v2.2.0`, retires Graft, and expands host support to `>=0.2.0-rc.2 <0.4.0-0` (dev pin `@deepseek-ai/dsh@0.3.0-rc.1`). Latest published release: **0.2.0-rc.3** (npm 2026-11-18 20:28:55 +08:00, GitHub prerelease [`dsh-sbtd-v0.2.0-rc.3`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.3) 2026-11-18 20:41:17 +08:00; 2026-11-26 lookup found `next` and `latest` pointing to `0.2.0-rc.3`). Earlier historical release: **0.2.0-rc.2**. |

## Install

The **OMP 0.2.0-rc.4** repository candidate is in preparation (unpublished); prior candidate `0.2.0-rc.3` (merged via [PR132](https://github.com/KunoLu/sbtd-plugins/pull/132) as `1f18864`) also remains unpublished: the 2026-11-26 lookup found `latest` and `next` still pointing to `0.2.0-rc.2`. Historical `@kunolu/omp-sbtd@0.2.0-rc.2` was published on 2026-10-23 20:44:10 +08:00, with `next` and `latest` pointing to it in that record. The command below is the installation pin prepared for `0.2.0-rc.4`; publication and moving `latest`/`next` to `0.2.0-rc.4` have not happened yet, so do not treat the moving `@latest`/`@next` tags as this version.

```bash
omp plugin install @kunolu/omp-sbtd@0.2.0-rc.4
```

Prefer the exact RC over a moving dist-tag such as `@latest` for reproducibility. **published** is not **installable** is not **certified**. Compatibility certification is decoupled from publish.

The `0.2.0-rc.4` candidate declares peer `@oh-my-pi/pi-coding-agent` `>=19.1.0 <20` and development pin `19.1.0` (dropping OMP 18.x; OMP 18.x users must pin `0.2.0-rc.2`, and OMP 17.x users must pin `0.1.x`). Official OMP 19.1.0+ requires **Bun >=1.3.14** and its platform-native dependencies; Node/npm installation tooling is separate. Until publication happens, authorized candidate testing still requires the exact reviewed local `kunolu-omp-sbtd-0.2.0-rc.4.tgz`, not an assumed Registry version or source-directory link; the pin above applies only once `0.2.0-rc.4` is actually published, and the 2026-11-26 lookup still found the moving `@latest`/`@next` pointing to `0.2.0-rc.2`.

> Prior 18.11.1 evidence belongs to rc.2, including the local `0375a386…` tarball's SDK/RPC four-command result. Its CLI attempt stopped at the default-model preflight. None of this transfers to `0.2.0-rc.4` or establishes rc.4 Host/CLI/TUI, model or trusted §4 acceptance. Historical D11 on 2026-10-19 recorded upstream latest 18.12.2; omp 17.x and 18.x are unsupported by `0.2.0-rc.4`.

DSH host range (`0.2.0-rc.4` candidate): `>=0.2.0-rc.2 <0.4.0-0` (floor `@deepseek-ai/dsh@0.2.0-rc.2`, development pin `@deepseek-ai/dsh@0.3.0-rc.1`).

DSH plugin repository candidate **0.2.0-rc.4** is in preparation (unpublished): it aligns manuals to `640-skills v2.2.0`, retires Graft, evolves `sbtd_lessons` to `structural-mismatch` (with read-only legacy `graft-mismatch` compatibility), and expands host compatibility to `@deepseek-ai/dsh@0.3.0-rc.1`. Latest published release: **0.2.0-rc.3** (npm publish on 2026-11-18 20:28:55 +08:00 and GitHub prerelease [`dsh-sbtd-v0.2.0-rc.3`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.3) on 2026-11-18 20:41:17 +08:00; the 2026-11-26 lookup found both `next` and `latest` pointing to `0.2.0-rc.3`). Earlier historical release **0.2.0-rc.2** was published on 2026-10-23 17:08:50 +08:00.

Until `0.2.0-rc.4` is published and the `@next` dist-tag moves from `0.2.0-rc.3` to `0.2.0-rc.4`, pair `@kunolu/dsh-sbtd@next` with the `0.2.x` host matching published `0.2.0-rc.3` (`@deepseek-ai/dsh@0.2.0-rc.2`), not `@latest` or a GitHub path:

```bash
npx @deepseek-ai/dsh@0.2.0-rc.2 plugin --profile web add @kunolu/dsh-sbtd@next
npx @deepseek-ai/dsh@0.2.0-rc.2 --profile web --dump-config
```

Expect dump-config id: sbtd.

Optional global install (for currently published `0.2.0-rc.3` on `@next`):

```bash
npm i -g @deepseek-ai/dsh@0.2.0-rc.2
dsh plugin --profile web add @kunolu/dsh-sbtd@next
dsh --profile web --dump-config
dsh web --no-open
```

After `0.2.0-rc.4` is published and `@next` moves to `0.2.0-rc.4`, `@kunolu/dsh-sbtd@next` can also be used with `@deepseek-ai/dsh@0.3.0-rc.1` (which requires Node `^24.22.3 || >=26.13.1`):

```bash
npx @deepseek-ai/dsh@0.3.0-rc.1 plugin --profile web add @kunolu/dsh-sbtd@next
npx @deepseek-ai/dsh@0.3.0-rc.1 --profile web --dump-config
```

Optional notes: [docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md](docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md).


## Roadmap

This repository ships **two host plugins** only: `omp-sbtd` and `dsh-sbtd`.

- **omp-sbtd** `0.2.0-rc.4` is an unpublished repository candidate ([PRD](docs/prd/omp-sbtd-0.2.0-rc.4.md)): canonical vendor/lock upgraded to **640-skills v2.2.0** (`170dc77a44b4064defbe1d220d65bec926960d26`, `stableSet` `2026-11-11.1`, retiring the temporary `r1-manuals` partial selection), legacy Trellis/GitNexus/Graft removed from runtime/rules/commands, read-only `languageTooling` summary added to `/sbtd doctor`, and host range upgraded to `@oh-my-pi/pi-coding-agent` `>=19.1.0 <20` (dev pin `19.1.0`). Prior unpublished candidate `0.2.0-rc.3` was merged via [PR132](https://github.com/KunoLu/sbtd-plugins/pull/132) (`1f188641c594bb51e701c51b6d2692be65218214`, `1f18864`). Historical rc.2 release: [`omp-sbtd-v0.2.0-rc.2`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.2). Local build/pack/smoke results do not replace trusted `omp-section4-publish-gate` evidence for the same full artifact digest from immutable main; publication remains separately authorized and compatibility certification stays decoupled from publication.
- **dsh-sbtd** `0.2.0-rc.4` is an unpublished repository candidate ([PRD](docs/prd/dsh-sbtd-0.2.0-rc.4.md)): manuals aligned to **640-skills v2.2.0** (`170dc77a44b4064defbe1d220d65bec926960d26`), Graft backend retired in favor of source/LSP/contract structural evidence, `sbtd_lessons` evolved to `structural-mismatch` (keeping read-only `graft-mismatch` compatibility), and host range expanded to `>=0.2.0-rc.2 <0.4.0-0` (dev pin `@deepseek-ai/dsh@0.3.0-rc.1`). Latest published release: [`dsh-sbtd-v0.2.0-rc.3`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.3) (GitHub prerelease 2026-11-18 20:41:17 +08:00; npm 2026-11-18 20:28:55 +08:00; 2026-11-26 lookup found `next` and `latest` pointing to `0.2.0-rc.3`). Earlier historical `0.2.0-rc.2` release: [`dsh-sbtd-v0.2.0-rc.2`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.2). Shell plugin scheme **2a**, **T0–T5**, and the completed [0.2.0-rc.1/rc.2 task rows 0–G](docs/prd/dsh-sbtd-0.2.0-rc.1.md#3-任务表) remain documented history. Earlier technical design: [`v1.2`](docs/prd/dsh-sbtd-technical-design-and-task-breakdown.v1.2.md).
- **session_compact** shipped in `omp-sbtd 0.2.0-rc.2`: PRD [#120](https://github.com/KunoLu/sbtd-plugins/pull/120) (`67465db`), decisions [#122](https://github.com/KunoLu/sbtd-plugins/pull/122) (`6843878`), and code [#123](https://github.com/KunoLu/sbtd-plugins/pull/123) (`008cea7`) are merged. It is a required event under `omp-extension-v2` / `omp-host-events-v2`; handoff proof requires a correlated event with `compactionEntry.method === "handoff"`.

## Development

- Node 22 or newer
- pnpm 11.17

```bash
pnpm install
pnpm build
pnpm test
```

Repository maintenance uses the SBTD `v2.2.0` project rules (`AGENTS.md`, no managed Graft block; structural evidence prefers actual source, LSP, and contracts with optional `ast-grep` / `rg`, and legacy `docs/CONTEXT.md` stays read-only); this does not automatically change published plugin versions. Before changing a component or layer, read its guidelines under [docs/spec](docs/spec/), and consult the [lesson index](docs/lessons/index.md). Shared history is in `ai/tasks/`; unowned legacy documents are preserved under `docs/legacy-archive/`. Reports and local state remain ignored.

## License

Apache-2.0.
