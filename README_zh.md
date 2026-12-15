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
| `@kunolu/omp-sbtd` | [`packages/omp-sbtd`](packages/omp-sbtd/README.zh.md) | OMP SBTD workflow 插件，提供 `/sbtd`、内嵌 kit、`doctor` 与 `onboard`。已发布预发布版本 **0.2.0-rc.4**（2026-12-15，[PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) `be099ddb`，GitHub prerelease [`omp-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.4)，npm dist-tag `next` 与 `latest` 均指向 `0.2.0-rc.4`）将内嵌 kit 与运行时对齐 `640-skills v2.2.0`，清除遗留 Trellis/GitNexus/Graft，为 `/sbtd doctor` 新增只读 `languageTooling` 摘要，并将宿主范围升级至 `@oh-my-pi/pi-coding-agent` `>=19.1.0 <20`（开发宿主钉 `19.1.0`）。更早的 npm 历史版本包含 **0.2.0-rc.3**（通过 [PR132](https://github.com/KunoLu/sbtd-plugins/pull/132) 合入，`1f18864`）与 **0.2.0-rc.2**。 |
| `@kunolu/dsh-sbtd` | [`packages/dsh-sbtd`](packages/dsh-sbtd/README.zh.md) | DSH SBTD 适配器：sbtd section、进程内状态、`sbtd_plan`、`sbtd_review`、hooks、`manuals/`。已发布预发布版本 **0.2.0-rc.4**（2026-12-15，[PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) `be099ddb`，GitHub prerelease [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4)，npm dist-tag `next` 与 `latest` 均指向 `0.2.0-rc.4`）将手册对齐 `640-skills v2.2.0`、彻底退役 Graft 并将宿主范围扩展至 `>=0.2.0-rc.2 <0.4.0-0`（开发宿主钉 `@deepseek-ai/dsh@0.3.0-rc.1`）。更早历史发布为 **0.2.0-rc.3**（[`dsh-sbtd-v0.2.0-rc.3`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.3)，2026-11-18）与 **0.2.0-rc.2**（[`dsh-sbtd-v0.2.0-rc.2`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.2)，2026-10-23）。 |

## 安装

**OMP `0.2.0-rc.4`** 已于 2026-12-15 发布，源自 [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135)（`main` `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`）：GitHub prerelease [`omp-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.4)（`8e9db52a -> be099ddb`），npm `dist.shasum` `5321d5d4a36895c9ff725dec4ae7e5393353c98e`，dist-tag `next` 与 `latest` 均指向 `0.2.0-rc.4`，且云端 CI 均已通过：[`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146)（`main@be099ddb` `workflow_dispatch`）与 [`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029)（PR #135 `pull_request`，head `33101f05`，与 `be099ddb` 树一致）。

```bash
omp plugin install @kunolu/omp-sbtd@0.2.0-rc.4
```

为便于复现，建议优先固定精确 RC 版本，而不是使用 `@latest` 等会移动的 dist-tag。**published** 不是 **installable** 不是 **certified**。兼容性认证与发布解耦。

`0.2.0-rc.4` 声明 peer `@oh-my-pi/pi-coding-agent` `>=19.1.0 <20`，开发 pin 为 `19.1.0`（不再支持 OMP 18.x；OMP 18.x 用户须显式钉 `0.2.0-rc.3` 或 `0.2.0-rc.2`，两者均已在 npm 历史版本中发布；OMP 17.x 用户须显式钉 `0.1.x`）。官方 OMP 19.1.0+ 要求 **Bun >=1.4.4** 及对应平台 native 依赖；Node/npm 安装工具另计。

> 此前 18.11.1 证据属于 rc.2，不能转借给 `0.2.0-rc.4`；`0.2.0-rc.4` 不支持 omp 17.x 与 18.x。`0.2.0-rc.4` 的受信云端 CI `omp-section4-publish-gate`（`49464987146`，`main@be099ddb` `workflow_dispatch`）已通过，覆盖无 Provider 请求的四命令 SDK/RPC 验收；`omp-runtime-linux-probe`（`49464682029`，PR #135 `pull_request`，head `33101f05`，与 `be099ddb` 树一致）亦已通过；两者均不代表交互式 CLI/TUI、模型或完整宿主认证。

DSH 宿主支持范围：`>=0.2.0-rc.2 <0.4.0-0`（兼容下限 `@deepseek-ai/dsh@0.2.0-rc.2`）。[未发布的 `0.2.0-rc.5` 候选](docs/prd/dsh-sbtd-0.2.0-rc.5.md)保留该范围，开发宿主钉为 `@deepseek-ai/dsh@0.3.0-rc.2`，内嵌 `640-skills v2.3.0` 手册。

**DSH `0.2.0-rc.4`** 已于 2026-12-15 发布，源自 [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135)（`main` `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`）：GitHub prerelease [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4)（`194132b5 -> be099ddb`），npm `dist.shasum` `54126b63c79f2c7d31aae78d81e25fa5125e86b2`，dist-tag `next` 与 `latest` 均指向 `0.2.0-rc.4`，且云端 CI 均已通过：[`dsh-host-compat`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464982214)（`main@be099ddb` `workflow_dispatch`）与 [`dsh-manuals-pin`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682067)（PR #135 `pull_request`，head `33101f05`，与 `be099ddb` 树一致）。手册已对齐 `640-skills v2.2.0`、彻底退役 Graft、`sbtd_lessons` 演进为 `structural-mismatch`（保留历史 `graft-mismatch` 只读兼容），并扩展支持 `@deepseek-ai/dsh@0.3.0-rc.1`。更早历史发布为 **0.2.0-rc.3**（2026-11-18）与 **0.2.0-rc.2**（2026-10-23）。

搭配 `@deepseek-ai/dsh@0.3.0-rc.2`（要求 Node `^24.22.3 || >=26.13.1`）安装已发布的 `@kunolu/dsh-sbtd@next`（不要使用 `@latest` 或 GitHub 路径）：

```bash
npx @deepseek-ai/dsh@0.3.0-rc.2 plugin --profile web add @kunolu/dsh-sbtd@next
npx @deepseek-ai/dsh@0.3.0-rc.2 --profile web --dump-config
```

dump-config 应含 id: sbtd。

兼容的 `0.2.x` 下限宿主（`@deepseek-ai/dsh@0.2.0-rc.2`）：

```bash
npx @deepseek-ai/dsh@0.2.0-rc.2 plugin --profile web add @kunolu/dsh-sbtd@next
npx @deepseek-ai/dsh@0.2.0-rc.2 --profile web --dump-config
```

可选全局安装（适用于 `@deepseek-ai/dsh@0.3.0-rc.2` 或兼容 `0.2.x` 宿主）：

```bash
npm i -g @deepseek-ai/dsh@0.3.0-rc.2
dsh plugin --profile web add @kunolu/dsh-sbtd@next
dsh --profile web --dump-config
dsh web --no-open
```

可选说明：[docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md](docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md).


## 路线图

本仓库只交付 **两个宿主插件**：`omp-sbtd` 与 `dsh-sbtd`。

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
