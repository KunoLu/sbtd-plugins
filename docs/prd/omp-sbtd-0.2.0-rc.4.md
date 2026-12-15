# omp-sbtd 0.2.0-rc.4 升级方案（PRD）

> 状态：已拍板实施（独立隔离 worktree 分支 `KunoLu/omp-v220-rc4`）
> 日期：2026-12-14（Asia/Shanghai）

---

## 0. 元信息

| 项 | 值 |
|---|---|
| 目标版本 | `@kunolu/omp-sbtd@0.2.0-rc.4`（前版 `0.2.0-rc.3`） |
| 上游供应链基线 | `KunoLu/640-skills` git tag `v2.2.0`（commit `170dc77a44b4064defbe1d220d65bec926960d26`，`stableSet: 2026-11-11.1`）；严禁混入 `v2.3.0-rc.1` 之后任何内容 |
| 宿主兼容范围 | `peerDependencies["@oh-my-pi/pi-coding-agent"]`: `>=19.1.0 <20`；`devDependencies` 精确钉 `19.1.0`；另加测本机 `omp/19.6.1` |
| 发布边界 | prerelease 候选；本分支仅提交干净的逻辑切片 commits，不执行 `git push`、`git tag`、合并 `main`、`npm publish` 或创建 GitHub Release |

---

## 1. 背景与目标

`@kunolu/omp-sbtd@0.2.0-rc.3` 停留在 `640-skills v2.0.2` 加临时局部樱桃摘取（`omp-source-selections/{domain-modeling,r1-manuals}`）的混合态，且 TS 运行时与 `omp-overlays/` 仍遗留历史 Trellis、GitNexus 与 Graft 逻辑，宿主版本也锁定在 OMP `>=18 <19`（`18.11.1`）。

本版 `0.2.0-rc.4` 的目标是一次性完成四项对齐：

1. **上游供应链全量升至 `640-skills v2.2.0`**：退役临时 `omp-source-selections/{domain-modeling,r1-manuals}`，以 `v2.2.0`（`170dc77a44b4064defbe1d220d65bec926960d26`、`stableSet: 2026-11-11.1`）整树为唯一权威源；移除已删 3 个 Graft 资产与 5 个 Graft/旧接线脚本，显式纳入 12 个新增脚本与 `assets/external-skills/notices/*`（3 文件）；全面重写 `omp-overlays/` 与 `overlays/AGENTS.project-omp.md`；将历史冻结审计夹具与活跃 `v2.2.0` reviewed release profile 清晰解耦；打包清单 `files` 补齐 `CHANGELOG.zh.md`。
2. **TS 运行时全面对齐 `v2.2.0` 并一次性彻底清除 Trellis/GitNexus**：
   - 全局 `AGENTS.md` 路径解析完整镜像上游 `sbtd_omp_sources.py` 的 `active_omp_paths()` 语义（`OMP_PROFILE` > `PI_PROFILE` > `PI_CODING_AGENT_DIR` > `PI_CONFIG_DIR`/`.omp`；命名 profile 忽略 `PI_CODING_AGENT_DIR`；相对 `PI_CODING_AGENT_DIR` 按 `cwd` 解析；`PI_CONFIG_DIR` 拼接在 `homedir()` 下）。
   - `python-runtime.ts` 与 `dependency-preflight.ts` 兼容 `v2.2.0` `onboard.py` 的单根合并 JSON、`transaction.status = "outcome-unknown"`、`transaction.retainedPaths`、`results[].phase = "prepare" | "preflight-legacy-identity"` 以及顶层 `languageTooling` / `graftRetirement`。
   - 一次性清除 `composite.ts`、`rules/index.ts`、`commands/index.ts`、`extension.ts`、`kit/index.ts`、`kit/catalog.json` 中所有遗留 Trellis/GitNexus 逻辑、规则与命令参数。
3. **`/sbtd doctor` 增加只读 `languageTooling` 摘要**：
   - 在 `/sbtd doctor` 输出只读 `languageTooling` 检测摘要（检测到的语言、状态与建议），遵循上游 `sbtd_language_tooling.py` 的 `~/.omp/agent/{config.yml,lsp.yml}` 路径语义。
   - **严格只读红线**：绝不自动写入 `~/.omp/agent/` 配置、绝不自动安装 LSP 二进制、绝不新增 `--language-tooling` 写入子命令。
4. **OMP 宿主契约升级至 `>=19.1.0 <20`**：
   - 核验 `src/runtime/omp-extension-v2.ts` 全部 14 个宿主事件（含 `tool_approval_resolved`、`session_compact`）与 `src/tool-risk/index.ts` 内置工具注册表。
   - 同步更新 `validation/p0/compatibility.v2.json`、`.github/workflows/omp-*.yml` 与 `scripts/p0/host-event/*` 目标版本常量。
   - 实跑 `omp@19.1.0`（`node_modules`）与本机 `omp/19.6.1` 兼容烟测，区分隔离单元测试、真实宿主加载与 CI 门禁证据。

---

## 2. 破坏性变更（Breaking Changes）

1. **宿主版本升级**：不再支持 OMP 18.x（`peerDependencies` 由 `>=18 <19` 升至 `>=19.1.0 <20`，`devDependencies` 精确钉 `19.1.0`）。
2. **移除 Trellis / GitNexus / Graft 遗留面**：
   - `/sbtd onboard` 移除 `--mcp gitnexus`、`--trellis-user` 与 `/sbtd onboard bootstrap` 子命令；不再安装 `trellis`/`gitnexus` CLI、不再配置 `gitnexus` MCP、不再执行 `trellis init`。
   - 规则引擎移除 `no-trellis-init-outside-onboard` 与 `gitnexus-requires-mcp-and-index`。
   - `kit/catalog.json` 移除 `trellis` 与 `gitnexus` 能力条目；overlays 彻底清除所有 Trellis/GitNexus/Graft 规则。
3. **上游供应链基线迁移**：移除 `omp-source-selections/{domain-modeling,r1-manuals}` 临时樱桃摘取机制；`omp-projection` 改由上游 `assets/external-skills/notices/*` 派生 Phosphor 元数据归属。

---

## 3. 文件所有权与非目标

- **允许修改**：`packages/omp-sbtd/**`、`.github/workflows/omp-*.yml`、`docs/prd/omp-sbtd-0.2.0-rc.4.md`、`docs/spec/omp-sbtd/**`、`pnpm-lock.yaml`。
- **明确不触碰**：`packages/dsh-sbtd/**`、`.github/workflows/dsh-*`、`docs/spec/dsh-sbtd/**`、根 `README.md`/`README_zh.md`、`docs/deploy/publish-omp-sbtd.sh`、`docs/CONTEXT.md`（按 `v2.2.0` 规则只读，不自动迁移覆盖为 `GLOSSARY.md`）。
- **非目标**：本分支不执行 `npm publish`、不创建 git tag / GitHub Release、不自动写入 `~/.omp/agent/` 语言工具配置。

---

## 4. 验收硬门槛

1. `pnpm -r build`
2. `pnpm -r typecheck`
3. `pnpm -r test`
4. `pnpm exec biome check .`
5. `KPI_EMBED_VERIFY_ONLY=1 node packages/omp-sbtd/scripts/embed-kit.mjs` 及 `node packages/omp-sbtd/scripts/kit-check-generated.mjs`
6. `omp@19.1.0` 与本机 `omp/19.6.1` 真实兼容/烟测证据
7. `git status --short` 为空，按 3 个清晰 commit 提交于 `KunoLu/omp-v220-rc4`。
