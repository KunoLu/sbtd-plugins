<p align="center">
  <a href="./README.md">EN</a>
  ·
  <a href="./README.zh.md">中文</a>
  <br />
  发布时快照（tag <code>dsh-sbtd-v0.2.0-rc.4</code>，保留了当时准备态说明）：
  <a href="https://github.com/KunoLu/sbtd-plugins/blob/dsh-sbtd-v0.2.0-rc.4/packages/dsh-sbtd/README.md">EN</a>
  ·
  <a href="https://github.com/KunoLu/sbtd-plugins/blob/dsh-sbtd-v0.2.0-rc.4/packages/dsh-sbtd/README.zh.md">中文</a>
</p>

# @kunolu/dsh-sbtd

DSH 宿主上的 SBTD workflow 适配器，提供短中文 sbtd section、hooks、九个模型工具、只读 manuals，以及人类命令 `/sbtd`。

## 发布状态

| 插件版本 | 发布状态 |
| --- | --- |
| `0.2.0-rc.4` | 已于 2026-12-15 发布 |
| `0.2.0-rc.3` | 已于 2026-11-18 发布（历史） |
| `0.2.0-rc.2` | 已于 2026-10-23 发布（历史） |

顶部直接语言切换链接指向当前修正版 `./README.md` 与 `./README.zh.md`；另附的发布时快照链接指向已发布的 annotated tag `dsh-sbtd-v0.2.0-rc.4`（`194132b5 -> be099ddb`，来自 [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) 合入 `main` 的精确提交 `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`，保留了当时准备态说明）及其 GitHub prerelease [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4)。

## 环境要求

- 支持宿主范围：`peerDependencies["@deepseek-ai/dsh"]` 与 `engines.dsh` 均声明 `>=0.2.0-rc.2 <0.4.0-0`（兼容下限 `@deepseek-ai/dsh@0.2.0-rc.2`，开发宿主钉 `@deepseek-ai/dsh@0.3.0-rc.1`；REQUIRED 宿主兼容矩阵覆盖 `0.2.0-rc.2`、`0.2.1-rc.2` 与 `0.3.0-rc.1`）。
- 不需要 Graft 后端或 MCP 图启动器：`0.2.0-rc.4` 已按 `640-skills v2.2.0` 退役 Graft 集成。结构证据优先基于实际源码、LSP 与 contract，按需使用本机已装的 `ast-grep` 或 `rg`。

搭配 `@deepseek-ai/dsh@0.2.1-rc.2` 或 `@deepseek-ai/dsh@0.3.0-rc.1` 时，npm 默认 peer 解析不包含跨 patch/minor 预发布版本，可能报 `ERESOLVE`。推荐 pnpm 或 dsh 插件管理器；详见 [CHANGELOG.zh.md 的部署边界](CHANGELOG.zh.md#部署边界)。

## 安装

从 dist-tag `next` 安装。

当前发布版本：`0.2.0-rc.4` 已于 2026-12-15 发布到 npm（`dist.shasum`：`54126b63c79f2c7d31aae78d81e25fa5125e86b2`；dist-tag `next` 与 `latest` 均指向 `0.2.0-rc.4`），并发布 GitHub prerelease [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4)（`194132b5 -> be099ddb`，经 [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) 合入 `main` `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`）。云端 CI：[`dsh-host-compat`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464982214) 通过（`main@be099ddb` `workflow_dispatch`），[`dsh-manuals-pin`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682067) 通过（PR #135 `pull_request`，head `33101f05`，与 `be099ddb` 树一致）。
历史发布版本：
- `0.2.0-rc.3` 已于 2026-11-18 20:28:55 +08:00 发布到 npm；GitHub prerelease [`dsh-sbtd-v0.2.0-rc.3`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.3) 发布于 2026-11-18 20:41:17 +08:00。
- `0.2.0-rc.2` 已于 2026-10-23 17:08:50 +08:00 发布到 npm；GitHub prerelease [`dsh-sbtd-v0.2.0-rc.2`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.2) 发布于 2026-10-23 17:55:13 +08:00。

使用 `@next`，不要使用裸包名、`@latest` 或 GitHub 路径：

```bash
dsh plugin --profile web add @kunolu/dsh-sbtd@next
```

加载时 `apply()` 注册短中文 sbtd section（name `sbtd`，order 50）、hooks、下述全部九个工具与 `/sbtd`。注册不写用户文件或 `AGENTS.md`。插件不修改 `640-skills` 源仓、不执行 `trellis init`、不静默安装 app/JDK/Maestro，也不自动修改宿主上既有的 Graft 配置。

## 内嵌工作流

`apply()` 注册 `sbtd_plan`、`sbtd_review`、`sbtd_clarify`、`sbtd_spec`、`sbtd_tickets`、`sbtd_validate`、`sbtd_bdd`、`sbtd_e2e` 与 `sbtd_lessons`。

无 plan 时，生产代码 write/edit 会 ask 先调用 `sbtd_plan`；README 编辑放行。`strict` 下，适用的 required book gate 须经 `sbtd_review` 到通过态。`default`/`lite` 下，其他未通过的 book gate 只注入 notice、不拦截；完整 docs-grill 后的 DDD 在所有 workflow mode 下仍强制。缺少 workflow mode 时按 `default`，不会隐式要求 strict book 门禁。

模式解析顺序为工具参数／宿主注入 → active-task 指向的 `task.md`（只读）→ `default`。任务数据缺失、损坏或分支不匹配时降级并说明原因。`sbtd_plan`、`sbtd_review` 与 `sbtd_validate` 返回 `workflowMode`、`workflowModeSource`；`/sbtd` 与 hook notices 也显示模式及来源。

### /sbtd

人类命令（`ctx.commands`，非模型工具）：

- `/sbtd` — 只读：当前 Book Gate Plan 或 `no-plan`、workflow mode/来源与 maestro missing 摘要；不安装。
- `/sbtd plan` — 查看会话 plan；无 plan 时明确说明；不创建 plan。
- `/sbtd maestro` — 复用 T12 `preflight()`；安装指引要求先征得同意，不静默安装。

### sbtd_clarify

首次调用必须传 `mode`：`docs`（grill-with-docs）或 `generic`（grill-me）；之后省略则继承。换 mode 会抛错，直到 `reset: true`（Interview Reset）。compaction 快照还原保留 mode 与 `clarifyStatus`，不是 Reset。

每轮只问一个 `question`。`clarifyStatus=complete` 仅当 `frontier_empty` 且 `user_confirmed` 同时为真；只读 manuals 不是 Complete。Partial 可以没有 plan；Complete 必须先 `sbtd_plan`。docs Complete 加入 haystack 事实 `完整执行 grill-with-docs`，把 `ddd` 升为 required，并使用共享 `sbtd_review kind=ddd` 路径。generic Complete 不自动要求 DDD。Complete 且 required DDD 未 `confirmed` 时一次性返回 blocked，不再建议 PRD/实现；继续调用 clarify 不是恢复路径。

### sbtd_review

`kind` 仅接受五枚举：`legacy`、`refactor`、`ddd`、`ddia`、`release`。禁止别名与 skill-id。

| kind | status 枚举 | 3.4 通过态 |
|---|---|---|
| `legacy` | `characterized` `needs-safety-net` `seam-required` `blocked` | `characterized` → `passed` |
| `refactor` | `proceed` `refactor-first` `blocked` | `proceed` → `passed` |
| `ddd` | `confirmed` `needs-clarification` `blocked` | `confirmed` → `passed` |
| `ddia` | `confirmed` `needs-design-change` `blocked` | `confirmed` → `passed` |
| `release` | `ready` `needs-mitigation` `blocked` | `ready` → `passed` |

3.4 映射：`needs-*`、`seam-required` 与 `refactor-first` 保持 `running`；`blocked` → `blocked`。映射不改 `requirement`。

示例：

```js
await sbtd_review({
  kind: "legacy",
  status: "characterized",
  conclusions: "Safety net in t5-review.test.mjs",
});
```

### 其他工具

- `sbtd_plan` 建立会话 Book Gate Plan。`sbtd_spec` 与 `sbtd_tickets` 只返回草稿，不写任务文件。任务记录的所有权仍属于 sbtd-task 的 TaskStore。
- `sbtd_validate` 运行项目测试并按 `v2.2.0` 输出 `structuralEvidence` 核查指引（优先实际源码、LSP 与 contract，按需使用已装 `ast-grep` / `rg`；空结果或 exit 0 不证明无影响）。已移除退役的 Graft 后端及 `graft` / `graftEvidence` 字段。
- `sbtd_bdd` 支持 feature 发现与生成；`sbtd_e2e` 在本地前置条件与宿主提供的信任边界内支持 Web/Mobile 测试生成和执行。这些工具可写选定的 feature/test/report 文件，不静默安装缺失依赖。
- `sbtd_lessons` 匹配、读取与记录 lessons。写入事件五枚举为 `bug-fix`、`rollback`、`tool-misjudge`、`validation-fail`、`structural-mismatch`（已退役的 `graft-mismatch` 写入将被拒绝，历史记录在 match/read 下保持只读兼容）。身份来自 `.sbtd/developer`，不猜名字。写入使用 v2 分层库 `docs/lessons/{index,topics,archive}` 或已有 `docs/spec/lessons.md` 短入口，不新建短入口。旧 flat `docs/lessons.md` 与 `.trellis/lessons` 仍可读，但 record 要求迁移，不自动转换。

### 手册

`manuals/` 是从 `KunoLu/640-skills` **v2.2.0**（sourceRevision `170dc77a44b4064defbe1d220d65bec926960d26`）只读同步的 skill 正文。本版本保留十二项白名单与十九个文件；相对 `v2.1.0`，正文变更位于 `book-ddd-distilled-modeling/SKILL.md`、`sbtd-task/SKILL.md`、`sbtd-task/references/methods.md` 与 `sbtd-task/references/tooling.md`。每个 skill 只拷贝 `SKILL.md` 与该 skill 自己的 `references/`。不要手改 manuals 正文。

将来另行获准更新手册时，可提供 HEAD 等于 pin 的 SOURCE 目录，或省略参数让脚本 clone 到该 pin：

```bash
packages/dsh-sbtd/scripts/sync-manuals.sh /path/to/640-skills
```

`manuals/MANIFEST.json` 每条记录含 `sourcePath`（640-skills 仓相对源路径）、`sha256` 与 `sourceRevision`。源缺失、SHA 不匹配、拷贝失败或 checksum 失败时退出非 0。

## 平台支持

本包未声明 `os` 或 `cpu` 限制。运行支持取决于 DSH 宿主及其 Node.js 环境，不代表平台认证。manuals 同步脚本要求 Bash。Mobile 执行还要求 `/sbtd maestro` 检查的本地 JDK/Maestro/device/app 前置条件。

## 发布 RC 版本

`@kunolu/dsh-sbtd@0.2.0-rc.4` 已于 2026-12-15 发布：annotated tag [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4)（`194132b5 -> be099ddb`，来自 [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) squash-merge 到 `main` 的 `be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`），GitHub prerelease 已发布，npm 已发布且 dist-tag `next = 0.2.0-rc.4`、`latest = 0.2.0-rc.4`（`dist.shasum`：`54126b63c79f2c7d31aae78d81e25fa5125e86b2`），云端 CI 全部通过（[`dsh-host-compat`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464982214)，`main@be099ddb` `workflow_dispatch`；[`dsh-manuals-pin`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682067)，PR #135 `pull_request`，head `33101f05`，与 `be099ddb` 树一致）。顶部直接语言切换指向当前修正版 `./README.md` 与 `./README.zh.md`，另附的发布时快照链接仍绑定 `dsh-sbtd-v0.2.0-rc.4` tag。后续 RC 在另行获准合入与发布前，负责人仍须核对最终提交、tag 绑定链接及双语发布说明。

任何另行获准的发布之前，都要运行包测试、lint、typecheck、`npm pack --dry-run` 与真实 tarball 校验。同一 tarball 必须分别通过三个 REQUIRED 宿主（`0.2.0-rc.2`、`0.2.1-rc.2`、`0.3.0-rc.1`）；advisory 顶层 success 不能掩盖失败的 cell。共享 smoke 在需要时自动挂载宿主提供的 native registry（`0.3.x` 的 `dsh-tool-registry-native`）或 native executor（`0.2.2+` 的 `dsh-tool-executor-native`）。任何后续 tag、GitHub release、npm publish 或 `next`/`latest` 变更须各自另行授权。双语说明见 [CHANGELOG.md](CHANGELOG.md) 与 [CHANGELOG.zh.md](CHANGELOG.zh.md)。

历史发布记录：
- `0.2.0-rc.3`：annotated tag `dsh-sbtd-v0.2.0-rc.3`，GitHub prerelease 发布时间 2026-11-18 20:41:17 +08:00，npm 发布时间 2026-11-18 20:28:55 +08:00；2026-11-26 查询 `next` 与 `latest` 均指向 `0.2.0-rc.3`。
- `0.2.0-rc.2`（2026-10-23；查询时间 22:10 +08:00）：annotated tag `dsh-sbtd-v0.2.0-rc.2`（对象 `43798d6518d6c7fd2a8bfdbe8b7e1a3839ae983e`，目标提交 `548a0bf125e3b3fe1407de11094409e55c2e779e`）创建于 2026-10-23 17:55:10 +08:00；GitHub prerelease 发布于同日 17:55:13 +08:00；npm 发布时间 2026-10-23 17:08:50.745 +08:00。

## 支持

可复现问题提交至 <https://github.com/KunoLu/sbtd-plugins/issues>。请附插件/宿主版本、workflow mode 与脱敏复现步骤，不要包含凭据或私密会话内容。

## 数据处理与遥测

插件没有遥测客户端。会话 plan、gate、clarification 与 Maestro 状态保存在进程内 map，提供显式 serialize/restore 支持。注册本身不写用户文件；后续 BDD/E2E/lessons 操作可以写上述项目产物。插件只读任务文件。

可选的宿主 MCP 工具以及调用的项目测试、Playwright 或 Maestro 可能按各自配置访问外部系统。插件没有遥测不等于这些工具或 DSH 宿主保证无网络访问。

## 卸载与回滚

1. 通过安装时使用的 DSH profile/plugin 配置移除或禁用插件的 `sbtd` 条目，然后重启宿主。
2. 重启清除插件进程内状态；宿主管理的快照另行处理。保留已生成的 features、tests、reports 与 lessons，除非明确选择删除——卸载插件不会删除这些内容。
3. 回滚时通过 DSH 插件管理器恢复前一插件版本，并使用兼容宿主。注意 `0.2.0-rc.4` 退役了 Graft 后端（`sbtd_validate` 字段与 `graft-mismatch` 写入枚举）；升级或回滚均不会触碰宿主既有 Graft 配置，历史 `graft-mismatch` lessons 仍可读。

## 许可证

Apache-2.0。见 [LICENSE](./LICENSE)。
