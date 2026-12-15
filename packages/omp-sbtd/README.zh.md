<p align="center">
  <a href="./README.md">EN</a>
  ·
  <a href="./README.zh.md">中文</a>
</p>

# @kunolu/omp-sbtd

运行于 OMP 宿主的 SBTD workflow 插件。提供 `/sbtd` 命令与固定、只读的 SBTD Kit 快照；安装插件时不会静默安装全局工具或修改项目。

**已发布预发布版本：`0.2.0-rc.4`（2026-12-15）。** 经 [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135)
合入 `main`（`be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`），已打标并发布 GitHub
prerelease [`omp-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.4)
（`8e9db52a -> be099ddb`），并已发布到 npm（`dist.shasum`：
`5321d5d4a36895c9ff725dec4ae7e5393353c98e`；dist-tag `next = 0.2.0-rc.4`、
`latest = 0.2.0-rc.4`）。云端 CI：
[`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146)
通过（`main@be099ddb` `workflow_dispatch`），
[`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029)
通过（PR #135 `pull_request`，head `33101f05`，与 `be099ddb` 树一致）。兼容性认证仍与发布解耦。

## 环境要求

- `0.2.0-rc.4` 声明宿主 peer `@oh-my-pi/pi-coding-agent`
  为 `>=19.1.0 <20`；开发依赖精确钉为 **19.1.0**（不再支持 OMP 18.x）。
- 官方 OMP **19.1.0+** 的 `dist/cli.js` 使用 **Bun >=1.4.4** 及对应平台
  native 依赖。Node.js/npm 安装工具与 Host 解释器分开，不能用 Node 启动该 CLI。
- 需要 provider 的命令要求对应已配置的 profile；即使运行本地命令，
  CLI 启动也可能先要求默认模型。

> 历史说明：`0.2.0-rc.1`–`0.2.0-rc.3` 面向 OMP `>=18 <19`（`18.11.1`），`0.1.x` 面向 OMP `17.x`。历史证据不能转借给 `0.2.0-rc.4`。

Peer 范围只决定 *installable*。安装和 npm 发布都不代表宿主兼容性认证：
`published`、`installable` 与 `certified` 是不同状态。认证状态由仓库兼容性
记录跟踪，不由安装成功推导。

安装前检查已安装的宿主版本：

```bash
omp --version
```

## 安装

`@kunolu/omp-sbtd@0.2.0-rc.4` 已于 2026-12-15 发布到 npm（dist-tag `next` 与
`latest` 均指向 `0.2.0-rc.4`）。为便于复现，推荐优先使用下方精确 RC 钉版而非会
移动的 dist-tag。以下钉版要求 omp `>=19.1.0 <20`；omp 18.x 用户须显式钉
`0.2.0-rc.3` 或 `0.2.0-rc.2`（两者均已在 npm 历史版本中发布），omp 17.x 用户须
显式钉旧 `0.1.x`。

```bash
omp plugin install @kunolu/omp-sbtd@0.2.0-rc.4
```

OMP 默认安装到用户范围。若只为当前项目安装：

```bash
omp plugin install --scope project @kunolu/omp-sbtd@0.2.0-rc.4
```

安装后打开新的 OMP 会话，然后验证插件与命令注册：

```bash
omp plugin list
omp plugin doctor
```

```text
/sbtd help
```

`0.2.0-rc.4` 的受信云端 CI
[`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146)
（`main@be099ddb` `workflow_dispatch`）已通过，覆盖无 Provider 请求的四命令
SDK/RPC 验收；[`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029)
（PR #135 `pull_request`，head `33101f05`，与 `be099ddb` 树一致）亦已通过；
两者均不代表模型端到端、交互式 CLI/TUI 或完整宿主认证。历史 **rc.2** 证据（本地 tgz SHA256
`0375a386b98d3f79aa512681e842ecc8b62539a2c4b1320d6ea6d4031f347610`，运行于官方
18.11.1/Bun）仅作历史记录，不转借给 `0.2.0-rc.4`。

## 内嵌工作流

Canonical vendor/lock 基底已全量升级至 **640-skills v2.2.0**
（`170dc77a44b4064defbe1d220d65bec926960d26`），`stableSet` 为 `2026-11-11.1`，
transform 为 `p0-v4`。临时局部樱桃摘取机制 `r1-manuals` 已退役。
精确来源与许可归属继续保存在 Kit provenance 与上游
`assets/external-skills/notices/*` 中。同步、投影与生成位于本包，供应链
source ID `sbtd-workflow-kit-upstream` 保持不变。

随包内容涵盖完整 `v2.2.0` 上游 Python runtime（移除已退役的 5 个 Graft 脚本与
3 个 Graft 资产，新增 12 个退役/部署/语言工具/外部通知/任务同步脚本）、
`onboard-contracts.schema.json`、`upgrade.schema.json` 与 `sbtd-task` 模板树
（另含 LICENSE 与 NOTICE）。可识别且需要依赖的 SBTD Python 命令（包括
upgrade、migration、recovery、cleanup、deployment、retirement 与 language tooling）
执行前均对 `kit/onboard/runtime/requirements.txt` 中的五个钉版依赖进行隔离预检：
`jsonschema`、`PyYAML`、`markdown-it-py`、`tomlkit` 与 `cryptography`。
缺少依赖即 fail-closed；缺少 `cryptography` 时验签拒绝运行。不自动安装，
也不降级为 skipped。仅依赖标准库的 onboard 命令仍可使用；此宿主 guard 不是通用
shell sandbox。

遗留的 **Trellis**、**GitNexus** 与 **Graft** 已从运行时、规则、复合 Onboard、
overlays 与 `/sbtd` 命令面（`/sbtd onboard bootstrap`、`--trellis-user`、
`--mcp gitnexus`）彻底清除。只读任务观测识别 `ai/tasks/**` 与 `.sbtd/tasks/**`
下的 `in-progress` 和 `checking`。全局 `AGENTS.md` 路径解析镜像 OMP 18.19+
（`OMP_PROFILE` > `PI_PROFILE` > `PI_CODING_AGENT_DIR` > `PI_CONFIG_DIR`/`.omp`）。
`/sbtd doctor` 针对固定路径 `~/.omp/agent/{config.yml,lsp.yml}` 展示严格**只读**的
`Language Tooling (read-only)` 摘要，绝不自动写入配置或安装 LSP 二进制。

**Handoff 与宿主契约证据：** `omp-extension-v2` 契约与 `omp-host-events-v2`
profile 要求 `session_compact`（13 个必需事件加 1 个可选事件），并已适配 OMP
`19.1.0+` 事件载荷（含 `before_agent_start.reason`、`tool_call`/`tool_result`
可选 `parentToolCallId` 及 `credential_disabled` 可选元数据键）。本机针对
`19.1.0` 与 `19.6.1` 的 smoke 验证不等于模型端到端测试或完整兼容性认证；
`0.2.0-rc.4` 云端 CI 通过记录见
[`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146)
（`main@be099ddb` `workflow_dispatch`，覆盖四命令 SDK/RPC 验收）与
[`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029)
（PR #135 `pull_request`，head `33101f05`，与 `be099ddb` 树一致）。

## 平台支持

本包未声明`os`或`cpu`限制，自身不含原生二进制依赖。实际运行取决于官方OMP
宿主及其Bun解释器/平台native依赖；Node.js/npm安装工具是另一项要求。

- **macOS 和 Linux：** 未声明包级限制。
- **Windows：** 安装要求受支持的官方OMP/Bun/native环境，此处不声明已通过Windows验收。随包`/sbtd onboard` bootstrap不会自动完成原生Windows的Node.js/npm安装；请先安装Node.js/npm（例如nvm-windows、nvs或已批准的等效工具）。
- **发布 helper：** `docs/deploy/publish-omp-sbtd.sh` 是唯一获准的 Registry 写入入口。请在 macOS、Linux、WSL 或 Git Bash 的 Bash 环境运行，不要直接使用 `/bin/sh` 或 PowerShell。Windows 用户也必须从支持 Bash 的 shell 调用该 helper，不得改用直接 `npm publish`。

## 发布 RC 版本

已发布的 npm tarball 不可变。构建并打包一个新的预发布 tarball；
不要复用已经发布过的 tarball。

发布前须由受信`omp-section4-publish-gate` workflow从不可变`main` SHA
构建并pack，并针对**同一完整tarball digest**通过`/sbtd help`、`/sbtd status`、
`/sbtd report`和`/sbtd onboard plan`四命令验收：无Provider请求、批准请求或
意外写入。本地SDK/API测试、build检查或本地候选pack不能替代该受信run。
精确流程见仓库[手册§3/§4](../../docs/assets/omp/omp-plugin-host-acceptance.md)。

随后仓库 helper 仅将同一 tarball 发布到 `next`：

```bash
export NPM_TOKEN='npm access token'
docs/deploy/publish-omp-sbtd.sh /absolute/path/kunolu-omp-sbtd-<version>.tgz --tag next
```

在调用 `npm publish` 之前，helper 会拒绝稳定版本、其他包、`latest` 或任何
其他 dist-tag、已占用的版本，以及未知的 Registry 可用性结果。
操作人还须独立核对受信run、source SHA与完整artifact digest：helper自身
不验证§4证据。实际获授权发布还要求新鲜且明确的Registry可用性结果。

`0.2.0-rc.4` **已发布**（2026-12-15）：经 [PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135)
squash-merge 至 `main`（`be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`），已打标并发布
GitHub prerelease [`omp-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.4)
（`8e9db52a -> be099ddb`），在云端 CI 通过后（[`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146)，`main@be099ddb` `workflow_dispatch`，覆盖四命令 SDK/RPC 验收；[`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029)，PR #135 `pull_request`，head `33101f05`，与 `be099ddb` 树一致）
发布到 npm（`dist.shasum`：`5321d5d4a36895c9ff725dec4ae7e5393353c98e`；dist-tag
`next = 0.2.0-rc.4`、`latest = 0.2.0-rc.4`）。任何后续 RC 发布须对新的不可变
`main` commit SHA 运行受信 `omp-section4-publish-gate` 并取得独立发布授权。

`NPM_TOKEN` 必须是对 `@kunolu/omp-sbtd` 或其 scope 具有 **Read and write**
权限的 npm access token。若账号或组织要求 2FA，请为 token 配置
**Bypass two-factor authentication** 或提供所需 OTP；否则 `npm publish`
仍可能请求 OTP。

### 可选的仓库本地 `.env`

仓库已忽略根目录的 `.env`。其中可以仅保存本地秘密引用：

```dotenv
NPM_TOKEN=npm_your_token_value
```

保持该文件私密且仅所有者可读：

```bash
chmod 600 .env
```

Helper 按以下顺序解析凭据：

1. 仓库根 `.env` 中非空的字面量 `NPM_TOKEN=<token>` 赋值。
2. 当 `.env` 不存在或其中赋值为空时，使用继承的非空 `NPM_TOKEN` 环境变量。

Helper 将 `.env` 作为数据解析，不会 source 或执行它。只接受上述字面量赋值形式，
忽略其他行。因此 `.env` token 优先于继承的环境 token。直接调用 helper：

```bash
docs/deploy/publish-omp-sbtd.sh /absolute/path/kunolu-omp-sbtd-<version>.tgz --tag next
```

Helper 不接受 token 参数，不打印 token 值；传给 npm 的临时 userconfig 仅所有者
可访问，且只含字面量 `${NPM_TOKEN}` 引用。

## 支持

- Issues：<https://github.com/KunoLu/sbtd-plugins/issues>
- 安全报告：见 [SECURITY.md](./SECURITY.md)（邮箱 songlin.lu@neox-inc.com；未修复漏洞不要提交公开 issue）。
- RC 版本不提供正式 SLA；仅支持最新 RC 系列。

## 数据处理与遥测

本插件**不收集遥测**，自身**不发起网络调用**。所有观测都在本地执行：会话状态
追加到宿主 session entries（`kpi.sbtd.session.v1`）；验证证据描述符仅保存
SHA-256 指纹（scenario locator digest、report digest、sidecar digest、commit），
从不保存文件内容、秘密或 prompt 文本。内嵌 validator
（`python3 validate_validation_evidence.py`）只读取项目根内的文件。

## 卸载与回滚

1. 从 OMP 配置移除 extension（全局安装则运行 `npm uninstall -g @kunolu/omp-sbtd`）。
2. 删除会话状态：通过宿主会话管理移除 `kpi.sbtd.session.v1` entries，或开始新会话——插件不在 session log 外保存状态。
3. 回滚：安装前一个 RC（`npm install -g @kunolu/omp-sbtd@<previous-rc>`）。旧 reader 会忽略新增的 `validationEvidence` 描述符字段，因此仍可读取本版本写入的状态。

## 许可证

Apache-2.0。见 [LICENSE](./LICENSE) 与 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
