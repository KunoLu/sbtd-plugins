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
| `@kunolu/omp-sbtd` | [`packages/omp-sbtd`](packages/omp-sbtd/README.md) | OMP SBTD workflow plugin. Provides `/sbtd`, an embedded kit, `doctor`, and `onboard`. Published prerelease **0.2.0-rc.4** (2026-12-15, [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) `be099ddb`, GitHub prerelease [`omp-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.4), npm dist-tags `next` and `latest` both pointing to `0.2.0-rc.4`) aligns the embedded kit and runtime to `640-skills v2.2.0`, removes legacy Trellis/GitNexus/Graft support, adds read-only `languageTooling` to `/sbtd doctor`, and upgrades host support to `@oh-my-pi/pi-coding-agent` `>=19.1.0 <20` (dev pin `19.1.0`). Earlier historical versions in npm history include **0.2.0-rc.3** (merged via [PR132](https://github.com/KunoLu/sbtd-plugins/pull/132), `1f18864`) and **0.2.0-rc.2**. |
| `@kunolu/dsh-sbtd` | [`packages/dsh-sbtd`](packages/dsh-sbtd/README.md) | DSH SBTD adapter: sbtd section, in-process state, `sbtd_plan`, `sbtd_review`, hooks, and `manuals/`. Published prerelease **0.2.0-rc.4** (2026-12-15, [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) `be099ddb`, GitHub prerelease [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4), npm dist-tags `next` and `latest` both pointing to `0.2.0-rc.4`) aligns manuals to `640-skills v2.2.0`, retires Graft, and expands host support to `>=0.2.0-rc.2 <0.4.0-0` (dev pin `@deepseek-ai/dsh@0.3.0-rc.1`). Earlier historical releases: **0.2.0-rc.3** ([`dsh-sbtd-v0.2.0-rc.3`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.3), 2026-11-18) and **0.2.0-rc.2** ([`dsh-sbtd-v0.2.0-rc.2`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.2), 2026-10-23). |

## Install

**OMP `0.2.0-rc.4`** was published on 2026-12-15 from [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) (`main` `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`): GitHub prerelease [`omp-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.4) (`8e9db52a -> be099ddb`), npm `dist.shasum` `5321d5d4a36895c9ff725dec4ae7e5393353c98e`, with both `next` and `latest` pointing to `0.2.0-rc.4`, and cloud CI passing: [`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146) (`main@be099ddb` `workflow_dispatch`) and [`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029) (PR #135 `pull_request`, head `33101f05`, tree-identical to `be099ddb`).

```bash
omp plugin install @kunolu/omp-sbtd@0.2.0-rc.4
```

Prefer the exact RC over a moving dist-tag such as `@latest` for reproducibility. **published** is not **installable** is not **certified**. Compatibility certification is decoupled from publish.

`0.2.0-rc.4` declares peer `@oh-my-pi/pi-coding-agent` `>=19.1.0 <20` and development pin `19.1.0` (dropping OMP 18.x; OMP 18.x users must pin `0.2.0-rc.3` or `0.2.0-rc.2`, both published in npm history, and OMP 17.x users must pin `0.1.x`). Official OMP 19.1.0+ requires **Bun >=1.4.4** and its platform-native dependencies; Node/npm installation tooling is separate.

> Prior 18.11.1 evidence belongs to rc.2 and does not transfer to `0.2.0-rc.4`; omp 17.x and 18.x are unsupported by `0.2.0-rc.4`. For `0.2.0-rc.4`, trusted cloud CI `omp-section4-publish-gate` (`49464987146`, `main@be099ddb` `workflow_dispatch`) passed—covering four-command SDK/RPC acceptance without a Provider request—and `omp-runtime-linux-probe` (`49464682029`, PR #135 `pull_request`, head `33101f05`, tree-identical to `be099ddb`) passed; neither constitutes interactive CLI/TUI, model, or full-Host certification.

DSH host range: `>=0.2.0-rc.2 <0.4.0-0` (floor `@deepseek-ai/dsh@0.2.0-rc.2`). The [unpublished `0.2.0-rc.5` candidate](docs/prd/dsh-sbtd-0.2.0-rc.5.md) keeps that range, pins development to `@deepseek-ai/dsh@0.3.0-rc.2`, and bundles `640-skills v2.3.0` manuals.

**DSH `0.2.0-rc.4`** was published on 2026-12-15 from [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) (`main` `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`): GitHub prerelease [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4) (`194132b5 -> be099ddb`), npm `dist.shasum` `54126b63c79f2c7d31aae78d81e25fa5125e86b2`, with both `next` and `latest` pointing to `0.2.0-rc.4`, and cloud CI passing: [`dsh-host-compat`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464982214) (`main@be099ddb` `workflow_dispatch`) and [`dsh-manuals-pin`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682067) (PR #135 `pull_request`, head `33101f05`, tree-identical to `be099ddb`). It aligns manuals to `640-skills v2.2.0`, retires Graft, evolves `sbtd_lessons` to `structural-mismatch` (with read-only legacy `graft-mismatch` compatibility), and expands host compatibility to `@deepseek-ai/dsh@0.3.0-rc.1`. Earlier historical releases: **0.2.0-rc.3** (2026-11-18) and **0.2.0-rc.2** (2026-10-23).

Install the published `@kunolu/dsh-sbtd@next` (not `@latest` or a GitHub path) with `@deepseek-ai/dsh@0.3.0-rc.2` (which requires Node `^24.22.3 || >=26.13.1`):

```bash
npx @deepseek-ai/dsh@0.3.0-rc.2 plugin --profile web add @kunolu/dsh-sbtd@next
npx @deepseek-ai/dsh@0.3.0-rc.2 --profile web --dump-config
```

Expect dump-config id: sbtd.

Compatible `0.2.x` floor host (`@deepseek-ai/dsh@0.2.0-rc.2`):

```bash
npx @deepseek-ai/dsh@0.2.0-rc.2 plugin --profile web add @kunolu/dsh-sbtd@next
npx @deepseek-ai/dsh@0.2.0-rc.2 --profile web --dump-config
```

Optional global install (for `@deepseek-ai/dsh@0.3.0-rc.2` or compatible `0.2.x` host):

```bash
npm i -g @deepseek-ai/dsh@0.3.0-rc.2
dsh plugin --profile web add @kunolu/dsh-sbtd@next
dsh --profile web --dump-config
dsh web --no-open
```

Optional notes: [docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md](docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md).


## Roadmap

This repository ships **two host plugins** only: `omp-sbtd` and `dsh-sbtd`.

- **omp-sbtd** `0.2.0-rc.4` was published on 2026-12-15 ([PRD](docs/prd/omp-sbtd-0.2.0-rc.4.md), [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`, GitHub prerelease [`omp-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.4) `8e9db52a -> be099ddb`, npm `dist.shasum` `5321d5d4a36895c9ff725dec4ae7e5393353c98e`, dist-tags `next` and `latest` both pointing to `0.2.0-rc.4`; cloud CI: [`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146) PASSED on `main@be099ddb` `workflow_dispatch` covering four-command SDK/RPC acceptance, and [`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029) PASSED on PR #135 `pull_request` head `33101f05`, tree-identical to `be099ddb`): canonical vendor/lock upgraded to **640-skills v2.2.0** (`170dc77a44b4064defbe1d220d65bec926960d26`, `stableSet` `2026-11-11.1`, retiring the temporary `r1-manuals` partial selection), legacy Trellis/GitNexus/Graft removed from runtime/rules/commands, read-only `languageTooling` summary added to `/sbtd doctor`, and host range upgraded to `@oh-my-pi/pi-coding-agent` `>=19.1.0 <20` (dev pin `19.1.0`). Earlier historical versions in npm history include `0.2.0-rc.3` (merged via [PR132](https://github.com/KunoLu/sbtd-plugins/pull/132), `1f188641c594bb51e701c51b6d2692be65218214`, `1f18864`) and [`omp-sbtd-v0.2.0-rc.2`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.2). Compatibility certification stays decoupled from publication.
- **dsh-sbtd** `0.2.0-rc.4` was published on 2026-12-15 ([PRD](docs/prd/dsh-sbtd-0.2.0-rc.4.md), [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`, GitHub prerelease [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4) `194132b5 -> be099ddb`, npm `dist.shasum` `54126b63c79f2c7d31aae78d81e25fa5125e86b2`, dist-tags `next` and `latest` both pointing to `0.2.0-rc.4`; cloud CI: [`dsh-host-compat`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464982214) PASSED on `main@be099ddb` `workflow_dispatch`, and [`dsh-manuals-pin`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682067) PASSED on PR #135 `pull_request` head `33101f05`, tree-identical to `be099ddb`): manuals aligned to **640-skills v2.2.0** (`170dc77a44b4064defbe1d220d65bec926960d26`), Graft backend retired in favor of source/LSP/contract structural evidence, `sbtd_lessons` evolved to `structural-mismatch` (keeping read-only `graft-mismatch` compatibility), and host range expanded to `>=0.2.0-rc.2 <0.4.0-0` (dev pin `@deepseek-ai/dsh@0.3.0-rc.1`). Earlier historical releases: [`dsh-sbtd-v0.2.0-rc.3`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.3) (2026-11-18) and [`dsh-sbtd-v0.2.0-rc.2`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.2) (2026-10-23). Shell plugin scheme **2a**, **T0–T5**, and the completed [0.2.0-rc.1/rc.2 task rows 0–G](docs/prd/dsh-sbtd-0.2.0-rc.1.md#3-任务表) remain documented history. Earlier technical design: [`v1.2`](docs/prd/dsh-sbtd-technical-design-and-task-breakdown.v1.2.md).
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
