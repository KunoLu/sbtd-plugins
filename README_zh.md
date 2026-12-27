<p align="center">
  <a href="./README.md">EN</a>
  ·
  <a href="./README_zh.md">中文</a>
</p>

# sbtd-plugins

SBTD 宿主插件 monorepo：OMP / DSH 宿主适配器，OMP workflow kit 内嵌在 `packages/omp-sbtd` 中。

## 目录

- [包](#包)
- [安装](#安装)
- [路线图](#路线图)
- [开发](#开发)
- [许可证](#许可证)

## 包

| 包 | 路径 | 说明 |
| --- | --- | --- |
| `@kunolu/omp-sbtd` | [`packages/omp-sbtd`](packages/omp-sbtd/README.zh.md) | `0.2.0-rc.5`：`/sbtd`、内嵌 Kit、`doctor` 与 `onboard`。 |
| `@kunolu/dsh-sbtd` | [`packages/dsh-sbtd`](packages/dsh-sbtd/README.zh.md) | `0.2.0-rc.5`：`sbtd` section、进程内状态、`sbtd_plan`、`sbtd_review`、hooks 与手册。 |

## 安装

两个 `0.2.0-rc.5` 包均于 2026-12-15（UTC）发布。请使用下方的精确版本；
2026-12-16 核查时，两包的 npm `next` 和 `latest` 均指向该 RC。
通过 [OMP npm 版本页](https://www.npmjs.com/package/@kunolu/omp-sbtd/v/0.2.0-rc.5)和 [GitHub Pre-release](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.5)，
或 [DSH npm 版本页](https://www.npmjs.com/package/@kunolu/dsh-sbtd/v/0.2.0-rc.5)和 [GitHub Pre-release](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.5)核验产物。
产物可用、可安装和兼容性认证是不同状态。
[OMP 发布后认证记录](packages/omp-sbtd/CHANGELOG.zh.md#发布后兼容性认证)仅覆盖
OMP `19.1.0`、`19.6.1`、`19.7.0`、`19.8.6` 和 `19.8.14` 五个精确版本，不覆盖整个 peer 范围。

OMP 开发宿主钉为 `omp@19.6.1`，`peerDependencies` 范围为 `>=19.1.0 <20`。
npm 包提供的 OMP 宿主 CLI 要求 **Bun >=1.4.4** 及对应平台原生依赖；Node/npm 安装工具另计。
OMP 18.x 用户须显式钉 `0.2.0-rc.3` 或 `0.2.0-rc.2`，OMP 17.x 用户须钉 `0.1.x`。

```bash
omp plugin install @kunolu/omp-sbtd@0.2.0-rc.5
```

DSH 的 `peerDependencies` 和 `engines.dsh` 均声明 `>=0.2.0-rc.2 <0.4.0-0`。
开发宿主为 `@deepseek-ai/dsh@0.3.0-rc.2`（要求 Node `^24.22.3 || >=26.13.1`）。

```bash
npx @deepseek-ai/dsh@0.3.0-rc.2 plugin --profile web add @kunolu/dsh-sbtd@0.2.0-rc.5
npx @deepseek-ai/dsh@0.3.0-rc.2 --profile web --dump-config
```

dump-config 应含 id: sbtd。

兼容的 `0.2.x` 下限宿主（`@deepseek-ai/dsh@0.2.0-rc.2`）：

```bash
npx @deepseek-ai/dsh@0.2.0-rc.2 plugin --profile web add @kunolu/dsh-sbtd@0.2.0-rc.5
npx @deepseek-ai/dsh@0.2.0-rc.2 --profile web --dump-config
```

可选全局安装（适用于 `@deepseek-ai/dsh@0.3.0-rc.2` 或兼容 `0.2.x` 宿主）：

```bash
npm i -g @deepseek-ai/dsh@0.3.0-rc.2
dsh plugin --profile web add @kunolu/dsh-sbtd@0.2.0-rc.5
dsh --profile web --dump-config
dsh web --no-open
```

可选说明：[docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md](docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md).


## 路线图

本仓库只交付 **两个宿主插件**：`omp-sbtd` 与 `dsh-sbtd`。

两个 `0.2.0-rc.5` 包均对齐 `640-skills v2.3.0`（`29c001ada4f97d0bdc90dbbc6824543b325efd49`）。

| 版本 | 范围与已合入来源 |
| --- | --- |
| [`omp-sbtd 0.2.0-rc.5`](docs/prd/omp-sbtd-0.2.0-rc.5.md) | 内嵌 Kit；UI 要求 `impeccable` 与 `shadcn` 同时存在；原生 `/skill:home`（方案 1A）。[PR #138](https://github.com/KunoLu/sbtd-plugins/pull/138)，`6014829`。 |
| [`dsh-sbtd 0.2.0-rc.5`](docs/prd/dsh-sbtd-0.2.0-rc.5.md) | 内嵌手册与新版开发宿主钉。[PR #137](https://github.com/KunoLu/sbtd-plugins/pull/137)，`ffda1df`。 |

### 发布历史

下列 OMP `0.2.0-rc.4` CI 不代表交互式 CLI/TUI、模型端到端或完整宿主认证。
早期 `18.11.1` 证据仅属于 `0.2.0-rc.2`；两版的证据均不转借给 `0.2.0-rc.5`。

- **omp-sbtd** `0.2.0-rc.4` 已于 2026-12-15 发布（[PRD](docs/prd/omp-sbtd-0.2.0-rc.4.md)、[PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`、GitHub prerelease [`omp-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.4) `8e9db52a -> be099ddb`、npm `dist.shasum` `5321d5d4a36895c9ff725dec4ae7e5393353c98e`、dist-tag `next` 与 `latest` 均指向 `0.2.0-rc.4`；云端 CI：[`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146) 于 `main@be099ddb` `workflow_dispatch` 通过并覆盖四命令 SDK/RPC 验收，[`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029) 于 PR #135 `pull_request` head `33101f05`（与 `be099ddb` 树一致）通过）：Canonical vendor/lock 全量升至 **640-skills v2.2.0**（`170dc77a44b4064defbe1d220d65bec926960d26`，`stableSet` `2026-11-11.1`，退役临时 `r1-manuals` 局部樱桃摘取机制），运行时/规则/命令面彻底清除遗留 Trellis/GitNexus/Graft，`/sbtd doctor` 新增只读 `languageTooling` 摘要，宿主范围升级至 `@oh-my-pi/pi-coding-agent` `>=19.1.0 <20`（开发宿主钉 `19.1.0`）。更早的 npm 历史版本包含 `0.2.0-rc.3`（通过 [PR132](https://github.com/KunoLu/sbtd-plugins/pull/132) 合入，`1f188641c594bb51e701c51b6d2692be65218214`，`1f18864`）与 [`omp-sbtd-v0.2.0-rc.2`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.2)。兼容性认证继续与发布解耦。
- **dsh-sbtd** `0.2.0-rc.4` 已于 2026-12-15 发布（[PRD](docs/prd/dsh-sbtd-0.2.0-rc.4.md)、[PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`、GitHub prerelease [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4) `194132b5 -> be099ddb`、npm `dist.shasum` `54126b63c79f2c7d31aae78d81e25fa5125e86b2`、dist-tag `next` 与 `latest` 均指向 `0.2.0-rc.4`；云端 CI：[`dsh-host-compat`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464982214) 于 `main@be099ddb` `workflow_dispatch` 通过，[`dsh-manuals-pin`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682067) 于 PR #135 `pull_request` head `33101f05`（与 `be099ddb` 树一致）通过）：手册对齐 **640-skills v2.2.0**（`170dc77a44b4064defbe1d220d65bec926960d26`），彻底退役 Graft 后端并改为源码 / LSP / contract 结构证据，`sbtd_lessons` 演进为 `structural-mismatch`（保留历史 `graft-mismatch` 只读兼容），宿主范围扩展至 `>=0.2.0-rc.2 <0.4.0-0`（开发宿主钉 `@deepseek-ai/dsh@0.3.0-rc.1`）。更早历史发布见 [`dsh-sbtd-v0.2.0-rc.3`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.3)（2026-11-18）与 [`dsh-sbtd-v0.2.0-rc.2`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.2)（2026-10-23）。Shell plugin scheme **2a**、**T0–T5** 及已完成的 [0.2.0-rc.1/rc.2 任务表 0–G 行](docs/prd/dsh-sbtd-0.2.0-rc.1.md#3-任务表) 保留为历史；前代技术设计见 [`v1.2`](docs/prd/dsh-sbtd-technical-design-and-task-breakdown.v1.2.md)。
- **session_compact** 已随 `omp-sbtd 0.2.0-rc.2` 发布：PRD [#120](https://github.com/KunoLu/sbtd-plugins/pull/120)（`67465db`）、decisions [#122](https://github.com/KunoLu/sbtd-plugins/pull/122)（`6843878`）、code [#123](https://github.com/KunoLu/sbtd-plugins/pull/123)（`008cea7`）均已合并。它是 `omp-extension-v2` / `omp-host-events-v2` 的必需事件；handoff 证明须关联事件且满足 `compactionEntry.method === "handoff"`。

## 开发

- Node 22 或更高
- pnpm 11.17

```bash
pnpm install
pnpm build
pnpm test
```

仓库维护使用 SBTD `v2.2.0` 项目规则（`AGENTS.md`，无受管 Graft 块；结构证据优先源码、LSP 与 contract，按需使用 `ast-grep` / `rg`，历史 `docs/CONTEXT.md` 保持只读），不自动改变插件已发布版本。修改组件或层之前先读 [docs/spec](docs/spec/) 对应规范，并按[lesson 索引](docs/lessons/index.md)查阅经验。共享历史位于 `ai/tasks/`，未归属具体任务的旧文档保留在 `docs/legacy-archive/`；报告与本地状态继续忽略。

## 许可证

Apache-2.0.
