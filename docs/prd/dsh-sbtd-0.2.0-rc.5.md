# dsh-sbtd 0.2.0-rc.5 升级方案（PRD）

> 状态：已于 2026-12-15（UTC）发布，见[发布与门禁记录](../../packages/dsh-sbtd/CHANGELOG.zh.md#020-rc5---2026-12-15)。下文保留 PR 1 的历史候选计划，不代表当前发布状态。

| 项目 | 决策 |
| --- | --- |
| 插件 | `@kunolu/dsh-sbtd@0.2.0-rc.5` |
| 下游基线 | `origin/main` `52ea433bd96661f19007ba96a51bbd9460dc7e79` |
| 上游锁定 | `KunoLu/640-skills v2.3.0` / `29c001ada4f97d0bdc90dbbc6824543b325efd49` |
| 宿主范围 | `peerDependencies["@deepseek-ai/dsh"]` 与 `engines.dsh` 均保持 `>=0.2.0-rc.2 <0.4.0-0` |
| 开发宿主 | `@deepseek-ai/dsh@0.3.0-rc.2`，替代 `0.3.0-rc.1` |
| REQUIRED 宿主矩阵 | 保留 `0.2.0-rc.2`、`0.2.1-rc.2` 和 `0.3.0-rc.1`，新增 `0.3.0-rc.2`；两条 0.3 行使用 Node `^24.22.3` |

## 变更规格

1. 先跑基线包测试，再把基线 tarball 与 `@deepseek-ai/dsh@0.3.0-rc.2` 安装到独立临时单元。沿用 CI 冒烟，验证真实注册、`output.schema`、`agent/pre-step` 与计划前写入门禁。若不兼容，停止实施。
2. 先更新 T0 安装与 T4 手册同步场景。沿用白名单同步脚本，读取锁定提交的 Git blob。保持 12 个技能、19 个文件；其中恰好 10 份手册正文更新，另 9 份字节不变。重算 MANIFEST 的完整 SHA-256，并验证重复同步无差异。
3. 更新发布版本、开发宿主、锁文件和 REQUIRED 矩阵。保留插件注册接口、宿主兼容声明、Graft 退役边界与既有任务数据。双语 README 和 CHANGELOG 区分仓库候选与已发布 `0.2.0-rc.4`；安装指引仍指向已发布包。

## 验收与交付边界

- 包级 lint、typecheck、test 全绿；T0/T4 场景可追溯到既有测试，手册 pin 按 CI 口径验证。
- 候选 tarball 包含 `package/dist/index.js`，不含退役 `graft.*`；独立安装真实宿主 `0.3.0-rc.2` 后共享冒烟通过。分开记录其他宿主的实测与 CI 矩阵计划。
- 不改插件生产源码、OMP 插件、上游 checkout 或用户宿主配置。回滚时将手册、MANIFEST、CI 锁钉、包版本和锁文件成组恢复，已发布 `0.2.0-rc.4` 不受影响。
- 仅在本地进入 `checking` 并提交；不 push、开 PR、打 tag、发 Release 或执行 npm publish。发布需另行授权及当前提交的验证证据。
