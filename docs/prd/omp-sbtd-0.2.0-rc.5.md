# omp-sbtd 0.2.0-rc.5 候选方案（PRD）

> 未发布候选。PR 2 分为两个阶段；本阶段只做本地提交。

## 基线与范围

| 项目 | 候选契约 |
| --- | --- |
| 包 | `@kunolu/omp-sbtd@0.2.0-rc.5` |
| 下游起点 | PR #137 合入后的 `ffda1df44ef0c06ce95d70607318aa0d8a917819` |
| 上游 | `640-skills v2.3.0` / `29c001ada4f97d0bdc90dbbc6824543b325efd49`；稳定集 `2026-12-11.1` |
| 阶段 1 | 解阻、同步、完整产物和本地验证；开发宿主 `19.1.0` |
| 阶段 2 | 升开发钉到 `19.6.1`；同步兼容清单 v2、宿主探针和发布门禁；peer 保持 `>=19.1.0 <20` |
| 非目标 | 不 push、不提 PR、不打 tag、不发布；不改 `packages/dsh-sbtd/`、受保护的 `compatibility-*.v1.json` 或实际宿主配置 |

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

- Home 由 Onboard bundled catalog 交付。安装后通过 OMP 原生 `/skill:home <args>` 调用；保留引号、只读命令和有确认的写入契约。不生成包装器，不注册 `omp-command` 实例。插件现有 `/sbtd onboard` 的 Stable 外部技能事务不承担 bundled 安装。
- `ui` 能力仍为同一个 ID。`impeccable` 与 `shadcn` 均存在才显示为可用；删除任意一个都应撤销该能力。
- Onboard 分发 catalog v2 使用上游锁定模板的 `manualOnly`、`installScope` 和预留 `omp-command` 角色。锁定 Git 对象实际仍标 schema v1（33 条），所以 v2 是 OMP 投影声明，不声称上游 v2 文件逐字复制。OMP 安装和升级清点都使用投影内的 AGENTS 模板；不恢复其他宿主的 catalog 条目。Profile Catalog 保持独立，只刷新 `kitRevision` 等既有字段。
- 移除已退役技能与配套资产；保留 `ponytail-audit`、`rtk` 和当前 LICENSE/NOTICE。OMP Stable 安装账本保持可消费的 schema v1，绑定裁剪后的树摘要，并保留锁定供应商 schema v2 的来源字段；不分发上游 overlay 重放声明。重验 11 个标题（全局 6、项目 5）与每份 6.5 KB 上限。
- 以 Git 对象重新投影和嵌入，核对 SBOM、许可账本和生成产物可重现。`lint`、`typecheck`、`build`、`test`、`smoke` 使用阶段 1 的 `19.1.0` 配置。
- 失败不安装、不扩大词扫描豁免；本地回滚以旧锁、投影、嵌入和许可账本为单位。`19.6.1` 正式发布后的受保护认证仍是独立工作，不拿阶段 1 结果代证。
