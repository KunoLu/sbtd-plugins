# 更新日志

`@kunolu/omp-sbtd` 所有重要变更的完整中文对照，最新在前。
完整英文镜像：[CHANGELOG.md](CHANGELOG.md)。

## [0.2.0-rc.5] - 2026-12-15

### Changed（变更）

- 内嵌 Kit 与 Agent Plugin 对齐 `640-skills v2.3.0`
  （`29c001ada4f97d0bdc90dbbc6824543b325efd49`，稳定集 `2026-12-11.1`）。
  同步刷新分发清单、SBOM 和许可声明。
- `ui` 能力要求 `impeccable` 与 `shadcn` 同时存在，不再分发退役的
  `ui-ux-pro-max` 等上游技能。
- Onboard 将 `home` 作为手动技能交付（方案 1A）。通过原生 `/skill:home <args>` 调用；
  不进入自动提示池，不生成 OMP 命令。
- 开发宿主、Linux 探针与 §4 门禁统一钉到 OMP `19.6.1`。
  宿主 peer 范围仍为 `>=19.1.0 <20`；本地探针不等于兼容性认证。

### 发布核验

- 变更经 [PR #138](https://github.com/KunoLu/sbtd-plugins/pull/138) 合入（`6014829`）。
  [Linux Host Event 探针](https://github.com/KunoLu/sbtd-plugins/actions/runs/49614284421)
  在 PR 上通过，不替代受信 §4 验收。
- 已于 `2026-12-15T23:42:16.901Z` [发布到 npm](https://www.npmjs.com/package/@kunolu/omp-sbtd/v/0.2.0-rc.5)；
  2026-12-16 核查时，`next` 和 `latest` 均指向该 RC。Registry tarball 的
  `shasum` 为 `1e770603d2aa90b12f4dbddaee12a9519cd3edf8`，
  SHA-256 为 `fc7b8e7bec0fa2d1a27feedd881ffdf74019f15c428bc74534cf057583bd3fcd`。
- [GitHub Pre-release 标签 `omp-sbtd-v0.2.0-rc.5`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.5)
  指向 `dee1b94098a5dae313c921561247954738d7f71a`（PR #139）。
  [受信 §4 门禁，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/49674727213/attempts/1)
  在该 SHA 的 `main` 上使用 OMP `19.6.1` 通过。门禁产物的 SHA-256 不同
  （`f49c82c613e0d2674e1b893fe14371e45430b2865b90aba924b6f591424c2396`），
  因此 §4 通过不代表验证了 npm tarball 的原始字节。

### 发布后兼容性认证

- [PR #140](https://github.com/KunoLu/sbtd-plugins/pull/140) 合入
  （`d2fbb4fb79104f64276cb73525cd5d55eb902a96`）后，用户从该 SHA 派发
  [认证，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/49748504608/attempts/1)。
  [PR #141 合入的账本](https://github.com/KunoLu/sbtd-plugins/blob/13c1791a9f7b5823c0624c48f987c483ec65869b/packages/omp-sbtd/validation/p0/compatibility-ledger.v1.json)
  记录 Registry tarball 搭配 OMP `19.1.0`、`19.6.1`、`19.7.0` 三个精确版本为 `certified`。
  Runtime Capability 和 Command Surface 通过，Host Event Surface 带诊断通过。
  证据保留在仓库，不属于此前已发布的 npm tarball，也不覆盖整个 peer 范围、
  交互式 CLI/TUI 或模型端到端行为。
- [PR #141](https://github.com/KunoLu/sbtd-plugins/pull/141) 合入前，用户从 `main` 的
  `7e2ace7c25772a70794e9f7fca478b8c2584f0e7` 派发了
  [账本校验，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/49750583027/attempts/1)。
  两次运行均成功，均无人工环境审批记录。用户仅对此接受一次性例外，不改变后续审批规则。
- **OMP `19.8.6` 获得认证。** [认证运行 `50752707256`，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/50752707256/attempts/1)
  （`newRuntime=19.8.6`，7/7 个作业成功）生成 [PR #143](https://github.com/KunoLu/sbtd-plugins/pull/143)
  （HEAD `0980afdd7d3a0a21017fdbaf91551b1b73e8e661`）。
  [账本校验运行 `50754770295`，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/50754770295/attempts/1)
  成功（4/4 个作业），`omp-compatibility-ledger-validate` 达到 `SUCCESS` 后以
  `fcb0976534188ea173fdc2ff5b9cd0b644471d30` 合入。两次运行均从 `main` 的
  `6a19afc1db1f8d7543e37c3d933488d4989ad085` 手动派发。KunoLu 在 GitHub 网页
  完成三处必需的人工环境审批：批准 `omp-compatibility-certification` 一次，
  并对 `omp-compatibility-ledger-status` 的 pending 和 final 分别批准一次。无例外。
- [已合入的账本](https://github.com/KunoLu/sbtd-plugins/blob/fcb0976534188ea173fdc2ff5b9cd0b644471d30/packages/omp-sbtd/validation/p0/compatibility-ledger.v1.json)
  追加两条 `omp-extension-v2` `certified` 记录：OMP `19.1.0` 在
  `9ee73759b6a69fccce690deff6d5203debb167660d1e4036dc33d862522cb1a9` 后续接
  `b948484dea39301c3b3b0213c25774ab1233c675bb4627f656bab7618e113f06`；
  OMP `19.8.6` 的首条记录为
  `88a6b5ced6ee31e1a933cd1e8fde0673dbaf6a69ebf0815172d51c6ee3496392`（`previousEntrySha256: null`）。
  两条记录均复用已发布的 Registry tarball（SHA-256
  `fc7b8e7bec0fa2d1a27feedd881ffdf74019f15c428bc74534cf057583bd3fcd`）。
  未重发 npm，未移动 dist-tag。认证不覆盖整个 peer 范围、交互式 CLI/TUI 或模型端到端行为。
- **OMP `19.8.14` 获得认证。** [认证运行 `52064243943`，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/52064243943/attempts/1)
  （`newRuntime=19.8.14`，7/7 个作业成功）从 `main` 的
  `e34fff4131020b050740ca222160289328ce2681` 手动派发，生成 [PR #147](https://github.com/KunoLu/sbtd-plugins/pull/147)
  （HEAD `156e084528661947c749b70fef87bc3f0bb0f8c0`）。
  [账本校验运行 `52067026387`，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/52067026387/attempts/1)
  从 `main` 的 `48e5fbe8d000573feb57cf36b1b66017f4dc6054` 手动派发并成功（4/4 个作业），
  `omp-compatibility-ledger-validate` 达到 `SUCCESS` 后于 2026-12-27 以
  `884c73a2d7ef8a7c8b04a3553cb9cf3ce7f62f82` 合入。KunoLu 在 GitHub 网页
  完成三处必需的人工环境审批：批准 `omp-compatibility-certification` 一次，
  并对 `omp-compatibility-ledger-status` 的 pending 和 final 分别批准一次。无例外。
- [已合入的账本](https://github.com/KunoLu/sbtd-plugins/blob/884c73a2d7ef8a7c8b04a3553cb9cf3ce7f62f82/packages/omp-sbtd/validation/p0/compatibility-ledger.v1.json)
  （共 13 条记录）追加两条 `omp-extension-v2` `certified` 记录：OMP `19.1.0` 在
  `b948484dea39301c3b3b0213c25774ab1233c675bb4627f656bab7618e113f06` 后续接
  `27f79cbffffb9c11e1d44d64b81ce530d33ba31c11b8c29dd68c32655f342e22`；
  OMP `19.8.14` 的首条记录为
  `cf7eddcafaa365ac64700f24a2b00150da5ddde608b02304d8cee7595e49dcbe`（`previousEntrySha256: null`）。
  两条记录均复用已发布的 Registry tarball（SHA-256
  `fc7b8e7bec0fa2d1a27feedd881ffdf74019f15c428bc74534cf057583bd3fcd`）。
  未重发 npm，未移动 dist-tag。认证不覆盖整个 peer 范围、交互式 CLI/TUI 或模型端到端行为。

## [0.2.0-rc.4] - 2026-12-15

### Breaking（破坏性变更）

- **OMP 19 宿主契约（`>=19.1.0 <20`）。** `@oh-my-pi/pi-coding-agent` 的
  `peerDependencies` 从 `>=18 <19` 升至 `>=19.1.0 <20`，`devDependencies`
  精确钉为 `19.1.0`（并在本机验证 `19.1.0` 与 `omp/19.6.1`）。OMP 18.x 与
  17.x 不再处于支持范围。
- **彻底清除遗留 Trellis、GitNexus 与 Graft。** 一次性移除运行时、overlays、
  规则（`no-trellis-init-outside-onboard`、`gitnexus-requires-mcp-and-index`）、
  复合 Onboard（`/sbtd onboard bootstrap`、`--trellis-user`、`--mcp gitnexus`）
  以及 `catalog.json` 中的 `trellis`/`gitnexus` 能力条目。

### Added（新增）

- **全量同步 `KunoLu/640-skills v2.2.0`。** Canonical vendor 与 lock 升级至
  `170dc77a44b4064defbe1d220d65bec926960d26`（`stableSet` `2026-11-11.1`），
  退役临时 `r1-manuals` 局部樱桃摘取机制，纳入 12 个新增 `v2.2.0` Python
  脚本与上游 `assets/external-skills/notices/*`，并重生成 overlays、
  `THIRD_PARTY_NOTICES.md`、`SBOM.spdx.json` 与 `package.json` `files`
  （补齐 `CHANGELOG.zh.md`）。
- **OMP 18.19+ 全局 `AGENTS.md` 路径解析。** 新增 `resolveActiveOmpAgentDirectory`，
  完整镜像上游 `sbtd_omp_sources.py`（`OMP_PROFILE` > `PI_PROFILE` >
  `PI_CODING_AGENT_DIR` > `PI_CONFIG_DIR`/`.omp`；命名 profile 忽略
  `PI_CODING_AGENT_DIR`；相对 `PI_CODING_AGENT_DIR` 按 `cwd` 词法解析）。
- **`/sbtd doctor` 只读 `languageTooling` 摘要。** 新增严格只读的语言工具检测
  （`python`、`rust`、`typescript`、`go`、`julia`），展示检测到的语言、内置
  LSP 的 PATH 状态及固定 `~/.omp/agent/{config.yml,lsp.yml}` 就绪情况与建议，
  绝不自动写入配置或安装 LSP 二进制。

### Changed（变更）

- **Python 桥接与预检（`v2.2.0`）。** 更新 `externalInstallResultSchema` 以兼容
  `v2.2.0` 单根合并 JSON、`transaction.status = "outcome-unknown"`、
  `transaction.retainedPaths`、`results[].phase = "prepare" | "preflight-legacy-identity" | "cleanup" | "transaction"`
  及顶层 `languageTooling` / `graftRetirement`；更新 `dependency-preflight.ts`，
  移除 `sbtd_graft_deployment` 并覆盖全部 `v2.2.0` 新增退役/部署/语言工具/外部通知脚本。
- **OMP `19.1.0`–`19.6.x` 宿主事件与工具风险契约。** 更新 `omp-extension-v2.ts` 的
  `.strict()` schema 以支持 `before_agent_start.reason`（`prompt` | `revive`）、
  `tool_call`/`tool_result` 可选 `parentToolCallId`、`tool_approval_resolved`
  可选 `approvalId`/`by`（由 `omp/19.6.1` 新增）以及 `credential_disabled`
  新增可选元数据键（仍只投影 `{ type, provider }`）；在 `src/tool-risk/index.ts`
  补充 OMP 19.x 新增内置工具（`find`、`wait`、`context_notes`、`new_context`、
  `manage_skill`）。
- **CI、测试框架与兼容性元数据。** 更新 `compatibility.v2.json`、
  `omp-runtime-linux-probe.yml`、`omp-section4-publish-gate.yml`、
  `omp-compatibility-certification.yml`（从遗留 `17.x` 锁迁移至 `19.x`，
  `--minimum 19.1.0`）、`scripts/p0/host-event/*` 目标版本常量与 `19.x` 适配
  （`--no-extensions --no-lsp` 与 `## Goal` handoff stub），并加固
  `resolveDevelopmentRuntimeVersionFromLockfile` 以兼容 pnpm 11 peer 依赖后缀
  （如 `19.1.0(yauzl@3.4.0)`）。

### 发布

- 2026-12-15 正式发布，源自 [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135)
  squash-merge 至 `main`（`be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`），上游基线
  `KunoLu/640-skills` `v2.2.0`（`170dc77a44b4064defbe1d220d65bec926960d26`）。
- Annotated tag 与 GitHub prerelease：
  [`omp-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.4)
  （`8e9db52a -> be099ddb`）。
- npm：`@kunolu/omp-sbtd@0.2.0-rc.4` 已发布（`dist.shasum`：
  `5321d5d4a36895c9ff725dec4ae7e5393353c98e`；dist-tag `next = 0.2.0-rc.4`、
  `latest = 0.2.0-rc.4`）。
- 云端 CI：
  [`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146)
  通过（`main@be099ddb` `workflow_dispatch`，覆盖无 Provider 请求的四命令
  SDK/RPC 验收）；
  [`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029)
  通过（PR #135 `pull_request`，head `33101f05`，与 `be099ddb` 树一致）。

## [0.2.0-rc.3] - 2026-11-26

### Changed（变更）

- 保留精确受审的 old、mixed、domain-only 投影/账本配对，并新增唯一闭合 R1 身份，
  绑定完整账本、选择记录、来源归属和 overlay 集合。R1 stage 委托严格 release 身份校验，
  旧 stage 可变第一方法律 profile 保持不变。
  未知根和未分类资产继续失败关闭；逐文件 SPDX 许可保留 MIT 与 Apache-2.0 的区别。
- 完整冻结历史测试输入（含包外层 metadata），独立于当前 generated/embedded Kit；
  原 release 与 promotion 断言不再依赖会变化的 live-output fallback。
- generation/check 入口配置为闭合的 `r1-manuals` 选择：在已选领域 glossary
  和 presentation reference 之外纳入逐字节原始 `grilling`、`to-tickets`。R1 是四个 Skill 的六项源操作，
  不是整个 `640-skills` v2.1.0 同步；canonical vendor/lock 仍钉
  `1d82494d74f6df9bca7dccef2da409f87091883e`。
- 在既有 OMP 全局 overlay 明确版本化术语与交接职责：GLOSSARY 只存领域词汇，
  技术 CONTEXT 单独保留，没有 GLOSSARY-FORMAT 的旧 profile 沿用原约定。
  frontier 分轮须经用户确认；拆票只由用户显式触发，保留依赖边与本地一票一文件。
  上游 setup 命令不是 OMP 已安装命令；配置、安装与外部发帖仍需各自授权。
- 保留第三方逐字节原文，以及两份通知中的完整Phosphor原始MIT文本和归属。
  R1投影/账本身份保持在既有闭合release profile内；源采纳与bundle加载
  不等于发布验收，也不证明真实Agent对话或tracker交接。
- 加固四命令driver：同request ACK、completed/settled/no-agent terminal及
  正文必须共同完成；在Host前后核实际加载安装树，等待有界关闭/排空，
  精确比较requested Host版本。共享optional/readonly证据类型保留既有schema和拒绝guard。
- 包/plugin metadata准备为`0.2.0-rc.3`，双语运行指引对齐官方18.11.1的
  Bun要求及受信同digest §4发布门。

通过 [#132](https://github.com/KunoLu/sbtd-plugins/pull/132) 合入（合入提交
`1f188641c594bb51e701c51b6d2692be65218214`，`1f18864`），而远端标注 tag
`omp-sbtd-v0.2.0-rc.3` 的目标提交为后续文档提交
`c4fe01690b723188166fc99e81a12ff78ca7e878`（`c4fe0169`，
[#134](https://github.com/KunoLu/sbtd-plugins/pull/134)）；
`@kunolu/omp-sbtd@0.2.0-rc.3` 已存在于 npm 历史版本中（后续由 `0.2.0-rc.4`
取代）。其范围为部分源 R1 选择（非整套上游升级），Peer
`>=18 <19`、开发 pin `18.11.1` 及依赖锁保持不变。此前本地 rc.2 包/SDK 证据不转借
给 rc.3。2026-11-26 15:47 那次被 `afterEach` 删除的临时本地 pack 哈希
（`91f8ecf51ce89152874b0427f99ac7b9214bbb8b9fa8039f26be87c6b781158c`）以及 CI
probe pack 哈希均不是发布身份。

## [0.2.0-rc.2] - 2026-10-23

### Breaking（破坏性变更）

- **Host Event 证据 v2。** 当前契约与证据 profile 为
  `omp-extension-v2` / `omp-host-events-v2`。证据消费者须使用 v2；
  历史 v1 ledger 记录保持只读，不重标为 v2。
- **必需的 handoff 证明。** `session_compact` 现为必需 Host Event：
  13 个必需事件加 1 个可选事件，共 14 个订阅。成功 handoff 必须由关联的
  `session_compact` 证明，且 `compactionEntry.method === "handoff"`。
  缺少 method 或窗口内存在竞争 compact 均失败；
  `HANDOFF_EVENT_UNOBSERVABLE` 恢复为硬失败。

### Changed（变更）

- 中文 README 从 `README_zh.md` 改名为 `README.zh.md`，随 npm 包发布；
  两个语言链接均钉 rc.2 release tag。

来源：[#123](https://github.com/KunoLu/sbtd-plugins/pull/123)（实现）
与 [#122](https://github.com/KunoLu/sbtd-plugins/pull/122)（契约决定）。
本条日期记录准备工作，不代表发布。

### 发布

- Annotated tag `omp-sbtd-v0.2.0-rc.2`；GitHub prerelease 发布时间 2026-10-23 20:41:17 +08:00；npm 发布时间 2026-10-23 20:44:10 +08:00；dist-tag `next` 与 `latest` 均指向 `0.2.0-rc.2`。

## [0.2.0-rc.1] - 2026-10-22

### Breaking（破坏性变更）

- 不再支持 omp 17.x；只在 18.11.1 上实测过；截至 2026-10-19 D11 锁定时，上游最新是 18.12.2
- 不带版本的安装（`omp plugin install @kunolu/omp-sbtd`）现在会取得
  0.2.0-rc.1，因为 npm dist-tag `latest` 与 `next` 均指向该版本；
  它要求 omp `>=18 <19`。omp 17.x 用户须显式钉旧的 0.1.x 版本。

### Added（新增）

- **扩展 onboard runtime 随包内容。** 收录全部 33 个上游 Python 脚本、
  9 个 runtime assets、`onboard-contracts.schema.json`、
  `upgrade.schema.json`，以及 `sbtd-task` 模板树（八个模板文件，另含 LICENSE、NOTICE）。
- **Python 依赖预检。** 随包提供 `kit/onboard/runtime/requirements.txt`，
  含 5 个钉版依赖：`jsonschema`、`PyYAML`、`markdown-it-py`、`tomlkit`
  和 `cryptography`。对可识别且需要依赖的 SBTD Python 命令（含 upgrade
  与 migration），执行前进行隔离检查；缺任一依赖即 fail-closed 拒跑，
  验签缺 `cryptography` 也拒跑。不自动安装，不降级为 skipped。
  仅用标准库的 onboard 命令仍可用；此宿主 guard 不是通用 shell sandbox。
- **安装路径宿主 smoke。** 已在 omp `18.11.1` 上验证打包插件的安装、
  经 `omp.extensions` 发现、真实命令/工具/hook 注册及项目 onboard。
  这是 smoke 证据，不是模型端到端测试或完整宿主事件认证。

### Changed（变更）

- **Kit 归属。** 同步、投影与生成迁入 `packages/omp-sbtd/scripts/` 和
  `packages/omp-sbtd/upstream/`，随后删除私有 workspace 包
  `packages/sbtd-workflow-kit`。供应链 `sourceId` 保持
  `sbtd-workflow-kit-upstream`。
- **上游同步。** 升至 `640-skills` `v2.0.2`
  （`1d82494d74f6df9bca7dccef2da409f87091883e`），
  `transformVersion` 为 `p0-v4`。两个嵌入 AGENTS 模板统一到该 revision，
  third-party notices 已重新生成。
- **Canonical runtime 投影。** `PROJECTION_FORBIDDEN_TOKEN` 豁免从
  `onboard.py` 扩展到 canonical onboard runtime 的 Python 脚本、assets
  与两个 schema。内容仍以 digest 绑定 canonical manifest；overlay
  不能借该豁免引入非 canonical 内容。
- **Portable Skill 候选。** 移除上游已删除的 `trellis-workflow` 候选；
  缺失候选仍 fail-closed。
- **Onboard Skill catalog。** 用 `skill:sbtd-task` 替换
  `skill:trellis-workflow` 与 `skill:trellis-channel`。
- **omp 18 宿主契约。** peer 范围为 `>=18 <19`，开发依赖精确钉
  `18.11.1`。事件 schema 接受 `session_branch` 的 `branch`、`fork`、
  `btw` reason，以及 `session_switch` 的 `new`、`resume`、`fork` reason。
- **v2.0.2 任务路由。** optional `trellis` capability 现映射到
  `sbtd-task`，Skill readiness 不再要求 `.trellis/workflow.md`。
  只读任务观测识别 `ai/tasks/**` 与 `.sbtd/tasks/**` 下状态为
  `in-progress` 或 `checking` 的记录；旧 `.trellis` 观测保持只读。
  任务状态仍由 sbtd-task 写入。

### Known limitations（已知限制）

- **omp 18.x 的 handoff 证据。** handoff 无法作为 `session_switch`
  观测；p0 host-event live cell 暂将 `HANDOFF_EVENT_UNOBSERVABLE`
  记为 diagnostic，而非硬失败。已登记后续：先更新 PRD，再以独立代码 PR
  实现 `session_compact` 观测；该代码 PR 合并后，恢复对缺失 handoff
  证据的硬失败。

## [0.1.0-rc.14] - 2026-09-01

### Changed（变更）

- 通过仅 workflow 的 `sync-upstream`，将嵌入 Kit 同步至 `640-skills`
  `v1.0.13`（`f8aa0d7225a26c5e00b81d2f1b05121108e63630`）。
- 更新 OMP distribution map，收录新稳定资产（ponytail、ui-ux-pro-max），
  并更新 AGENTS section map 以适配上游重命名。
- 将 `docs/assets/omp/sbtd-workflow-onboard-to-omp-plugin-sync.md` 的路径
  从 KPi 改为 sbtd-plugins 包路径。

## [0.1.0-rc.13] - 2026-08-27

扩宽 peer 范围的 RC，在云端 §4 run `33052112414` 后发布到 npm `next`。
Registry SHA-256 为
`b0e1f1332c3d9d5799423ab23ae1936b05efeb492cfb3ff65131c146b3028185`。
状态不是 `certified`。candidate envelope 中的 tarball `61610988…f9c7`
是另一份发布前打包产物，不是 Registry 身份。

### Changed（变更）

- 对 `@oh-my-pi/pi-coding-agent` 的 peer dependency 从精确 `17.3.5`
  扩宽为 `>=17.3.5 <18`。开发依赖及 lockfile 安装的 OMP 仍精确钉
  `17.3.5`；OMP 18 仍不在范围内。
- Compatibility Policy v2（`validation/p0/compatibility.v2.json`）成为
  随包的可安装性契约，并列入 `package.json` 的 `files`。target catalog、
  ledger 和 evidence 留在仓库，不打包。移除 v1 exact-current policy 文件及语义。
- 兼容性认证（`published` / `installable` / `certified`）继续与 npm 发布
  解耦：release validator 仅从受信 profile evidence 推导整体兼容性状态，
  该状态从不授权或阻止发布。

## [0.1.0-rc.12] - 2026-08-20

Hybrid Plugin M2 包组装候选。在通过 handbook §4 隔离环境中的 exact-tarball
四命令验收后，于 2026-08-20 以 `next` dist-tag 发布到 npm；Registry tarball
SHA-256 为
`49edb4b7cab68f851359179b2c27bb53be8eff5682f16285f5caf9a351c39a33`。
peer dependency 仍精确钉 `17.3.5`，其身份保持不可变；兼容性认证状态从
`eligible` 开始，四命令结果仅保留为 Command Surface 基线。

### Added（新增）

- 根目录 `plugin.json`（Agent Plugins schema 1.0.0），包含迁移计划 §5
  的标准字段集。`plugin.json.version` 是唯一版本事实，与
  `package.json.version` 相等。
- 根目录 `skills/**`：在构建时由 `scripts/embed-agent-skills.mjs` 复制
  已认证的 portable Skill 投影（`generated-agent-plugin/skills/**`，
  Workflow Kit `4222b15`、`transformVersion=agent-plugin-p0-v1`、
  `certifiedCount=12`、digest `e97e283c…`）。副本归构建过程所有，并按
  Kit manifest 验证 digest；手改、缺失或多余目录、符号链接均使构建失败。
  `trellis-workflow` 仍由 onboard 管理；`sbtd-workflow-onboard` 和
  `trellis-channel` 仍明确不是候选，不随包分发。
- `plugin.json` 与 `skills/**` 加入 npm `files` 白名单及 SPDX SBOM 清单。

### Unchanged（不变）

- `kit/**` 仍只嵌入 `generated-omp/**` 投影；portable tree 不嵌入 `kit/**`。
- `/sbtd` 运行时语义、精确的 `@oh-my-pi/pi-coding-agent@17.3.5` peer，
  以及 Onboard/Doctor skill 来源均不变。
- 不新增 `mcp.json`，也不新增根目录 `commands/`、`hooks/`、`tools/`
  或 `runtime/`。

## [0.1.0-rc.11] - 2026-08-18

下一版 RC 候选。包含八项已确认的 RC6 findings、后续 reviewer 修复、
Workflow Kit `4222b15` 及精确钉版的 OMP `17.3.5`。

### Fixed（RC6 复核问题修复）

- **P1-01** 工具批准改为带类型的一次性 descriptor：依赖安装和 secret
  读取批准属于不同风险类别，绑定精确的 SHA-256 输入指纹，由工具结果消费，
  不可互换，也不跨越 deny、replay 或 turn 边界。
- **P1-02** 确定性任务分类器支持 EN/ZH/JA：逐行检测指令（上下文先于
  指令）、修正 `Review` 大小写处理、JA 变更意图/bug 词汇（`不具合`、
  `バグ`、`障害`、`修正してください`、`レビュー`）、ZH `问题/故障/错误`，
  并加入版本化合成回归语料。`/sbtd route` override 不变。
  NeoX 100+ 生产语料仍作为延期的 promotion evidence。
- **P1-04** BDD 交付证据不再使用 `.feature` 文件 mtime。版本感知 observer
  运行已晋级 Kit 的 `validate_validation_evidence.py`（由嵌入 manifest
  钉定 SHA），并绑定仓库 revision；v1 envelope 不能满足 BDD 场景可追溯性；
  specification 是否存在与执行证据分开报告。
- **P1-06** `release-readiness ready` 从已验证、当前、精确 revision 的
  evidence observation 及持久化 hash-bound descriptor 推导，不接受
  caller-supplied boolean。后续仓库变更会使 descriptor 失效，并将 gate
  重置为 `planned`。
- **P2-01** capability registry 决定工具阻断：安全诊断
  （read/grep/glob/lsp/ast_grep/debug/recall/web_search/todo/ask）在
  preflight-only/blocked 状态仍可用；未知工具和远端（`ssh://`）locator
  按 fail-closed 处理。
- **P2-02** 依赖变更检测覆盖 npm/pnpm/yarn/bun、pip/uv、cargo、brew、
  go、npx/bunx、dotnet、nuget、choco、winget、composer 及 PowerShell
  `Install-Package`，包括 `powershell`/`pwsh` 的 `-Command` 与
  `-CommandWithArgs` wrapper；支持 `&&`、`;`、`|`、换行，以及
  `sudo`/`corepack` 前缀。纯查询（`npm ls`、`pip show`、`go list`）不标记。
- **P2-03** secret 清单扩展至 `.envrc`、`.netrc`、`.git-credentials`、
  `.npmrc`、`.pypirc`、Docker/Kube/AWS/Azure/gcloud 凭据、
  `*.p12/pfx/keystore/jks`、usersecrets，以及重定向/git-show 读取形式。
  公共证书、`.env.example` 类模板、`appsettings.*` 和公钥属于可观测的
  mixed assets，不硬性阻断。
- **P3-01** 包元数据（repository/bugs/homepage）、SECURITY.md、本更新日志，
  以及 README 的支持、数据处理、卸载章节现随 tarball 分发。

### Changed（变更）

- 公开 OMP 目标精确钉为 `17.3.5`；`17.2.9` 为历史版本。在隔离四命令验收
  通过前，`17.3.5` 保持 `unverified`，发布仍被阻止。

### Fixed（实现后复核修复）

- 缺失 `jsonschema` 时返回 `VALIDATOR_UNAVAILABLE`（fail-closed）。
  嵌入 Skill 随包提供 `requirements.txt`。Kit lock 为 `4222b15`。
- staged promotion 复制 `SECURITY.md` 和 `CHANGELOG.md`，使 SBOM 清单
  与声明的包文件一致。

## [0.1.0-rc.10] - 2026-08-14

- 前一版 RC。Workflow Kit 后来在 0.1.0-rc.11 中从 `078267f` 重新绑定
  到 `4222b15`。

### Migration notes（迁移说明）

- 此版本之前的会话保留 `stateVersion = 1`；可选的 `validationEvidence`
  descriptor 字段为增量添加，旧 reader 会忽略它。
- 曾依赖“touch 任意 .feature 文件即可解除交付阻断”的宿主，现在必须提供
  按当前 commit 验证的 v2 evidence envelope（见 project-validation skill
  的 validation-evidence contract references）。
- 记录 `release-readiness ready` 后，后续 write/edit 会使其失效；
  推进前需重新观测当前证据。
- validator 宿主需要 `jsonschema`（从已安装的 `project-validation`
  Skill 根目录运行 `python3 -m pip install -r requirements.txt`）。

## [0.1.0-rc.6] - 2026-08-06

### Changed（变更）

- 将 OMP peer 从 rc.2 的 `17.1.3` 改为精确钉版 `17.2.9`。
- 发布包含 253 个文件的候选包，其 tarball 与归档的隔离 OMP `17.2.9`
  四命令验收记录中的 tarball 一致。
- 其他变更：已发布，变更明细不可考。

## [0.1.0-rc.2] - 2026-07-28

### Added（新增）

- 随包提供含安装与兼容指引的 README。与 rc.1 相比，已发布 tarball 仅新增
  `README.md`，仅修改 `package.json` 和 `SBOM.spdx.json`；运行时文件不变。

## [0.1.0-rc.1] - 2026-07-28

### Added（新增）

- 首次通过 npm 发布 OMP SBTD 插件，包含 `dist/extension.js`、嵌入的
  workflow Kit 和 SPDX SBOM（356 个文件）。
- peer dependency 精确钉为 `@oh-my-pi/pi-coding-agent@17.1.3`。
