# dsh-sbtd 0.2.0-rc.4 升级方案（PRD）

> 状态：已拍板（Commit 1–3 实施规格）
> 日期：2026-12-14（Asia/Shanghai）
> 基线分支：`KunoLu/dsh-v220-rc4`（基于 `main` `ce9c86d`）

---

## 0. 元信息

| 项 | 值 |
|---|---|
| 版本 | `@kunolu/dsh-sbtd@0.2.0-rc.4`（仓库候选，未发布） |
| 上游 manuals 钉 | `KunoLu/640-skills` **`v2.2.0`** / `170dc77a44b4064defbe1d220d65bec926960d26` |
| dsh 宿主范围 | `peerDependencies["@deepseek-ai/dsh"]` 与 `engines.dsh` 统一扩展为 `>=0.2.0-rc.2 <0.4.0-0` |
| devDep 宿主钉 | `@deepseek-ai/dsh@0.3.0-rc.1` |
| REQUIRED 宿主兼容矩阵 | `0.2.0-rc.2`、`0.2.1-rc.2`、`0.3.0-rc.1` |
| 历史对照 | 前版已发布 `0.2.0-rc.3`（640-skills `v2.1.0`，宿主范围 `>=0.2.0-rc.2 <0.3.0-0`） |

---

## 1. 背景与目标

上游 `KunoLu/640-skills v2.2.0`（commit `170dc77a44b4064defbe1d220d65bec926960d26`）正式退役了工作流中的 Graft 后端与 MCP/hook 接线，将结构证据收口为实际源码、LSP、contract 及按需使用的本地 `ast-grep` / `rg`，同时确立项目术语表以 `GLOSSARY.md`（或项目指定路径）为准、历史 `CONTEXT.md` 仅作只读参考且绝不自动迁移或覆写。同期宿主 `@deepseek-ai/dsh` 已发布 `0.3.0-rc.1`。

`@kunolu/dsh-sbtd@0.2.0-rc.4` 的目标：

1. **全量对齐 `640-skills v2.2.0`**：将 `manuals/` 同步至 `v2.2.0`（`170dc77a44b4064defbe1d220d65bec926960d26`），刷新 4 个变更手册与 `MANIFEST.json`，保留 12 技能白名单与 19 文件原始字节校验。
2. **彻底退役 Graft 后端**：删除 `src/backends/graft.ts` 与 `test/t9-graft.test.mjs`；重构 `sbtd_validate` 与 `section.ts`，移除 Graft MCP 桥接与 `graft` / `graftEvidence` 契约字段，改以 `v2.2.0` 结构证据表达（源码 / LSP / contract，可选 `ast-grep` / `rg`）。
3. **演进 `sbtd_lessons` 事件契约**：将写入事件枚举中的 `"graft-mismatch"` 演进为 `"structural-mismatch"`，并在读取/匹配既有历史记录时保留对 `"graft-mismatch"` 的只读兼容。
4. **评估并支持 `@deepseek-ai/dsh@0.3.0-rc.1`**：验证插件在 `0.3.0-rc.1` 与 `0.2.x` 宿主的 Cordis 插件注册、工具、hooks 与命令契约兼容，扩展 `peerDependencies` / `engines.dsh` 至 `>=0.2.0-rc.2 <0.4.0-0`，将 `devDependencies["@deepseek-ai/dsh"]` 升至 `0.3.0-rc.1`，并在 `dsh-host-compat.yml` 与共享烟测中纳入 `0.3.0-rc.1`。

---

## 2. 变更规格与契约决策

### 2.1 Manuals 供应链对齐（`640-skills v2.2.0`）

- `packages/dsh-sbtd/scripts/sync-manuals.sh` 更新为：
  - `PINNED_REVISION="170dc77a44b4064defbe1d220d65bec926960d26"`
  - `PINNED_VERSION="2.2.0"`
- 12 技能白名单不变，19 个文件总数不变；相对 `v2.1.0` 变更的 4 个手册文件为：
  1. `manuals/book-ddd-distilled-modeling/SKILL.md`（术语表规则：`GLOSSARY.md` 优先，历史 `CONTEXT.md` 只读且不得自动迁移/覆盖）
  2. `manuals/sbtd-task/SKILL.md`（Graft 条款替换为源码 / LSP / contract + 可选 `ast-grep` / `rg` 结构证据规则）
  3. `manuals/sbtd-task/references/methods.md`（`domain-modeling` 术语表路径与 `CONTEXT.md` 只读边界）
  4. `manuals/sbtd-task/references/tooling.md`（`## Graft` 替换为 `## Structural evidence` 及对应状态字段）
- 同步更新 `.github/workflows/dsh-manuals-pin.yml`、`packages/dsh-sbtd/features/t4-manuals-sync.feature`、`packages/dsh-sbtd/test/t4-manuals.test.mjs`、`packages/dsh-sbtd/test/t4-sync-exit.test.mjs`。

### 2.2 Graft 后端退役与 `sbtd_validate` / `section` 对齐（Breaking）

- 删除 `packages/dsh-sbtd/src/backends/graft.ts` 与 `packages/dsh-sbtd/test/t9-graft.test.mjs`。
- `packages/dsh-sbtd/src/tools/validate.ts`：
  - 移除 `graft` / `graftEvidence` 返回字段、Graft MCP 桥接（`createToolsMcpBridge` / `bindBridgeOuter` / `bindBridgeSignal`）及仅服务于 Graft 的死代码。
  - 返回结构以 `structuralEvidence` 对齐 `v2.2.0`：说明结构证据优先基于实际源码、LSP 与 contract（按需使用已安装的 `ast-grep` / `rg`），空结果或退出码 0 不证明无影响，不自动安装检索工具。
  - 保留 `phase`（`pre` / `post`）、项目测试发现与执行（`defaultRunTests` / `discoverProjectTestCommand`）、超时与取消语义（`AbortSignal` 不得将 `validate.post` 写入 `blocked`）、`workflowMode` / `workflowModeSource` / `workflowModeNote` 及模型参数信任边界（拒绝 `cwd` 等宿主注入键）。
  - `phase=pre`：记录结构证据核查提示（源码 / LSP / contract，可选 `ast-grep` / `rg`），不依赖外部 MCP 图服务；`target` 缺失时 `validate.pre = "skipped"`，提供 `target` 时返回结构证据指引并记录 `validate.pre = "done"`（绝不声称已通过静态影响证明）。
  - `phase=post`：继续运行项目测试；测试失败时 `validate.post = "blocked"`，无测试脚本时返回 `tests.status = "skipped"` 附残留风险说明且 `validate.post = "done"`（绝不伪造 `passed`）。
- `packages/dsh-sbtd/src/section.ts`：移除 Graft 文案，改为提示 `sbtd_validate` / `sbtd_e2e` 与源码 / LSP / contract（可选 `ast-grep` / `rg`）结构证据边界（空结果或 exit 0 不证明无影响）。

### 2.3 `sbtd_lessons` 事件契约演进

- `LESSON_EVENTS` 写入枚举由 `["bug-fix", "rollback", "tool-misjudge", "validation-fail", "graft-mismatch"]` 演进为 `["bug-fix", "rollback", "tool-misjudge", "validation-fail", "structural-mismatch"]`。
- `intent: "record"` 仅接受新五枚举，传入已退役的 `"graft-mismatch"` 将被拒绝且不写文件，并在提示中引导使用 `"structural-mismatch"`。
- 只读兼容：解析既有历史记录（layered `index.md`、short-entry `docs/spec/lessons.md`、legacy flat `docs/lessons.md` 与只读 `.trellis/lessons`）时识别历史 `"graft-mismatch"` 标签；`intent: "match"` / `"read"` 传入 `event: "graft-mismatch"` 可直接命中历史记录，传入 `event: "structural-mismatch"` 亦可同时命中历史 `"graft-mismatch"` 与新 `"structural-mismatch"` 记录。

### 2.4 `@deepseek-ai/dsh@0.3.0-rc.1` 兼容性评估与宿主范围扩展

经实测 `@deepseek-ai/dsh@0.3.0-rc.1` 运行时包与类型定义：

- **插件契约兼容**：`name` / `inject = ["tools", "systemPrompt", "commands"]` / `apply(ctx)`、`ctx.tools.register(ToolDefinition)`、`ctx.systemPrompt.section({ name, order, text })`、`ctx.commands.register(CommandDefinition)`、`ctx.on("tools/pre-execute")` 与 `ctx.on("agent/pre-step")`（`PreStepDecision.startsRequestSeries`、V4 source kind `dsh-sbtd`）在 `0.2.x` 与 `0.3.0-rc.1` 均保持兼容。
- **Graft 退役消除的桥接差异**：原 `0.2.x` 仅在 Graft MCP 桥接中读取 `ctx.tools.schemas` / 单调用 `ctx.tools.execute`；退役 Graft 后插件不再依赖旧桥接接口，完全通过稳定注册面与宿主交互。
- **测试/烟测宿主引导适配**：
  - `0.3.0-rc.1` 将 `ToolsService.setExecutor` + `@deepseek-ai/dsh-tool-executor-native` 演进为 `ToolsService.setRoot` + `@deepseek-ai/dsh-tool-registry-native`。
  - `0.3.0-rc.1` 将 `@deepseek-ai/dsh-tools`、`@deepseek-ai/dsh-system-prompt`、`@deepseek-ai/dsh-commands` 与 `@deepseek-ai/dsh-tool-registry-native` 挂在 `@deepseek-ai/dsh-base`（以及 `dsh-sdk-minimal`）依赖下；共享烟测 `.github/workflows/scripts/dsh-host-register-smoke.mjs` 与 `packages/dsh-sbtd/test/fu4-host-schema.test.mjs` 通过兼容解析器按宿主版本自动装配，同时覆盖 `0.2.0-rc.2`、`0.2.1-rc.2` 与 `0.3.0-rc.1`。
- **范围与兼容性判定实测**：使用 `0.3.0-rc.1` 内置 `@deepseek-ai/dsh-app-boot` 的 `evaluatePluginCompatibility` 实测 `>=0.2.0-rc.2 <0.4.0-0`：
  - `0.2.0-rc.1`：不兼容
  - `0.2.0-rc.2`、`0.2.1-rc.2`、`0.2.2-rc.3`、`0.3.0-rc.1`、`0.3.0`、`0.3.9`：兼容
  - `0.4.0-rc.1`、`0.4.0`：不兼容

---

## 3. 实施切片与边界

1. **Commit 1**：定稿本 PRD 与 `docs/spec/dsh-sbtd/**`，更新 `sync-manuals.sh` 与 `dsh-manuals-pin.yml`，基于 `640-skills v2.2.0` 同步 `manuals/` 与 `MANIFEST.json`，更新 T4 feature/tests。
2. **Commit 2**：删除 `src/backends/graft.ts` 与 `test/t9-graft.test.mjs`，重构 `validate.ts`、`section.ts`、`lessons.ts`，同步更新对应测试、features 与 `docs/assets/dsh/*`。
3. **Commit 3**：升级 `packages/dsh-sbtd/package.json`（`0.2.0-rc.4`、`>=0.2.0-rc.2 <0.4.0-0`、`devDep @deepseek-ai/dsh@0.3.0-rc.1`）与 `pnpm-lock.yaml`，更新 `dsh-host-compat.yml`、`dsh-host-register-smoke.mjs`、`fu4-host-schema.test.mjs`、`t0-stub.test.mjs` 及双语 README / CHANGELOG 与根 README 的 `dsh-sbtd` / 维护说明。

### 严格非目标与部署边界

- **不触碰** `packages/omp-sbtd/**`、`.github/workflows/omp-*`、`docs/spec/omp-sbtd/**`、`docs/CONTEXT.md`（按 `v2.2.0` 规则只读，不自动迁移覆盖为 `GLOSSARY.md`）与上游 `640-skills` 仓库。
- **不执行发布操作**：不 `git push`、不打 `git tag`、不合 `main`、不 `npm publish`、不创建 GitHub Release；`0.2.0-rc.4` 在文档中保持准确的未发布准备态。
- **部署边界（遵循 `640-skills v2.2.0`）**：升级至 `0.2.0-rc.4` 不会自动卸载或修改用户机器上既有 Graft CLI/MCP/hook 配置；`npm install` 搭配跨 patch/minor 预发布宿主（如 `0.2.1-rc.2`、`0.3.0-rc.1`）时默认 peer 解析不包含跨预发布版本，推荐优先使用 pnpm 或 `dsh` 插件管理器安装。

---

## 4. 验收硬门槛

1. `pnpm -r build`
2. `pnpm -r typecheck`
3. `pnpm -r test`
4. `pnpm exec biome check .`
5. `packages/dsh-sbtd` 手册 pin/checksum 校验（`t4-manuals.test.mjs` + `t4-sync-exit.test.mjs` + `sync-manuals.sh` 复核无 diff）及 packed tarball 针对 `@deepseek-ai/dsh@0.3.0-rc.1` 与本机 `dsh 0.3.0-rc.1` 的宿主注册烟测。
