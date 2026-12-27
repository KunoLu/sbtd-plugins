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
| `@kunolu/omp-sbtd` | [`packages/omp-sbtd`](packages/omp-sbtd/README.md) | `0.2.0-rc.5`: `/sbtd`, embedded Kit, `doctor`, and `onboard`. |
| `@kunolu/dsh-sbtd` | [`packages/dsh-sbtd`](packages/dsh-sbtd/README.md) | `0.2.0-rc.5`: `sbtd` section, in-process state, `sbtd_plan`, `sbtd_review`, hooks, and manuals. |

## Install

Both `0.2.0-rc.5` packages were published on 2026-12-15 (UTC). Use the exact
pins below; both npm `next` and `latest` pointed to this RC when checked on 2026-12-16.
See [OMP on npm](https://www.npmjs.com/package/@kunolu/omp-sbtd/v/0.2.0-rc.5) and its [GitHub Pre-release](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.5),
or [DSH on npm](https://www.npmjs.com/package/@kunolu/dsh-sbtd/v/0.2.0-rc.5) and its [GitHub Pre-release](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.5).
Availability, installability, and compatibility certification are separate.
The [post-release OMP certification record](packages/omp-sbtd/CHANGELOG.md#post-release-compatibility-certification)
covers exactly OMP `19.1.0`, `19.6.1`, `19.7.0`, `19.8.6`, and `19.8.14`, not the entire peer range.

OMP uses `omp@19.6.1` for development and declares `peerDependencies` of `>=19.1.0 <20`.
The npm host CLI requires **Bun >=1.4.4** and its platform-native dependencies;
Node/npm installation tooling is separate. OMP 18.x users must pin `0.2.0-rc.3`
or `0.2.0-rc.2`; OMP 17.x users must pin `0.1.x`.

```bash
omp plugin install @kunolu/omp-sbtd@0.2.0-rc.5
```

DSH declares `>=0.2.0-rc.2 <0.4.0-0` in both `peerDependencies` and `engines.dsh`.
Its development host is `@deepseek-ai/dsh@0.3.0-rc.2` (Node `^24.22.3 || >=26.13.1`).

```bash
npx @deepseek-ai/dsh@0.3.0-rc.2 plugin --profile web add @kunolu/dsh-sbtd@0.2.0-rc.5
npx @deepseek-ai/dsh@0.3.0-rc.2 --profile web --dump-config
```

Expect dump-config id: sbtd.

Compatible `0.2.x` floor host (`@deepseek-ai/dsh@0.2.0-rc.2`):

```bash
npx @deepseek-ai/dsh@0.2.0-rc.2 plugin --profile web add @kunolu/dsh-sbtd@0.2.0-rc.5
npx @deepseek-ai/dsh@0.2.0-rc.2 --profile web --dump-config
```

Optional global install (for `@deepseek-ai/dsh@0.3.0-rc.2` or compatible `0.2.x` host):

```bash
npm i -g @deepseek-ai/dsh@0.3.0-rc.2
dsh plugin --profile web add @kunolu/dsh-sbtd@0.2.0-rc.5
dsh --profile web --dump-config
dsh web --no-open
```

Optional notes: [docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md](docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md).


## Roadmap

This repository ships **two host plugins** only: `omp-sbtd` and `dsh-sbtd`.

Both `0.2.0-rc.5` packages use `640-skills v2.3.0` (`29c001ada4f97d0bdc90dbbc6824543b325efd49`).

| Version | Scope and merged source |
| --- | --- |
| [`omp-sbtd 0.2.0-rc.5`](docs/prd/omp-sbtd-0.2.0-rc.5.md) | Embedded Kit; UI requires `impeccable` and `shadcn`; native `/skill:home` (option 1A). [PR #138](https://github.com/KunoLu/sbtd-plugins/pull/138), `6014829`. |
| [`dsh-sbtd 0.2.0-rc.5`](docs/prd/dsh-sbtd-0.2.0-rc.5.md) | Bundled manuals and the new development host pin. [PR #137](https://github.com/KunoLu/sbtd-plugins/pull/137), `ffda1df`. |

### Published history

The OMP `0.2.0-rc.4` CI below does not certify interactive CLI/TUI, model
end-to-end, or full-host behavior. The earlier `18.11.1` evidence belongs to
`0.2.0-rc.2`; neither release's evidence transfers to `0.2.0-rc.5`.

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
