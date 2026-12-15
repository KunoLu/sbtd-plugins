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
| `@kunolu/omp-sbtd` | [`packages/omp-sbtd`](packages/omp-sbtd/README.zh.md) | OMP SBTD workflow 插件，提供 `/sbtd`、内嵌 kit、`doctor` 与 `onboard`。仓库候选 **0.2.0-rc.4**（未发布）将内嵌 kit 与运行时对齐 `640-skills v2.2.0`，清除遗留 Trellis/GitNexus/Graft，为 `/sbtd doctor` 新增只读 `languageTooling` 摘要，并将宿主范围升级至 `@oh-my-pi/pi-coding-agent` `>=19.1.0 <20`（开发宿主钉 `19.1.0`）。前序未发布候选 **0.2.0-rc.3** 已通过 [PR132](https://github.com/KunoLu/sbtd-plugins/pull/132) 合入（`1f18864`）；**0.2.0-rc.2** 为已记录的历史发布。 |
| `@kunolu/dsh-sbtd` | [`packages/dsh-sbtd`](packages/dsh-sbtd/README.zh.md) | DSH SBTD 适配器：sbtd section、进程内状态、`sbtd_plan`、`sbtd_review`、hooks、`manuals/`。仓库候选 **0.2.0-rc.4**（未发布）将手册对齐 `640-skills v2.2.0`、彻底退役 Graft 并将宿主范围扩展至 `>=0.2.0-rc.2 <0.4.0-0`（开发宿主钉 `@deepseek-ai/dsh@0.3.0-rc.1`）。最近已发布版本为 **0.2.0-rc.3**（npm 2026-11-18 20:28:55 +08:00，GitHub prerelease [`dsh-sbtd-v0.2.0-rc.3`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.3) 2026-11-18 20:41:17 +08:00；2026-11-26 查询 `next` 与 `latest` 均指向 `0.2.0-rc.3`）。更早历史发布为 **0.2.0-rc.2**。 |

## 安装

**OMP 0.2.0-rc.4** 仓库候选处于准备中（尚未发布）；前序候选 `0.2.0-rc.3`（已由 [PR132](https://github.com/KunoLu/sbtd-plugins/pull/132) 合入为 `1f18864`）同样未发布：2026-11-26 查询 `latest` 与 `next` 仍指向 `0.2.0-rc.2`。历史 `@kunolu/omp-sbtd@0.2.0-rc.2` 于 2026-10-23 20:44:10 +08:00 发布，当时记录的 `next` 与 `latest` 指向它。以下命令是准备用于 `0.2.0-rc.4` 的安装钉；发布以及把 `latest`/`next` 指到 `0.2.0-rc.4` 都还没有发生，因此不要把会移动的 `@latest`/`@next` 当作这个版本。

```bash
omp plugin install @kunolu/omp-sbtd@0.2.0-rc.4
```

为便于复现，建议优先固定精确 RC 版本，而不是使用 `@latest` 等会移动的 dist-tag。**published** 不是 **installable** 不是 **certified**。兼容性认证与发布解耦。

`0.2.0-rc.4` 候选声明 peer `@oh-my-pi/pi-coding-agent` `>=19.1.0 <20`，开发 pin 为 `19.1.0`（不再支持 OMP 18.x；OMP 18.x 用户须显式钉 `0.2.0-rc.2`，OMP 17.x 用户须显式钉 `0.1.x`）。官方 OMP 19.1.0+ 要求 **Bun >=1.3.14** 及对应平台 native 依赖；Node/npm 安装工具另计。发布发生前，经授权验证候选仍须用精确受审本地 `kunolu-omp-sbtd-0.2.0-rc.4.tgz`，不得以假定 Registry 版本或源码目录链接替代；上面的钉版仅在 `0.2.0-rc.4` 实际发布后适用，2026-11-26 查询中会移动的 `@latest`/`@next` 仍指向 `0.2.0-rc.2`。

> 此前 18.11.1 证据属于 rc.2，包括本地 `0375a386…` 包的 SDK/RPC 四命令结果；CLI 尝试停在默认模型前置。它们不能转借给 `0.2.0-rc.4`，也不证明 rc.4 Host/CLI/TUI、模型或受信 §4 通过。历史 2026-10-19 D11 记录上游最新为 18.12.2；`0.2.0-rc.4` 不支持 omp 17.x 与 18.x。

DSH 宿主支持范围（`0.2.0-rc.4` 候选）：`>=0.2.0-rc.2 <0.4.0-0`（兼容下限 `@deepseek-ai/dsh@0.2.0-rc.2`，开发宿主钉 `@deepseek-ai/dsh@0.3.0-rc.1`）。

DSH 插件仓库候选 **0.2.0-rc.4** 处于准备中（尚未发布）：手册对齐 `640-skills v2.2.0`、彻底退役 Graft、`sbtd_lessons` 演进为 `structural-mismatch`（保留历史 `graft-mismatch` 只读兼容），并扩展支持 `@deepseek-ai/dsh@0.3.0-rc.1`。最近已发布版本为 **0.2.0-rc.3**（npm 发布时间 2026-11-18 20:28:55 +08:00，GitHub prerelease [`dsh-sbtd-v0.2.0-rc.3`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.3) 发布时间 2026-11-18 20:41:17 +08:00；2026-11-26 查询 `next` 与 `latest` 均指向 `0.2.0-rc.3`）。更早历史版本 **0.2.0-rc.2** 已于 2026-10-23 17:08:50 +08:00 发布。

在 `0.2.0-rc.4` 正式发布并把 `@next` dist-tag 从 `0.2.0-rc.3` 切换过去之前，当前安装指引保持与已发布 `0.2.0-rc.3` 匹配的 `0.2.x` 宿主组合（`@deepseek-ai/dsh@0.2.0-rc.2` + `@kunolu/dsh-sbtd@next`），不要使用 `@latest` 或 GitHub 路径：

```bash
npx @deepseek-ai/dsh@0.2.0-rc.2 plugin --profile web add @kunolu/dsh-sbtd@next
npx @deepseek-ai/dsh@0.2.0-rc.2 --profile web --dump-config
```

dump-config 应含 id: sbtd。

可选全局安装（适用于当前 `@next` 指向 `0.2.0-rc.3` 的阶段）：

```bash
npm i -g @deepseek-ai/dsh@0.2.0-rc.2
dsh plugin --profile web add @kunolu/dsh-sbtd@next
dsh --profile web --dump-config
dsh web --no-open
```

待 `0.2.0-rc.4` 发布并切换 `@next` dist-tag 后，可搭配 `@deepseek-ai/dsh@0.3.0-rc.1`（要求 Node `^24.22.3 || >=26.13.1`）安装 `@kunolu/dsh-sbtd@next`：

```bash
npx @deepseek-ai/dsh@0.3.0-rc.1 plugin --profile web add @kunolu/dsh-sbtd@next
npx @deepseek-ai/dsh@0.3.0-rc.1 --profile web --dump-config
```

可选说明：[docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md](docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md).


## 路线图

本仓库只交付 **两个宿主插件**：`omp-sbtd` 与 `dsh-sbtd`。

- **omp-sbtd** `0.2.0-rc.4` 为未发布的仓库候选（[PRD](docs/prd/omp-sbtd-0.2.0-rc.4.md)）：Canonical vendor/lock 全量升至 **640-skills v2.2.0**（`170dc77a44b4064defbe1d220d65bec926960d26`，`stableSet` `2026-11-11.1`，退役临时 `r1-manuals` 局部樱桃摘取机制），运行时/规则/命令面彻底清除遗留 Trellis/GitNexus/Graft，`/sbtd doctor` 新增只读 `languageTooling` 摘要，宿主范围升级至 `@oh-my-pi/pi-coding-agent` `>=19.1.0 <20`（开发宿主钉 `19.1.0`）。前序未发布候选 `0.2.0-rc.3` 已通过 [PR132](https://github.com/KunoLu/sbtd-plugins/pull/132) 合入（`1f188641c594bb51e701c51b6d2692be65218214`，`1f18864`）。历史 rc.2 发布见 [`omp-sbtd-v0.2.0-rc.2`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.2)。本地 build/pack/smoke 不替代不可变 main 所产同一完整 artifact digest 的受信 `omp-section4-publish-gate` 证据；发布仍须单独授权，兼容性认证与发布解耦。
- **dsh-sbtd** `0.2.0-rc.4` 为未发布的仓库候选（[PRD](docs/prd/dsh-sbtd-0.2.0-rc.4.md)）：手册对齐 **640-skills v2.2.0**（`170dc77a44b4064defbe1d220d65bec926960d26`），彻底退役 Graft 后端并改为源码 / LSP / contract 结构证据，`sbtd_lessons` 演进为 `structural-mismatch`（保留历史 `graft-mismatch` 只读兼容），宿主范围扩展至 `>=0.2.0-rc.2 <0.4.0-0`（开发宿主钉 `@deepseek-ai/dsh@0.3.0-rc.1`）。最近已发布版本见 [`dsh-sbtd-v0.2.0-rc.3`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.3)（GitHub prerelease 2026-11-18 20:41:17 +08:00；npm 2026-11-18 20:28:55 +08:00；2026-11-26 查询 `next` 与 `latest` 均指向 `0.2.0-rc.3`）。更早历史 `0.2.0-rc.2` 发布见 [`dsh-sbtd-v0.2.0-rc.2`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.2)。Shell plugin scheme **2a**、**T0–T5** 及已完成的 [0.2.0-rc.1/rc.2 任务表 0–G 行](docs/prd/dsh-sbtd-0.2.0-rc.1.md#3-任务表) 保留为历史；前代技术设计见 [`v1.2`](docs/prd/dsh-sbtd-technical-design-and-task-breakdown.v1.2.md)。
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
