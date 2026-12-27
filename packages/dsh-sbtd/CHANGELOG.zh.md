# 更新日志

`@kunolu/dsh-sbtd` 的所有重要变更记录于此。格式遵循
[Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，最新在前。
英文对照：[CHANGELOG.md](CHANGELOG.md)。

## [0.2.0-rc.5] - 2026-12-15

### Changed（变更）

- 内嵌手册对齐 `640-skills v2.3.0`
  （`29c001ada4f97d0bdc90dbbc6824543b325efd49`）：12 个技能的白名单不变，
  更新 10 份文件，其余 9 份字节不变。
- 开发宿主升至 `@deepseek-ai/dsh@0.3.0-rc.2`，并纳入 REQUIRED 兼容矩阵；
  保留既有矩阵行，两处宿主范围声明仍为 `>=0.2.0-rc.2 <0.4.0-0`。

### 安装提示

- npm 默认 peer 解析可能对跨 patch 或 minor 的预发布宿主报 `ERESOLVE`，
  例如 `@deepseek-ai/dsh@0.2.1-rc.2` 和 `@deepseek-ai/dsh@0.3.0-rc.2`。
  遇到该错误时，请使用 DSH 插件管理器或 pnpm。

### 发布核验

- 变更经 [PR #137](https://github.com/KunoLu/sbtd-plugins/pull/137) 合入（`ffda1df`）。
  PR 的[手册锁定 CI](https://github.com/KunoLu/sbtd-plugins/actions/runs/49578444706)已通过，
  不等同于发布宿主兼容门禁。
- 已于 `2026-12-15T23:37:14.832Z` [发布到 npm](https://www.npmjs.com/package/@kunolu/dsh-sbtd/v/0.2.0-rc.5)；
  2026-12-16 核查时，`next` 和 `latest` 均指向该 RC。Registry tarball 的
  `shasum` 为 `8798b41e849899adac54596c7665482cd1660dc1`，
  SHA-256 为 `50611dbff9fcba5881f730904e79036cba97e0e4480603b25bc369e4e1cf4caa`。
- [GitHub Pre-release 标签 `dsh-sbtd-v0.2.0-rc.5`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.5)
  指向 `dee1b94098a5dae313c921561247954738d7f71a`（PR #139）。
  在该 SHA 的 `main` 上派发的[发布宿主兼容门禁，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/49674691543/attempts/1)
  所有 REQUIRED 条目均通过。门禁产物的 SHA-256 不同
  （`35decc6c11788baaea75984beb6f02748329644728a8b6eba8793b24f8d27231`），
  因此不能把矩阵结果当作对 npm tarball 原始字节的验证。

### 发布后宿主兼容验证

- 2026-12-21，[PR #145](https://github.com/KunoLu/sbtd-plugins/pull/145)
  压缩合入 `main`（`7e8cb71bfa1c72ee3dbf163ff6853901c39991f0`）。
  该 PR 将 `@deepseek-ai/dsh@0.3.0-rc.4`（`node: "^24.22.3"`）纳入
  `.github/workflows/dsh-host-compat.yml` 的 REQUIRED `pin-smoke` 矩阵，并同步更新
  `packages/dsh-sbtd/README.md`、`packages/dsh-sbtd/README.zh.md` 与
  `docs/spec/dsh-sbtd/frontend/index.md`。`devDependencies["@deepseek-ai/dsh"]`
  仍钉在 `0.3.0-rc.2`；宿主范围仍为 `>=0.2.0-rc.2 <0.4.0-0`。
- 云端 [`dsh-host-compat` run `50769995836`，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/50769995836/attempts/1)
  在 `main` 的 `93dbdfca5c16fe9754d6c88e22895696e6bb6041` 上手动派发，
  参数为 `candidateDshVersions=0.3.0-rc.4`。7/7 个作业全部通过。
  `Advisory dsh 0.3.0-rc.4 × packed dsh-sbtd`（[job `156670440790`](https://github.com/KunoLu/sbtd-plugins/actions/runs/50769995836/job/156670440790)）
  在 Node `v24.24.0` 上实装打包产物并通过注册烟测，零 peer 依赖告警
  （`register smoke ok 0.3.0-rc.4 0.2.0-rc.5`）。
- 2026-12-27，[PR #148](https://github.com/KunoLu/sbtd-plugins/pull/148)
  压缩合入 `main`（`48e5fbe8d000573feb57cf36b1b66017f4dc6054`）。
  该 PR 将 `@deepseek-ai/dsh@0.3.0-rc.5`（`node: "^24.22.3"`）纳入
  `.github/workflows/dsh-host-compat.yml` 的 REQUIRED `pin-smoke` 矩阵（共 6 个 REQUIRED 行），并同步更新
  `packages/dsh-sbtd/README.md`、`packages/dsh-sbtd/README.zh.md` 与
  `docs/spec/dsh-sbtd/frontend/index.md`。`devDependencies["@deepseek-ai/dsh"]`
  仍钉在 `0.3.0-rc.2`；宿主范围仍为 `>=0.2.0-rc.2 <0.4.0-0`（不含 `0.4.0-rc.1`）。
- 云端 [`dsh-host-compat` run `52064622336`，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/52064622336/attempts/1)
  在 `main` 的 `e34fff4131020b050740ca222160289328ce2681` 上手动派发，
  参数为 `candidateDshVersions=0.3.0-rc.5`。8/8 个作业全部通过。
  `Advisory dsh 0.3.0-rc.5 × packed dsh-sbtd`（[job `160985474475`](https://github.com/KunoLu/sbtd-plugins/actions/runs/52064622336/job/160985474475)）
  在 Node `v24.24.0` 上实装打包产物并通过注册烟测，零 peer 依赖告警
  （`register smoke ok 0.3.0-rc.5 0.2.0-rc.5`）。
- 未重发 npm，也未移动 dist-tag。此仓库记录不属于此前已发布的 `0.2.0-rc.5`
  npm tarball。该云端矩阵不证明已发布 tarball 逐字节通过该矩阵，也不认证交互式
  `dsh web` GUI 审批行为或整个 peer 范围。

## [0.2.0-rc.4] - 2026-12-15

### Changed（变更）

- **手册全量对齐 `640-skills v2.2.0`**（`170dc77a44b4064defbe1d220d65bec926960d26`）。
  十二技能白名单与十九文件保持不变；正文更新覆盖 `book-ddd-distilled-modeling/SKILL.md`
  （术语表默认 `GLOSSARY.md`，历史 `CONTEXT.md` 保持只读且不自动迁移）、
  `sbtd-task/SKILL.md`、`sbtd-task/references/methods.md` 与
  `sbtd-task/references/tooling.md`（以源码 / LSP / contract 及可选 `ast-grep` / `rg`
  替代 Graft）。
- **`sbtd_validate` 结构证据契约（Breaking）：** 以 `structuralEvidence`
  （`status: "manual-check" | "skipped"`、`preferred: ["source", "LSP", "contract"]`、
  `optionalTools: ["ast-grep", "rg"]`、`summary` 及可选 `reason`）替换已退役的
  `graft` 与 `graftEvidence` 返回字段。空结果或退出码 0 绝不证明无影响。项目测试发现、
  超时与 `AbortSignal` 取消语义保持不变。
- **`sbtd_lessons` 事件演进（写入侧 Breaking）：** 写入事件枚举中的 `"graft-mismatch"`
  演进为 `"structural-mismatch"`。`record` 传入 `"graft-mismatch"` 将被拒绝且不写文件；
  `match` / `read` 保持对历史 `"graft-mismatch"` 记录的只读兼容（按 `"graft-mismatch"`
  或 `"structural-mismatch"` 查询均可命中）。
- **支持 `@deepseek-ai/dsh@0.3.0-rc.1`：** 将 `peerDependencies["@deepseek-ai/dsh"]`
  与 `engines.dsh` 统一扩展至 `>=0.2.0-rc.2 <0.4.0-0`，`devDependencies["@deepseek-ai/dsh"]`
  升至 `0.3.0-rc.1`；在 `dsh-host-compat.yml` 的 REQUIRED 矩阵中纳入 `0.3.0-rc.1`
  （与 `0.2.0-rc.2`、`0.2.1-rc.2` 并列），共享宿主烟测与 `fu4-host-schema.test.mjs`
  在 `0.3.x` 宿主通过 `ctx.tools.setRoot` 挂载 `@deepseek-ai/dsh-tool-registry-native`
  并保持对 `0.2.x` 的兼容。
- **Section 文案更新：** 更新 `src/section.ts`，移除 Graft 说明，改为提示源码 / LSP / contract
  结构证据与可选 `ast-grep` / `rg`。

### Removed（移除）

- **Breaking — 彻底退役 Graft 后端：** 删除 `src/backends/graft.ts`、
  `test/t9-graft.test.mjs` 及 `sbtd_validate` 的 Graft MCP 桥接（`createToolsMcpBridge`、
  `bindBridgeOuter`、`bindBridgeSignal` 与 `ToolsHost` 上仅服务于 Graft 的 `schemas` / `execute`）。

### 部署边界

- **Graft 退役边界（遵循 `640-skills v2.2.0`）：** 升级 `@kunolu/dsh-sbtd` 至 `0.2.0-rc.4`
  **不会**自动卸载、断开或修改宿主上既有的 Graft CLI、MCP server 注册或 hook 配置，
  也不会自动迁移或覆写项目既有的 `docs/CONTEXT.md`。
- **npm 跨预发布 peer 解析：** 搭配 `@deepseek-ai/dsh@0.2.1-rc.2` 或 `@deepseek-ai/dsh@0.3.0-rc.1`
  使用 `npm install` 可能报 `ERESOLVE`（npm 默认 peer 解析不包含跨 patch/minor 预发布版本），
  推荐优先使用 pnpm 或 `dsh` 插件管理器路径安装。

### 发布

- 2026-12-15 正式发布，源自 [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135)
  squash-merge 至 `main`（`be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`），上游基线
  `KunoLu/640-skills` `v2.2.0`（`170dc77a44b4064defbe1d220d65bec926960d26`）。
- Annotated tag 与 GitHub prerelease：
  [`dsh-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v0.2.0-rc.4)
  （`194132b5 -> be099ddb`）。
- npm：`@kunolu/dsh-sbtd@0.2.0-rc.4` 已发布（`dist.shasum`：
  `54126b63c79f2c7d31aae78d81e25fa5125e86b2`；dist-tag `next = 0.2.0-rc.4`、
  `latest = 0.2.0-rc.4`）。
- 云端 CI：
  [`dsh-host-compat`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464982214)
  通过（`main@be099ddb` `workflow_dispatch`）；
  [`dsh-manuals-pin`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682067)
  通过（PR #135 `pull_request`，head `33101f05`，与 `be099ddb` 树一致）。

## [0.2.0-rc.3] - 2026-11-18

### Changed（变更）

- 纳入 [PR127](https://github.com/KunoLu/sbtd-plugins/pull/127)：手册固定为
  `640-skills v2.1.0` / `3c835303c23d59d3157ca84121a92f1bd87d4997`。
  十二技能白名单与十九文件保持；正文变化仅在 `sbtd-task`、`domain-modeling`、
  `grilling`、`to-tickets`。
- 保留共享宿主 smoke 在需要时初始化宿主已有 native executor 的修复。
  原断言与两个 REQUIRED 宿主（`0.2.0-rc.2`、`0.2.1-rc.2`）保持，
  candidate `0.2.2-rc.3` 必须自身通过。
- 对齐包身份、英中文文档与当前版本发布状态校验。允许准确的准备态，
  拒绝当前版本误称已发布，同时保留 rc.2 的历史发布事实。
- 现有源码仅纳入单独提交的格式与安全命名导入/导出排序修正。
  PR2 不改变运行时逻辑、宿主范围、开发 pin、依赖、锁文件或手册 pin。

### 发布

- Annotated tag `dsh-sbtd-v0.2.0-rc.3`；GitHub prerelease 发布时间 2026-11-18 20:41:17 +08:00；npm 发布时间 2026-11-18 20:28:55 +08:00；2026-11-26 查询 dist-tag `next` 与 `latest` 均指向 `0.2.0-rc.3`。

## [0.2.0-rc.2] - 2026-10-23

### Changed（变更）

- 仅文档 RC：英文默认 `README.md` 与中文镜像 `README.zh.md`，
  顶部语言切换链接钉到 release tag。
- 无运行时或契约变化。宿主范围保持 `>=0.2.0-rc.2 <0.3.0-0`；
  开发宿主仍钉为 `@deepseek-ai/dsh@0.2.0-rc.2`。

### 发布

- Annotated tag `dsh-sbtd-v0.2.0-rc.2`；GitHub prerelease 发布时间 2026-10-23 17:55:13 +08:00；npm 发布时间 2026-10-23 17:08:50 +08:00；dist-tag `next` 与 `latest` 均指向 `0.2.0-rc.2`。

## [0.2.0-rc.1] - 2026-10-19

### Added（新增）

- **Graft 分析后端**（`sbtd_validate` 的 pre/post 相位）。只读查询走已接
  线的 managed launcher（默认 server 名 `sbtd-graft`），按
  `mcp__<server>__graft_*` 工具前缀探测；后端调用
  `graft_check_freshness`，并在 freshness 通过后调用
  `graft_find_code`。插件自身不 spawn、不
  init、不写 Graft 配置。所有不可用路径都返回 `status: "skipped"` 并带六
 个 reason 之一——`launcher-missing`、`version-unsupported`、
  `call-failed`、`guard-failed`、`graph-missing`、`graph-stale`——且不
 阻断插件加载。`strict` 模式下 Graft skipped 记为
  `graftEvidence: "未证明"`，绝不记为 passed。空图结果不算无影响的证明。
- **sbtd-task 只读层与 workflow_mode 分层解析。** 模式解析顺序：工具参数
  ／宿主注入的 `workflow_mode` → active-task 指针指向的 task.md 里的
  `workflow_mode`（只读）→ `default`。`sbtd_plan`、`sbtd_review`、
  `sbtd_validate` 现在返回 `workflowMode` 与 `workflowModeSource`；
  `/sbtd` status 显示两者；hooks notice 文案带模式与来源层。指针缺失、
  task.md 缺失或损坏、branch 不一致时按 `default` 处理并写明原因（branch
  不一致额外提示任务属于其他分支）——不抛错、不拒载。
- **lessons v2。** 身份文件为 `.sbtd/developer`（`name=<name>`，
  `^[a-z0-9]+$`，永不猜测；linked worktree 只读探测主 checkout；symlink
  身份来源拒绝）。record 落点解析链：已有 `docs/lessons/index.md`
  layered 库 → 已有 `docs/spec/lessons.md` 短入口 → flat
  `docs/lessons.md` 返回迁移 skip（match/read 仍可读）→ 都没有时新建
  `docs/lessons/` layered 库。旧 `.trellis` lessons 树只读，只凭
  `.trellis/lessons/index.md` 存在即识别。lesson 事件类型
  `gitnexus-mismatch` 改名为 `graft-mismatch`。
- **V4 宿主适配。** pre-step notice 以 V4 source kind `'dsh-sbtd'` 发出，
  读取侧仍识别兼容旧 kind `'plugin:dsh-sbtd'`；`runPreStep` 保留
  `startsRequestSeries`，宿主 request-series 语义在决策往返后不丢。
- **sbtd-task 手册**，同步自 `640-skills` `v2.0.2`
  （`1d82494d74f6df9bca7dccef2da409f87091883e`）：`SKILL.md` 加整个
  `references/` 树，含 `task-data.schema.json`。
- **两行 REQUIRED 宿主兼容 CI。** `dsh-host-compat.yml` 的 unit-pack 门
  现在对 `@deepseek-ai/dsh` `0.2.0-rc.2` 与 `0.2.1-rc.2` 两行跑钉版
  register smoke（两行均 REQUIRED，`workflow_dispatch`，红即停）。

### Changed（变更）

- **宿主范围。** `peerDependencies["@deepseek-ai/dsh"]` 与 `engines.dsh`
  写同一范围 `>=0.2.0-rc.2 <0.3.0-0`；devDependency 仍精确钉
  `0.2.0-rc.2`。dsh 0.2.0-rc.2 只检查 `peerDependencies`；0.2.1-rc.2 起
  由 `engines.dsh` 决定、peers 被忽略——两个字段因此必须一致。
- **`sbtd_validate` 契约字段改名：** 分析结果字段 `gitnexus` 改为
  `graft`（`AnalysisResult` 形状不变：`ok | skipped | advisory` +
  `summary` + 可选 `reason`）。不留双字段；消费方请迁到 `graft`。
- **按模式分级的强制。** `strict` 下：无计划的生产 edit 仍 ask，required
  book gate 未过仍 deny。`default`／`lite` 下：无计划 edit 仍 ask，但
  required book gate 未过降级为 inject notice、不拦截。sbtd section 文案
  改为中性静态文案，同时描述两种行为，不再是无条件强制语气。
- **规划类工具只回草稿。** `sbtd_spec`、`sbtd_tickets` 与 task-artifact
  不再写 `.trellis/**`、`.sbtd/**`、`ai/tasks/**` 或任何任务文件——只返
  回草稿。任务记录的唯一 writer 仍是 sbtd-task 的 TaskStore。
- **手册供应链。** `sync-manuals.sh` 钉到 `640-skills` `v2.0.2`
  （`1d82494d`）；MANIFEST 现在对每个同步文件记录逐文件 sha256，字节比
  对测试覆盖非 Markdown 的 `task-data.schema.json`。五本 `book-*` 手册刷
  新到同一钉。

### Removed（移除）

- **Trellis 后端**与 **GitNexus 后端**，含 `trellis-workflow` 手册。插件
  不再写 `.trellis/**` 产物；旧 `.trellis` lessons 树仍可读（见上文
  lessons v2）。

### 部署边界

- 用 `npm install` 安装本插件并搭配 `@deepseek-ai/dsh@0.2.1-rc.2` 可能
  报 `ERESOLVE`：npm 默认 peer 解析不带 `includePrerelease`，跨 patch 级
  预发布（`0.2.0-rc.2` 对 `0.2.1-rc.2`）不满足 peer 范围。pnpm 宿主兼容
  的 `0.2.0-rc.2` 与 `0.2.1-rc.2` 两行 REQUIRED 均通过。
- **支持范围保持 `>=0.2.0-rc.2 <0.3.0-0`，不退回。** 推荐经 pnpm 或 dsh
  插件管理器路径安装；使用 `@deepseek-ai/dsh@0.2.1-rc.2` 的 npm 用户可能
  需要依赖 override（如 `package.json` 的 `overrides`）才能解析 peer。

## [0.1.0-rc.3] - 2026-09-19

### Changed（变更）

- 将手册同步至 `640-skills` `v1.0.15`
  （`bc8eec1549928fb0966254751b96b611b6334183`）。
- Lesson 写入从 `.trellis/.developer` 或主 worktree 解析作者 split name，
  仅在该作者的 marker 内追加，并使用 `LESSON-YYYYMMDD-<name>-<slug>` ID。

### Fixed（修复）

- Lesson 查找精确匹配 heading，不再误匹配更长 ID 的前缀；topic fallback
  使用外层作者 marker。清洗伪造的 lesson marker，防止内容逃逸作者块。

## [0.1.0-rc.2] - 2026-09-13

### Added（新增）

- 新增 `sbtd_clarify`、`sbtd_spec`、`sbtd_tickets`、`sbtd_validate`、
  `sbtd_bdd`、`sbtd_e2e`、`sbtd_lessons`，以及面向人的 `/sbtd` 命令。
- 新增 Trellis 文件系统原语、可选 GitNexus 分析及 Maestro preflight 支持。

### Fixed（修复）

- 当 legacy/refactor gate 要求安全 seam 或先重构时，允许 remediation
  写入；强制先完成 legacy review 再进行 refactor review。
- 跨 replan 保留 gate facts，并绑定 matching set。
- clarify/spec/tickets 结果省略值为 null 的 `output.schema`，以兼容宿主。

## [0.1.0-rc.1] - 2026-09-04

### Added（新增）

- 首次通过 npm 发布，面向 `@deepseek-ai/dsh@0.1.1-rc.2`，包含中文
  `sbtd` section、会话状态及 handoff 恢复。
- 提供 `sbtd_plan`、`sbtd_review`，以及执行 Book Gate Plan 门禁的
  `tools/pre-execute` 和 `agent/pre-step` hooks。
- 从 `640-skills` `v1.0.13`
  （`f8aa0d7225a26c5e00b81d2f1b05121108e63630`）同步只读手册。
