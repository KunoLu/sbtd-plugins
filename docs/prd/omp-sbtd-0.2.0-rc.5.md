# omp-sbtd 0.2.0-rc.5 候选方案（PRD）

> 状态：已于 2026-12-15（UTC）发布，OMP `19.1.0`、`19.6.1`、`19.7.0`、`19.8.6`、`19.8.14` 随后完成[发布后兼容性认证](../../packages/omp-sbtd/CHANGELOG.zh.md#发布后兼容性认证)。下文保留 PR 2 的历史候选计划，不代表当前发布或认证状态。

## 基线与范围

| 项目 | 候选契约 |
| --- | --- |
| 包 | `@kunolu/omp-sbtd@0.2.0-rc.5` |
| 下游起点 | PR #137 合入后的 `ffda1df44ef0c06ce95d70607318aa0d8a917819` |
| 上游 | `640-skills v2.3.0` / `29c001ada4f97d0bdc90dbbc6824543b325efd49`；稳定集 `2026-12-11.1` |
| 阶段 1 | 解除四项阻断，重投影并嵌入 Kit/Agent Plugin，验证双 UI 探测与 Home 方案 1A；使用旧开发钉 `19.1.0`。提交 `00c586e`、`2c2e2f1`。 |
| 阶段 2 | 开发钉与真实探针升到 `19.6.1`；同步根锁文件、兼容清单 v2 和 §4 发布门禁目标。peer 保持 `>=19.1.0 <20`，保留 DSH 锁文件闭包。 |
| 非目标 | 不打 tag、不发布、不合并；不改 `packages/dsh-sbtd/`、独立认证流程、目标目录、账本、信任策略和历史证据，也不改实际宿主配置。 |

交接、T3.1 和用户决定已明确锁定提交、四项阻断、方案 1A 和两项 UI 技能。无未决领域歧义，未完整调用 `grill-with-docs`。

## 四项阻断

1. Canonical 与 OMP 稳定来源账本严格解析。仓库记录保留 `upstreamBaseTag`、`syncedAt`；技能记录保留 `upstreamTreeSha256`、`overlayId`。未知字段拒绝。
2. 移除活跃投影的 Phosphor 专属归因分支；不删除历史审计证据或当前许可证校验。
3. 输出继续全字节扫描 `/codex/i`，两套分发均排除 `agents/openai.yaml` / `.yml`。第三方保留字节不改；非必需文件可省略。确需保留命中的载荷须独立审查，只按新转换版本、精确路径和 SHA-256 获准；同路径的未批准字节仍拒绝。Stable 安装核对分发树摘要，原始来源字段不覆盖。
4. Agent Plugin 只接收显式白名单及布尔 `disable-model-invocation`；保留手动调用，不进入宿主自动提示池。Home 保持 Onboard 安装的独立手动 Skill，不复制到 Agent Plugin 自动候选集。

## T3.1 的 19 处逐项裁决

以锁定 Git 对象的实际字节为准。Impeccable 启动器在正常 `context` 路径可下载执行引擎，另有跨宿主 hook 分支。不批准原样入包。其 `SKILL.md` 已定义启动器不可用时的本地上下文回退。shadcn 主入口不依赖 `mcp.md`，保留组件工作流。Home 的 `launch` 只给出参数，不启动宿主。

| # | 文件 | 实际命中与裁决 |
| --- | --- | --- |
| 1 | `impeccable/agents/openai.yaml` | 描述文件注释；省略。 |
| 2 | `impeccable/reference/animate.md` | 跨宿主 reviewer 名；入口引用，按路径和 SHA-256 保留。 |
| 3 | `impeccable/reference/critique.md` | native 分支说明跳过权限问题；按路径和 SHA-256 保留。 |
| 4 | `impeccable/reference/generate.md` | 浏览器、终端和等待策略；入口引用，按路径和 SHA-256 保留。 |
| 5 | `impeccable/reference/hooks.md` | 配置路径及信任步骤；不分发跨宿主 hook 安装。 |
| 6 | `impeccable/reference/live.md` | 前台轮询宿主差异；按路径和 SHA-256 保留。 |
| 7 | `impeccable/reference/new-work-comp.md` | 生成素材的宿主差异；按路径和 SHA-256 保留。 |
| 8 | `impeccable/reference/new-work.md` | reviewer 命名、交互降级；按路径和 SHA-256 保留。 |
| 9 | `impeccable/scripts/impeccable` | POSIX 启动器含其他宿主 hook 分支及引擎下载；省略，走文档回退。 |
| 10 | `impeccable/scripts/impeccable.cmd` | Windows 同类启动器；省略，走文档回退。 |
| 11 | `shadcn/mcp.md` | 手动 MCP 配置路径，不是组件入口依赖；省略。 |
| 12 | `gherkin-bdd/references/sync.md` | 非本机配置同步的边界；第一方 overlay 去宿主名，保留边界和入口。 |
| 13 | `home/SKILL.md` | 显式入口表和隔离语义；保留原生 OMP 入口及完整参数契约，按路径和 SHA-256 保留。 |
| 14 | `home/references/home-repo-spec.md` | 启动和读写隔离对比；按路径和 SHA-256 保留。 |
| 15 | `home/scripts/home_repo.py` | 宿主枚举和只读参数建议；按路径和 SHA-256 保留。 |
| 16 | `seo-geo/examples/opc-skills-case-study.md` | 示例列举目标平台；入口引用，第一方 overlay。 |
| 17 | `seo-geo/references/schema-templates.md` | 示例 JSON-LD 与可见文案；入口引用，第一方 overlay。 |
| 18 | `web-ui-autotest-generator/README.md` | 文档简介的宿主标签；非入口，省略。 |
| 19 | `web-ui-autotest-generator/README.zh-CN.md` | 中文文档同一宿主标签；非入口，省略。 |

## 兼容与验收

- **Home 方案 1A：** 由 Onboard bundled catalog 交付。安装后通过 OMP 原生 `/skill:home <args>` 调用；保留引号、只读命令和有确认的写入契约。不生成包装器，不注册 `omp-command` 实例。插件现有 `/sbtd onboard` 的 Stable 外部技能事务不承担 bundled 安装。
- `ui` 能力仍为同一个 ID。`impeccable` 与 `shadcn` 均存在才显示为可用；删除任意一个都应撤销该能力。
- Onboard 分发 catalog v2 使用上游锁定模板的 `manualOnly`、`installScope` 和预留 `omp-command` 角色。锁定 Git 对象实际仍标 schema v1（33 条），所以 v2 是 OMP 投影声明，不声称上游 v2 文件逐字复制。OMP 安装和升级清点都使用投影内的 AGENTS 模板；不恢复其他宿主的 catalog 条目。Profile Catalog 保持独立，只刷新 `kitRevision` 等既有字段。
- 移除已退役技能与配套资产；保留 `ponytail-audit`、`rtk` 和当前 LICENSE/NOTICE。OMP Stable 安装账本保持可消费的 schema v1，绑定裁剪后的树摘要，并保留锁定供应商 schema v2 的来源字段；不分发上游 overlay 重放声明。重验 11 个标题（全局 6、项目 5）与每份 6.5 KB 上限。
- 以 Git 对象重新投影和嵌入，核对 SBOM、许可账本和生成产物可重现。失败不安装、不扩大词扫描豁免。仅回滚阶段 2 时同时恢复开发钉、锁文件、开发兼容清单和两条探针目标；回滚整个候选时再一并恢复投影、嵌入和许可账本。

## 门禁与发布边界

| 门禁 | 状态与证据 |
| --- | --- |
| 阶段 1 | `19.1.0` 下通过包校验，Vitest 1,151 通过、4 跳过；生成物重现和 Stable 隔离安装另有实证。 |
| 阶段 2 本地 | `19.6.1` 下包校验通过（1,151 通过、4 跳过）；同一候选 tarball 的 `npm-offline-v1` 安装、Host Event（13 项必需事件及 handoff）、四命令面和本地 §4 写入检查通过。证据、跳过原因和 Book Gate 见[任务记录](../../ai/tasks/omp-sbtd-0-2-0-rc-5/task.md)。本地证据不替代受信 CI。 |
| PR 合入 | 本次的两处工作流及 `compatibility.v2.json` 属于非账本分类器的控制面路径。受信 `main` 上现行分类器不会为此差异颁发普通 PR 成功状态。保留保护；开 PR 不代表可合入。 |
| §4 与认证 | 正式 §4 只接受受信 `main` 不可变 SHA 构建的同一 tarball 摘要；仍须独立发布授权。受保护三画像认证及账本更新留给 PR 3，不把阶段 1、阶段 2 或历史候选的结果代作认证。 |
