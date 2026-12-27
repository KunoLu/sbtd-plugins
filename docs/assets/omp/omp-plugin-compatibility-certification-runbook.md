# OMP Plugin 兼容认证与 ledger 运行手册

- 状态：当前操作步骤以 `sbtd-plugins` workflow 为准；第 9 节保留 `KunoLu/KPi` 历史闭环。
- 仓库：`KunoLu/sbtd-plugins`
- 目标 Plugin：`@kunolu/omp-sbtd`

本手册不发布 npm、不移动 dist-tag、不把 `eligible` 写成 `certified`。

---

## 0. 和其它手册的分工

| 手册 | 管什么 | 不管什么 |
|---|---|---|
| 本文件 | 受信任 CI 三 profile 认证、subject 绑定、ledger bot PR、ledger-validate、合入公开 ledger | npm pack / publish、本地 TUI 四命令、消费者安装 |
| [`omp-plugin-host-acceptance.md`](./omp-plugin-host-acceptance.md) | RC / stable 精确 tarball、隔离四命令验收、`next` 发布、消费者安装 | 三 profile `certified`、Host Contract / `omp-extension-v2` 完整探测 |
| [`omp-plugin-compatibility-decoupling-plan.md`](./omp-plugin-compatibility-decoupling-plan.md) | 方案与派生规则 | 可执行 HITL 步骤 |

本地四命令通过只允许把精确 OMP 标为公开 `supported`。`certified` 只能由本手册的受信 ledger 派生。

**Host Contract 不写进 `omp-plugin-host-acceptance.md`。** 那份文档记录的是发布路径上的本地四命令（Command Surface 基线），不是认证矩阵里的 Runtime Capability / Host Contract profile。Host Contract 的受信认证结果只写入已签发账本；本地预检不是认证。

现行代码契约为 `omp-extension-v2` / `omp-host-events-v2`：13 required + 1 optional，handoff 必须有同 run/session、完整无竞争窗口内 method 为 `handoff` 的真实 `session_compact`。未尝试/触发失败保留 diagnostic，但不能通过 live acceptance 或派生 v2 certified。历史 v1 ledger/evidence 原样只读，不能重标或当作 v2 通过；同一 tarball/runtime 的第一条 v2 assessment 从独立 null predecessor 链开始。判据见 [testing spec](../../spec/omp-sbtd/backend/testing.md)。

授权 RPC 的只读兼容性入口使用临时无凭据 profile，不再透传操作者的已登录 profile。待测安装必须与指定的解包目录逐文件一致，且 `/sbtd` 必须来自明确加载的扩展。它只运行四个本地命令，任何对静态模型回环端点的请求都会阻断结果；研究模型权限不会传给这个入口。三 profile 认证的 Host Event 则需要隔离的回环测试模型和工具来产生可观测事件，两条路径的本地结果都不是受信任签发。

---

## 1. 成功闭环在证明什么

对一个**已经发布**的 Plugin tarball 和一个 **peer range 内**的精确 OMP 版本：

1. 在受保护的 `refs/heads/main` 上跑 `omp-compatibility-certification`。
2. 三个 profile 各自留下 outcome（通过、带诊断通过、blocked 或 failed）。
3. `actions/attest-build-provenance` 签署的是 cell `subjects/*` 文件，不是 attestation bundle JSON。
4. bot 只推 `omp-compatibility/<runId>` 分支并开 PR；不推 `main`。
5. 发布负责人从 `main` 手动派发 `omp-compatibility-ledger-validate`。
6. validator 从不 checkout / 执行 PR head；用 GitHub API 取字节，用 `gh attestation verify --bundle <bundle> <subject-file>` 验每一个新 subject。
7. 校验通过只允许合入 ledger / catalog / evidence。Plugin 版本、tarball、SBOM、dist-tag 不变。

第一次成功合入的公开状态是 **`eligible`**（三个必需 profile 均为 `blocked`，无 fail）。这是合法派生，不是 `certified`。

---

## 2. 每次开跑前必须已经在 `main` 上的前置

不要在缺这些提交的 `main` 上派发。当前成功路径依赖：

| 前置 | 作用 |
|---|---|
| 认证 workflow 只允许 `KunoLu/sbtd-plugins` + `refs/heads/main` + `workflow_dispatch`；各 job checkout 派发时的同一 SHA | 受信来源和被测输入绑定，后续 main 移动不会替换本轮输入 |
| 已发布精确版本已准入 `packages/omp-sbtd/validation/p0/compatibility-targets.v1.json` | workflow 从派发的 main 提交读取 catalog，并重新验证 Registry 字节；准入不等于认证 |
| `create-ledger-pr` 在 commit 前设置 `github-actions[bot]` 身份 | ubuntu-latest 空 ident 会让 `git commit` 失败 |
| 仓库设置 **Allow GitHub Actions to create and approve pull requests**（`can_approve_pull_request_reviews=true`） | 否则 `gh pr create` 被拒，账本留在自动化分支上开不出 PR |
| `finalize-cell` 把每个 attested subject 写到 `validation/p0/evidence/<sha256>`（无后缀） | validator 必须拿到真实 subject 字节 |
| `collect` 拷贝整个 cell evidence 目录 | 大文件 subject 必须进 ledger-update 产物 |
| validator 对 **main 上没有的** bundle：按 `subjectDigests` 取文件，`gh attestation verify <subject> --bundle <bundle> --repo KunoLu/sbtd-plugins --cert-identity https://github.com/KunoLu/sbtd-plugins/.github/workflows/omp-compatibility-certification.yml@refs/heads/main` | 不能把 bundle JSON 当 subject；`--signer-workflow` 只是子串匹配，不能当唯一钉 |
| 大于 1MiB 的 subject 用 `Accept: application/vnd.github.raw` 拉取，并 `sha256sum` 对账 digest | Contents JSON 的 `.content` 在 >1MiB 时为空 |
| 环境 `omp-compatibility-certification` 限受保护 `main`，设有 required reviewer，且 `OMP_COMPATIBILITY_CERTIFICATION_PROVISIONED=true` | cell 才能签 attestation |
| 环境 `omp-compatibility-ledger-status` 配有 `OMP_COMPATIBILITY_STATUS_APP_ID` / `OMP_COMPATIBILITY_STATUS_APP_PRIVATE_KEY` | 没有 Status App 就不写 commit status，合入保持 blocked |

保护环境审批是 **deployment 审批**，不是代码 review，也不是 `certified`。

### 2.1 保护环境审批（HITL）怎么做

本手册有三处必须等人审环境，控件相同，环境名不同：

| 时机 | 环境名 | 次数 |
|---|---|---|
| 第 4 节 cell 开始前 | `omp-compatibility-certification` | 每个认证 run 一次 |
| 第 6.2 节写 pending status 前 | `omp-compatibility-ledger-status` | 每个 validate run 一次 |
| 第 6.4 节写 final status 前 | `omp-compatibility-ledger-status` | 同一 validate run **再一次** |

审批者必须是该环境的 required reviewer。这是 deployment 审批，不是 PR review，也不是 `certified`。

**Reject 与 Approve 是两个按钮。只点 Approve and deploy。** 点 Reject 会让 Waiting 的 job 失败，只能重派 workflow。

成功路径只有 **A（网页）** 和 **B（ego-browser）**。没有 ego-browser 时用 A。`gh api` pending_deployments 与 Playwright 都未在本闭环跑通，不得当操作步骤；见 2.1.3 与第 8 节占位。


#### 2.1.1 A. GitHub 网页（所有人都能用，基线）

1. 打开该次 run：`https://github.com/KunoLu/sbtd-plugins/actions/runs/$RUN_ID`
2. 等到目标 job 为 Waiting，页上出现 **Review deployments**。
3. 点 **Review deployments**。
4. 勾选本次环境名（上表）。
5. 只点 **Approve and deploy**。
6. 页上出现 “The deployments have been approved.” 后，用 `gh api .../jobs` 确认该 job 从 `waiting` 变为 `in_progress`。

没有 ego-browser 时只用本节。


#### 2.1.2 B. ego-browser（本机已安装时的 Agent 辅助）

2026-08-26 成功闭环用 ego-browser 点与 A **相同**的 GitHub 控件。它复用操作者已经登录 GitHub 的会话，不另开一套登录。没有安装时不要用本节，改用 A。


已核实的操作顺序（每次点击前重新 `snapshotText`，不要复用过期 ref）：

1. `useOrCreateTaskSpace('kpi omp compatibility HITL')`。同一认证任务复用该 space。
2. 先用 `gh api .../jobs` 确认目标 job 已是 `waiting`，再 `openOrReuseTab` 打开  
   `https://github.com/KunoLu/sbtd-plugins/actions/runs/$RUN_ID`。
3. `snapshotText()`，找到文案为 **Review deployments** 的按钮并 `click`。
4. 再 `snapshotText()`。对话框里有环境 checkbox、**Reject**、**Approve and deploy**。
5. 勾选本次环境。只 `click` 文案为 **Approve and deploy** 的按钮；先确认它的 ref **不是** Reject。
6. 新 snapshot 含 “The deployments have been approved.”，且 `gh api .../jobs` 里该 job 变为 `in_progress`。

整轮结束后单独一条 heredoc：`completeTaskSpace('kpi omp compatibility HITL', { keep: false })`。

不要把未在 Waiting run 上执行过的一键脚本写进成功路径。ref 每次页面重绘都会变。


#### 2.1.3 C. `gh api` pending_deployments（未跑通，不是步骤）

GitHub 有 pending-deployments REST，理论上可用 reviewer 的 `gh` 批准、不点浏览器。**本闭环没有用过。** 无 ego 时的成功路径是 A（网页），不是 C。命令留到第 8.7 节，成功执行后再写。

#### 2.1.4 D. Playwright：评估结论（不是 B 的替代品）

Playwright **可以**点与 A 相同的 GitHub 控件，但 **不能**默认代替 ego-browser。

| | A 网页 | B ego-browser | Playwright 默认 |
|---|---|---|---|
| GitHub 登录 | 操作者自己的已登录浏览器 | 复用同一登录会话 | 新开干净浏览器，没有登录态 |
| 2FA / SSO | 已完成 | 已完成 | 要再登录，脚本过不了 |
| Approve vs Reject | 手点 Approve and deploy | 按按钮 **文本** 区分 ref | 同样必须按文本区分 |
| 本手册是否已成功跑通 | 是（与 B 同一套控件） | 是（2026-08-26） | 否 |

因此：

- 没有 ego-browser 时用 **A**。不要把「装 Playwright」或未跑通的 pending-deployments API 当成接入前提。
- 只有已经接到 **已登录 GitHub** 的浏览器时，Playwright 才有意义（CDP 连本机 Chrome，或带操作者 profile 的持久 `userDataDir`）。不要把 `storageState` / cookie 写进仓库、手册或日志。
- 即使接上了，仍必须走 A 的控件顺序。本手册 **不提供** Playwright 脚本。有人用已登录 Playwright 完整跑通后，写入第 8.6 节。



---

## 3. 成功路径：派发认证

### 3.1 确认派发点

必须从当前受保护 `main` 派发，不要用 feature 分支。

```bash
git fetch origin main
git rev-parse origin/main
gh api repos/KunoLu/sbtd-plugins/commits/main --jq .sha
```

两个 SHA 必须一致。下面记为 `$MAIN_SHA`。

### 3.2 派发

复用已发布 tarball、不增加新 OMP 版本时，不要填 `newRuntime`：

```bash
gh workflow run omp-compatibility-certification.yml \
  --repo KunoLu/sbtd-plugins \
  --ref main
```

为 `@kunolu/omp-sbtd@0.2.0-rc.5` 加跑精确、稳定的 `19.6.1`：

```bash
gh workflow run omp-compatibility-certification.yml \
  --repo KunoLu/sbtd-plugins \
  --ref main \
  -f newRuntime=19.6.1
```

现有 `minimum`（19.1.0）和 Registry 当时的最新稳定 19.x 仍会规划；相同版本合为一个 cell。
OMP 17.x 历史 target 对这些版本保留 `out-of-range`，不执行 profile。prerelease 不进入公开矩阵。
只读 RPC 的离线证据只适用于实测的精确宿主，新版本不能沿用：先核对该版本的目录发现和版本元数据入口，再用无凭据冷缓存重跑从启动到退出的出站与 MCP 探针。

### 3.3 记录本次派发的 run URL、ID 和 attempt

保存 §3.2 **本次** `gh workflow run` 直接返回的完整 run URL 和请求参数；URL 中 `/actions/runs/` 后的数字就是 `$CERT_RUN_ID`。同时记录 `$MAIN_SHA` 和期望的 `newRuntime`（本例 `19.6.1`；未传则记为空）。打开这条 URL，而不是工作流列表中最新的一条。

如果 CLI 没有返回链接，停止审批。请派发人从本次派发的明确回执或 GitHub UI 上能与该次派发唯一关联的运行详情提供 URL；无法唯一关联就继续暂停。禁止用 `gh run list`、最新一条或 `main` + SHA 猜测运行，同一 SHA 可以被派发多次。

```bash
gh api "repos/KunoLu/sbtd-plugins/actions/runs/$CERT_RUN_ID" \
  --jq '{id,html_url,path,head_branch,head_sha,event,run_attempt}'
```

核对 URL、ID、`path`（`.github/workflows/omp-compatibility-certification.yml`）、`event=workflow_dispatch`、`head_branch=main`、完整 `head_sha=$MAIN_SHA`，将返回的 `run_attempt` 记为 `$CERT_RUN_ATTEMPT`。从 §4.1 的**该 attempt** jobs 列表拿到已成功的 `Admit published targets and plan the matrix` 的 job ID（`$PLAN_JOB_ID`）。读取这一个已完成 job 的 `Plan minimum/latest/new-runtime cells` 步骤日志，不等待仍处于 Waiting 的整个 run 打包日志：

```bash
gh api "repos/KunoLu/sbtd-plugins/actions/jobs/$PLAN_JOB_ID/logs" \
  --allow-escape-sequences | grep -E '(^|[[:space:]])NEW_RUNTIME:'
```

审批前核对该步骤的 `NEW_RUNTIME` 等于记录值；也可查明确绑定该 run/attempt 的派发输入。拿不到日志字段或其他可核验的输入证据时暂停；不要用最终 matrix 反推输入。attempt 变动不沿用此前核对。

---

## 4. 成功路径：审批认证环境

### 4.1 等到 Waiting

成功顺序：

1. `Fail closed outside trusted main` → success  
2. `Admit published targets and plan the matrix` 和 `Generate the npm-offline-v1 lock and cache per subject digest` → success
3. `Three-profile cell certification and attestation (…)` → **Waiting**（环境 `omp-compatibility-certification`）

```bash
gh api "repos/KunoLu/sbtd-plugins/actions/runs/$CERT_RUN_ID/attempts/$CERT_RUN_ATTEMPT/jobs" \
  --jq '.jobs[] | {id,name,status,conclusion}'
```

### 4.2 审批

审批前重做 §3.3 的运行身份、完整 `main` SHA 与 `newRuntime` 核对，并确认当前 Waiting job 属于记录的 run/attempt。任何不符或不可验证都不要批准。按 **§2.1** 批准环境 `omp-compatibility-certification`（每个认证 run 一次）。有 ego-browser 用 2.1.2；没有则用 2.1.1（网页）。不要用未登录的 Playwright，也不要用未跑通的 pending-deployments API。

这是环境 HITL，不是把结果标成 `certified`。



### 4.3 等到 bot PR

审批后成功顺序：

4. Three-profile cell → success（会签 `subjects/*`）  
5. `Merge attested cells and emit the ledger update` → success，且 `ledgerChanged=true`  
6. `Open the controlled ledger bot PR` → success  

整 run `conclusion=success`。

若 collect 判定重复、没有新 entry，则没有 update 产物、不开 PR。那是「无新账本」成功，不是失败；本手册后续步骤在这种情况下停止。

---

## 5. 成功路径：核对应收 ledger PR

### 5.1 找到 PR

```bash
gh pr list --repo KunoLu/sbtd-plugins --state open \
  --json number,title,headRefName,headRefOid,url
```

成功形态：

- title：`omp-compatibility ledger update (run $CERT_RUN_ID)`
- head：`omp-compatibility/$CERT_RUN_ID`
- base：`main`
- 同仓，不是 fork

记下 `$PR_NUMBER` 和完整 40 位 `$PR_HEAD_SHA`。

### 5.2 核对作者与提交

```bash
gh pr view $PR_NUMBER --repo KunoLu/sbtd-plugins \
  --json author,commits,files,headRefOid,baseRefName
```

成功时：

- 作者是 `github-actions[bot]`
- 提交说明：`chore(compatibility): trusted ledger update from run $CERT_RUN_ID`
- 只改 `packages/omp-sbtd/validation/p0/`

### 5.3 核对应收文件

PR 必须同时有：

1. `packages/omp-sbtd/validation/p0/compatibility-ledger.v1.json`
2. 如本轮 admission 追加了 published target：`compatibility-targets.v1.json`
3. `validation/p0/evidence/<bundleSha256>.json`（attestation bundle）
4. 每个 `subjectDigests` 值对应的 **无后缀** `validation/p0/evidence/<sha256>`  
   至少包括：`pluginTarball`、`pluginManifest`、`ompArtifact`、`commandSet`、`hostEventScenarioSet`  
   某 profile 若产生了 evidence，还会有 `<digest>.json`

`ompArtifact` 经常大于 1MiB。没有无后缀 blob、只有 bundle JSON 的 PR 不能进 validate。

### 5.4 读取派生状态（不要口算）

```bash
gh api "repos/KunoLu/sbtd-plugins/contents/packages/omp-sbtd/validation/p0/compatibility-ledger.v1.json?ref=$PR_HEAD_SHA" \
  --jq .content | base64 -d | python3 -c '
import json,sys
doc=json.load(sys.stdin)
for e in doc.get("entries",[]):
    print("overall", e.get("overallOutcome"))
    print("plugin", e.get("pluginVersion"), "omp", e.get("ompVersion"))
    print("bundle", e.get("provenance",{}).get("attestationBundleLocator"))
    print("subjects", e.get("provenance",{}).get("subjectDigests"))
    for name, profile in (e.get("profiles") or {}).items():
        print(name, profile.get("outcome"), profile.get("blockedReason"), profile.get("evidenceTrust"))
'
```

第一次成功合入记录：

- `overallOutcome` = `eligible`
- Plugin `0.1.0-rc.12` × OMP `17.3.5`
- 三个 profile `outcome=blocked`，`evidenceTrust=missing`
- 不是 `certified`，也不是 `incompatible`

`eligible` 可以合入。`certified` 必须等第 8 节 Host Contract / 三 profile 全绿之后另写。

---

## 6. 成功路径：受信任 ledger-validate

### 6.1 从 `main` 派发

先按 §3.1 取得这次派发的完整 `main` SHA，另记为 `$VALIDATE_MAIN_SHA`（不要求等于认证 run 的 SHA）。必须带三个输入，缺一不可：

```bash
gh workflow run omp-compatibility-ledger-validate.yml \
  --repo KunoLu/sbtd-plugins \
  --ref main \
  -f prNumber=$PR_NUMBER \
  -f expectedHeadSha=$PR_HEAD_SHA \
  -f certificationRunId=$CERT_RUN_ID
```

`$PR_HEAD_SHA` 必须是 PR 此刻的完整 head。head 若在派发后被 force-push，validate 会 fail closed。

保存**此次**派发直接返回的完整 URL、`$VALIDATE_RUN_ID`、`$VALIDATE_MAIN_SHA`，以及实际发送的 `$PR_NUMBER`、`$PR_HEAD_SHA`、`$CERT_RUN_ID`。没有明确 URL 时按 §3.3 停审批并查证，不靠列表排序、分支或 SHA 选 run。用下方第一条命令将核验过的 `run_attempt` 记为 `$VALIDATE_RUN_ATTEMPT`，后续不以最新 attempt 代替。

### 6.1.1 两次审批都要重新核对同一 run

```bash
gh api "repos/KunoLu/sbtd-plugins/actions/runs/$VALIDATE_RUN_ID" \
  --jq '{id,html_url,path,head_branch,head_sha,event,run_attempt}'
gh pr view "$PR_NUMBER" --repo KunoLu/sbtd-plugins \
  --json number,headRefOid,headRefName,baseRefName,state,isCrossRepository,url
gh api "repos/KunoLu/sbtd-plugins/actions/runs/$VALIDATE_RUN_ID/attempts/$VALIDATE_RUN_ATTEMPT/jobs" \
  --jq '.jobs[] | {id,name,status,conclusion}'
```

- 运行的 URL、ID、attempt 必须与派发记录及待审批页面一致，且 `path=.github/workflows/omp-compatibility-ledger-validate.yml`、`event=workflow_dispatch`、`head_branch=main`、完整 `head_sha=$VALIDATE_MAIN_SHA`。attempt 变动时停止，不沿用此前核对。
- 像 §3.3 一样，以该 attempt 已成功的 `Verify bot PR identity (read-only)` 的 job ID 读取该 job 的日志。核对 `Read PR metadata through the API (never checkout the PR head)` 步骤的 `PR_NUMBER`、`EXPECTED_HEAD_SHA` 和 `Verify the trusted certification run provenance` 步骤的 `RUN_ID_INPUT`，或核对明确绑定该 run/attempt 的派发输入。这三个值必须分别等于记录的 PR 号、40 位 PR head 和本次认证 run ID。没有充分证据时停止。
- PR 此刻仍须是同仓、打开、base 为 `main`、head 分支为 `omp-compatibility/$CERT_RUN_ID`，且 PR 号和完整 head 未变。只审批下文指定的 Waiting job，不按环境名猜是 pending 还是 final。
- 每次都重取 §3.3 的认证 run 元数据，确认其当前 attempt 仍是 `$CERT_RUN_ATTEMPT`、完整 SHA 仍是 `$MAIN_SHA`。只跟踪该 attempt 的 `Open the controlled ledger bot PR` job；其创建的 PR URL 必须与上述 PR 一致。认证 run ID 是 validator 的输入，但 rerun 复用 run ID 与 SHA，两者本身不是 attempt 证据。
- 对该完整 PR head 的所有新增认证 bundle，按 §2 的精确 signer 验证真实 subject 字节（不执行 PR head 内容）。使用 `gh attestation verify --format json` 的已验证 SLSA statement：`.verificationResult.statement.predicate.runDetails.metadata.invocationId` 必须等于 `https://github.com/KunoLu/sbtd-plugins/actions/runs/$CERT_RUN_ID/attempts/$CERT_RUN_ATTEMPT`；同时以 `--signer-digest "$MAIN_SHA"` 钉住认证工作流版本。`invocationId` 只作为可信签发、确切 subject 和同 attempt job 已验明后的额外绑定，不采信未验签的 JSON 或仅凭 PR 标题。从历史账本继承的 bundle 不归本次 attempt；新增项无法核对时停止。

### 6.2 第一次环境审批（pending status）

成功顺序：

1. `Verify bot PR identity (read-only)` → success  
2. `Write pending status (Status App only)` → **Waiting**（环境 `omp-compatibility-ledger-status`）

执行 §6.1.1，确认等审批的是 `Write pending status (Status App only)`，再按 **§2.1** 批准环境 `omp-compatibility-ledger-status`。有 ego-browser 用 2.1.2；没有则用 2.1.1（网页）。


成功后 pending job 会向 `$PR_HEAD_SHA` 写 context `omp-compatibility-ledger-validate` = `pending`。


### 6.3 等待内容校验

`Validate ledger content (read-only, never executes PR head)` 必须 **success** 才允许把后续 final 当作成功发布；若它失败，按 §6.4 的失败分支处理。

该 job 会：

- 只通过 API 读 PR-head 的 ledger / catalog / evidence  
- 用 raw Contents 拉取每个新 subject（含 >1MiB）  
- 不论取 raw 内容、已暂存文件还是对应 `.json`，都先验证实际字节的 `sha256sum` 等于该账本位置声明的 digest。
- `gh attestation verify` 使用第 2 节的 `--bundle` + `--cert-identity`

不要把这个 success 说成 Plugin 已 `certified`。它只证明：**这份 ledger 更新的 attestation 与 subject 字节受信**。

### 6.4 第二次环境审批（final status）

内容校验结束后，`Write the final status (Status App only)` 会再次 Waiting，**还是**环境 `omp-compatibility-ledger-status`。

再次执行 §6.1.1，重新核对 PR 号、此刻完整 head、认证 run/attempt 和待审批 run/attempt。确认等审批的是 `Write the final status (Status App only)`，再根据校验结果处理：

- 内容校验通过且身份/证据均相符：按 **§2.1** 批准 final，预期写入 `success`。
- 内容校验明确失败、但审批身份及其证据仍可独立核实：仅为写终态 `failure` 批准 final；随后确认原 head 的 context 为 `FAILURE`，拒绝合入。批准这次环境的含义是允许 Status App 写失败，不是批准证据。
- 身份、attempt、证据或终态用途无法核实：不要批准，不手工补写状态；保留 pending/缺失状态阻止合入，交给发布负责人查明证据或重新派发。



成功时整 run `conclusion=success`，PR 上 context `omp-compatibility-ledger-validate` = `SUCCESS`。

```bash
gh run view $VALIDATE_RUN_ID --repo KunoLu/sbtd-plugins --json status,conclusion,url
gh pr view $PR_NUMBER --repo KunoLu/sbtd-plugins \
  --json mergeable,statusCheckRollup,url
```

---

## 7. 成功路径：合入 ledger

### 7.1 合入条件

同时满足才合：

- validate run success  
- status `omp-compatibility-ledger-validate` = SUCCESS  
- PR 仍指向当初的 `$PR_HEAD_SHA`  
- 发布负责人明确这是 **ledger 合入**，不是 npm 发布，也不是 `certified`

`eligible` / `partially-verified` / `certified` 都可以是合法合入（按派生规则）。第一次成功是 `eligible`。

### 7.2 合入

solo-owner 仓库在 `REVIEW_REQUIRED` 时由发布负责人 admin merge。不要 squash 掉 attestation 与 evidence 的对应关系以外的约束；当前成功记录使用 merge commit。

```bash
gh pr merge $PR_NUMBER --repo KunoLu/sbtd-plugins --merge --admin
```

合入后：

```bash
git fetch origin main
git log -1 --oneline origin/main
```

`main` 上应出现 ledger / evidence。Plugin tarball 与 version 不变。

### 7.3 被替代的旧 ledger PR

若仍有更早、缺 subject 字节、未能通过现行 validator 的 bot PR，关闭并注明被本 run 替代。不要合那些 PR。

---

## 8. 后续步骤（成功执行后再写入）

§8.1 和 §8.2 已有成功执行记录。§8.3–§8.7 仍为占位，只保留标题和写入条件；有成功 run 后再补，不把计划或失败草稿写成步骤。

### 8.1 Host Contract / Runtime Capability 完整探测 → 第一次 `certified`

写入条件：受信认证 run 里 `runtimeCapabilityProbe`、`commandSurface`、`hostEventSurface` 均为 `passed` 或允许的 `passed-with-diagnostics`，`allProfileEvidenceTrust=verified`，`assessmentProvenance=verified`，ledger-validate success，且合入后公开派生为 `certified`。

[PR #143](https://github.com/KunoLu/sbtd-plugins/pull/143) 是首次三处人工环境审批完整、零例外的 `omp-extension-v2` `certified` 闭环（审批与合入见 §8.2）。[PR #141](https://github.com/KunoLu/sbtd-plugins/pull/141) 已更早合入 `certified`，但其两次 run 无人工环境审批记录，属一次性例外。

本轮两个 cell 使用同一已发布 Registry tarball，各自绑定实际启动的 OMP `dist/cli.js`：

- **Runtime Capability：** 真实 Host 提供 `on`、`registerCommand`、`registerTool`、`zod`，证据记录 `pluginRegistered: true`、`missingRequired: []`，结果为 `passed`。
- **Command Surface：** `/sbtd help`、`/sbtd status`、`/sbtd report`、`/sbtd onboard plan` 四个命令均通过内容校验，均未调用 Agent，结果为 `passed`。
- **Host Event Surface：** 13 个必需事件全部观测到（含 `session_compact`），`handoffObserved: true`；schema、顺序、身份、绑定及隔离均通过。唯一诊断是 `OPTIONAL_EVENT_ABSENT:credential_disabled`，结果为 `passed-with-diagnostics`，不影响 `certified`。

两个 cell 都未因 `SUBJECT_STALE` 或缺少 extension 而 blocked：这个 Registry tarball 含 `package/dist/runtime/omp-extension-v2.js` 和已接入 capability probe 的 runtime index；安装后的 controller 在缺少 `on` 的探测中仍会在注册命令前拒绝，真实 Host 则成功加载该包的 extension 并注册插件。不是绕过检查，也不是换用本地 pack。

下列 locator 均相对于 `packages/omp-sbtd/`。两个 cell 的三份 profile 证据均为 `verified`，账本校验验证了受信签发与 subject 字节（满足 `allProfileEvidenceTrust=verified`、`assessmentProvenance=verified`）；[合入后的公开账本](../../../packages/omp-sbtd/validation/p0/compatibility-ledger.v1.json) 将两条记录均派生为 `certified`。

| 项目 | OMP `19.8.6` | OMP `19.1.0` |
|---|---|---|
| `runtimeCapabilityProbe`（`omp-runtime-capabilities-v1`） | `validation/p0/evidence/988527c9a5c852e072c0fb80f2862f7b67bd44a7fe67ab22a9e24628232d9737.json` | `validation/p0/evidence/45ab695cc9c2a78451517cb14f9ff4629d1a678993b356a911304707dbbb2775.json` |
| `commandSurface`（`omp-command-surface-v1`） | `validation/p0/evidence/c2f58978ce01a3471764a3eafeac1dce102b01686e16a45c242a23bf684be56b.json` | `validation/p0/evidence/6fe027d23d772e8ee4863c84b21a9437f872128670a17cb4303daf299423349c.json` |
| `hostEventSurface`（`omp-host-events-v2`） | `validation/p0/evidence/21525fc015c54eeaf4dcf2efd0ec593cb5cfc28355385857a428dbcd4aa13099.json` | `validation/p0/evidence/53b403e24cb2b5ce3801cf0441b81939716a168449b2c2958e0d7d17a88f1900.json` |
| Attestation bundle | `validation/p0/evidence/4c1af298d5daa927b7978a92679c943b9e19e976e8a6e428d292c078ce7c33a6.json` | `validation/p0/evidence/5ef8f9b3a9841ffe7b7c25cdcee978ddb8e2ce56044171e44d9d3d9a56d450c4.json` |
| `previousEntrySha256` | `null`（首条） | `9ee73759b6a69fccce690deff6d5203debb167660d1e4036dc33d862522cb1a9`（续接） |
| `certified` 的 `entrySha256` | `88a6b5ced6ee31e1a933cd1e8fde0673dbaf6a69ebf0815172d51c6ee3496392` | `b948484dea39301c3b3b0213c25774ab1233c675bb4627f656bab7618e113f06` |

**不写入** `omp-plugin-host-acceptance.md`。那份文档的第 4 节四命令是发布 Gate，不能替代本小节。

### 8.2 新的 in-range OMP 精确版本，复用已发布 tarball

写入条件：用第 3.2 节 `newRuntime=` 成功认证某个新的稳定 19.x，且只更新 ledger、不发新 Plugin。

本轮复用已发布的 `@kunolu/omp-sbtd@0.2.0-rc.5` Registry tarball，SHA-256 为 `fc7b8e7bec0fa2d1a27feedd881ffdf74019f15c428bc74534cf057583bd3fcd`，认证新的稳定 in-range 版本 OMP `19.8.6`。以下是实证；复跑须按 §3–§7 核对当次 SHA、输入和 attempt，不复用历史值。

1. 按 §3.1 核对受保护的 `main`，按 §3.2 派发认证：

   ```bash
   gh workflow run omp-compatibility-certification.yml --repo KunoLu/sbtd-plugins --ref main -f newRuntime=19.8.6
   ```

   [认证 `50752707256`，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/50752707256/attempts/1) 为 `workflow_dispatch`，`head_sha=6a19afc1db1f8d7543e37c3d933488d4989ad085`。按 §3.3–§4 核对后，KunoLu 在 GitHub 网页批准 `omp-compatibility-certification`；7/7 个作业成功。
2. 按 §5 核对生成的 [bot PR #143](https://github.com/KunoLu/sbtd-plugins/pull/143)、完整 HEAD `0980afdd7d3a0a21017fdbaf91551b1b73e8e661` 与账本、bundle 和 subject 文件。新写入 `19.8.6` 与续接 `19.1.0` 的两条记录见 §8.1。
3. 按 §6.1 从 `main` 派发校验，输入为 `prNumber=143`、`expectedHeadSha=0980afdd7d3a0a21017fdbaf91551b1b73e8e661`、`certificationRunId=50752707256`。[校验 `50754770295`，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/50754770295/attempts/1) 同为 `workflow_dispatch`，`head_sha=6a19afc1db1f8d7543e37c3d933488d4989ad085`。KunoLu 在 GitHub 网页分别为 pending 和 final 两个 job 批准 `omp-compatibility-ledger-status`。4/4 个作业成功，PR HEAD 的 `omp-compatibility-ledger-validate` 为 `SUCCESS`；本轮三处审批完整，无例外。
4. 按 §7 合入 ledger，merge commit 为 [`fcb0976534188ea173fdc2ff5b9cd0b644471d30`](https://github.com/KunoLu/sbtd-plugins/commit/fcb0976534188ea173fdc2ff5b9cd0b644471d30)。合入只更新账本及证据；未发布新包、未重发 npm、未移动 dist-tag。该 tarball 的公开 `certified` 范围是 OMP `19.1.0`、`19.6.1`、`19.7.0`、`19.8.6` 四个精确版本，不是整个 peer 范围。

#### OMP `19.8.14`（PR #147，2026-12-27）

本轮复用已发布的 `@kunolu/omp-sbtd@0.2.0-rc.5` Registry tarball，SHA-256 为 `fc7b8e7bec0fa2d1a27feedd881ffdf74019f15c428bc74534cf057583bd3fcd`，认证新的稳定 in-range 版本 OMP `19.8.14`。以下是实证；复跑须按 §3–§7 核对当次 SHA、输入和 attempt，不复用历史值。

1. 按 §3.1 核对受保护的 `main`，按 §3.2 派发认证：

   ```bash
   gh workflow run omp-compatibility-certification.yml --repo KunoLu/sbtd-plugins --ref main -f newRuntime=19.8.14
   ```

   [认证 `52064243943`，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/52064243943/attempts/1) 为 `workflow_dispatch`，`head_sha=e34fff4131020b050740ca222160289328ce2681`。按 §3.3–§4 核对后，KunoLu 在 GitHub 网页批准 `omp-compatibility-certification`；7/7 个作业成功。
2. 按 §5 核对生成的 [bot PR #147](https://github.com/KunoLu/sbtd-plugins/pull/147)、完整 HEAD `156e084528661947c749b70fef87bc3f0bb0f8c0` 与账本、bundle 和 subject 文件。新写入 `19.8.14` 与续接 `19.1.0` 的两条记录见下表。
3. 按 §6.1 从 `main` 派发校验，输入为 `prNumber=147`、`expectedHeadSha=156e084528661947c749b70fef87bc3f0bb0f8c0`、`certificationRunId=52064243943`。[校验 `52067026387`，attempt 1](https://github.com/KunoLu/sbtd-plugins/actions/runs/52067026387/attempts/1) 同为 `workflow_dispatch`，`head_sha=48e5fbe8d000573feb57cf36b1b66017f4dc6054`。KunoLu 在 GitHub 网页分别为 pending 和 final 两个 job 批准 `omp-compatibility-ledger-status`。4/4 个作业成功，PR HEAD 的 `omp-compatibility-ledger-validate` 为 `SUCCESS`；本轮三处审批完整，无例外。
4. 按 §7 合入 ledger，merge commit 为 [`884c73a2d7ef8a7c8b04a3553cb9cf3ce7f62f82`](https://github.com/KunoLu/sbtd-plugins/commit/884c73a2d7ef8a7c8b04a3553cb9cf3ce7f62f82)。合入只更新账本及证据，账本共 13 条记录；未发布新包、未重发 npm、未移动 dist-tag。该 tarball 的公开 `certified` 范围是 OMP `19.1.0`、`19.6.1`、`19.7.0`、`19.8.6`、`19.8.14` 五个精确版本，不是整个 peer 范围。

下列 locator 均相对于 `packages/omp-sbtd/`。两个 cell 的三份 profile 证据均为 `verified`；[合入后的公开账本](https://github.com/KunoLu/sbtd-plugins/blob/884c73a2d7ef8a7c8b04a3553cb9cf3ce7f62f82/packages/omp-sbtd/validation/p0/compatibility-ledger.v1.json) 将两条 `omp-extension-v2` 记录均派生为 `certified`。

| 项目 | OMP `19.8.14` | OMP `19.1.0` |
|---|---|---|
| `runtimeCapabilityProbe`（`omp-runtime-capabilities-v1`） | `validation/p0/evidence/6a4d6ee4abdb3ca4c1b005bc0c1fd0b3a088a7694c7c31b6a465f0a8f91d3541.json` | `validation/p0/evidence/e38410d126f0a7b2f1e26279358561ba1af442a97eb45d8ac80de72d58098808.json` |
| `commandSurface`（`omp-command-surface-v1`） | `validation/p0/evidence/99b7e2a06587224657158d972ad20386c9a713413a8d10751e78700d1fc62c38.json` | `validation/p0/evidence/ff1f9902d8f6ca0513f95c15ce38260be42dd2ab18bd97efeac5a12ce8390014.json` |
| `hostEventSurface`（`omp-host-events-v2`） | `validation/p0/evidence/3199618b7fbc9b5436cfbfb5edbf577f4b57d70f83d0c925e650c694737c7d9d.json` | `validation/p0/evidence/4835648d490b416f1c3be3b771640843f72efc6067b339141099bc2fe32259ac.json` |
| Attestation bundle | `validation/p0/evidence/655f7c097c7dc2f30c6286d543903da8ddd8928bf430e3fb9ee1cafade86b978.json` | `validation/p0/evidence/9cd3d2a80e340c9ce12bffeecdd479898eefa53ebd0875cdae3abbc6310017ca.json` |
| `previousEntrySha256` | `null`（首条） | `b948484dea39301c3b3b0213c25774ab1233c675bb4627f656bab7618e113f06`（续接） |
| `certified` 的 `entrySha256` | `cf7eddcafaa365ac64700f24a2b00150da5ddde608b02304d8cee7595e49dcbe` | `27f79cbffffb9c11e1d44d64b81ce530d33ba31c11b8c29dd68c32655f342e22` |

### 8.3 受信任 append-only revocation

写入条件：已有公开 `certified`（或其它当前状态）被受信 revocation successor 派生为 `revoked`，且历史 entry 仍在。

### 8.4 加宽 peer 的新 Plugin tarball（例如 rc.13）

发布、四命令、`next` tag 全部写在 [`omp-plugin-host-acceptance.md`](./omp-plugin-host-acceptance.md)。本手册只在该 tarball **已经 published** 之后，补「对新 tarball 跑第 3–7 节」的成功记录。未发布候选不要在这里写安装或 `supported`。

### 8.5 OMP 18 / out-of-range

现有 `<18` tarball 对 18 必须保持 `out-of-range`。只有加宽 peer 的新 tarball 认证通过并按 8.4 发布后，才另写一节。

### 8.6 已登录 Playwright 审批环境

写入条件：用 Playwright 接到**已登录 GitHub** 的浏览器，按 §2.1.1 的控件顺序完整批准至少一次认证环境和一次 ledger-status，且未点 Reject。把可重复脚本写入本节。未满足前不要把 Playwright 当默认替代。

### 8.7 `gh api` pending_deployments 审批环境

写入条件：用环境 reviewer 本人的 `gh`，对 Waiting run 调用 pending-deployments 列出环境 id 并以 `state=approved` 批准，且认证与 ledger-status 各至少成功一次。把命令写入本节。未满足前成功路径不得使用该 API。

---


## 9. 第一次成功执行记录（2026-08-26）

只记录最终成功闭环，供对照。以后复跑以第 3–7 节为准，不要复制过期 SHA 当输入。

| 项 | 值 |
|---|---|
| 认证 run | [`32970295741`](https://github.com/KunoLu/KPi/actions/runs/32970295741) |
| 认证时 `main` | `d5ec4e913676bfa6b2b976dd2378cbd63a790bea`（#13 subject 绑定已在） |
| 校验时 `main` | `c7ff9f54bd86fa19cbc5320fe30057435dd5ed80`（#15 raw fetch 已在） |
| 校验 run | [`32971768467`](https://github.com/KunoLu/KPi/actions/runs/32971768467) success |
| ledger PR | [#14](https://github.com/KunoLu/KPi/pull/14) head `09532391bec39bed0f38916e78d7a5b345504f8c` |
| 合入 | `3f9813a02df35150c88320ebccccad994e305641` |
| 单元 | `@kunolu/omp-sbtd@0.1.0-rc.12` × OMP `17.3.5` |
| 公开派生 | `eligible`（三 profile blocked / evidence missing） |
| 被替代未合入 | #12（缺 subject 字节） |
| 环境审批 | ego-browser 点 GitHub Review deployments → Approve and deploy（task space `kpi omp compatibility HITL`）；未使用 Playwright；未使用 pending-deployments API |
| npm | 未 pack、未 publish、未动 dist-tag |
| `certified` | 否 |

---

## 10. 操作检查清单

- [ ] `origin/main` 含第 2 节全部前置
- [ ] 从 `--ref main` 派发 `omp-compatibility-certification`
- [ ] 按 §2.1 审批 `omp-compatibility-certification`（Approve，不是 Reject；有 ego 用 2.1.2，否则网页 2.1.1）
- [ ] 认证 run success，且出现 `omp-compatibility/<runId>` bot PR
- [ ] PR 含 bundle JSON **和** 无后缀 subject blob（含可能 >1MiB 的 `ompArtifact`）
- [ ] 已读取 `overallOutcome`，未口算成 `certified`
- [ ] 从 `main` 派发 validate，三个输入与 PR head / 认证 run 一致
- [ ] 按 §2.1 审批 ledger-status 两次（pending + final）
- [ ] validate success，status context SUCCESS
- [ ] 合入后只增加 ledger/evidence，Plugin 身份不变
- [ ] 第 8 节未成功的项目仍是占位，未写成步骤

