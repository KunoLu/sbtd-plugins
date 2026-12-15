Feature: DSH T0 stub 可安装
  用户需要把 @kunolu/dsh-sbtd 作为 T0 stub 装到 DSH 0.2.0-rc.2，
  加载时只打日志并注册非空中文 sbtd section，不写用户磁盘。

  Scenario: 插件加载时打印 T0 stub 日志并注册非空中文 sbtd section
    Given T0 stub 插件已被宿主加载
    When 宿主调用 apply
    Then 终端出现 "[dsh-sbtd] plugin loaded (T0 stub)"
    And 系统提示注册名为 "sbtd"、顺序为 50、正文为非空中文短规则的 section
    And 插件不写入 AGENTS.md 或用户磁盘

  Scenario: README 钉 0.2.0-rc.2 下限、0.3.0-rc.1 开发宿主并说明 @next 安装命令
    Given 用户分别打开 packages/dsh-sbtd 的 README.md 与 README.zh.md
    Then 文档说明 @deepseek-ai/dsh@0.2.0-rc.2 与 @deepseek-ai/dsh@0.3.0-rc.1
    And 文档给出 dsh plugin --profile web add @kunolu/dsh-sbtd@next
    And 文档不出现裸包名安装或本地路径安装
    And 文档不出现 0.1.0-rc.7 或 0.1.2-alpha

  Scenario: 发布状态校验：当前版本已发布态通过
    Given 当前插件版本 0.2.0-rc.4 已于 2026-12-15 发布
    When 用户查看英文与中文 README 的当前版本状态
    Then 准确的已发布状态与发布日期通过校验
    And 安装指引仍使用 dist-tag next

  Scenario: 发布状态校验：当前版本残留准备态、缺日期或冲突状态被拒绝
    Given 当前插件版本 0.2.0-rc.4 已于 2026-12-15 发布
    When 当前版本被写为准备中、未发布、缺少日期或同时声明准备中与已发布
    Then 当前版本状态校验失败

  Scenario: 发布状态校验：旧版发布史不误伤
    Given 当前 0.2.0-rc.4 状态为已于 2026-12-15 发布
    And 文档保留 0.2.0-rc.3 与 0.2.0-rc.2 的已发布历史
    Then 当前版本状态校验通过
    And 历史发布声明不被当作当前版本状态

  Scenario: 双语 README 顶部提供直接语言切换、标注 release tag 快照且章节数量一致
    Given 用户分别打开 packages/dsh-sbtd 的 README.md 与 README.zh.md
    Then 两份文档顶部均直接链接到 ./README.md 与 ./README.zh.md
    And 两份文档顶部均保留标注为发布时快照的 https://github.com/KunoLu/sbtd-plugins/blob/dsh-sbtd-v0.2.0-rc.4/packages/dsh-sbtd/README.md 链接
    And 两份文档顶部均保留标注为发布时快照的 https://github.com/KunoLu/sbtd-plugins/blob/dsh-sbtd-v0.2.0-rc.4/packages/dsh-sbtd/README.zh.md 链接
    And 英文与中文文档的二级标题数量相同，三级标题数量也相同

  Scenario: 0.2.0-rc.4 包可发布且标记为 dsh-plugin
    Given 用户检查 packages/dsh-sbtd 的 package.json
    Then private 为 false、version 为 0.2.0-rc.4
    And keywords 包含 dsh-plugin

  @todo
  # blocked: this environment has no dsh CLI
  Scenario: 用本机 dsh CLI 把 stub 装进 web profile
    Given 本机已安装 @deepseek-ai/dsh@0.2.0-rc.2
    When 用户执行 dsh plugin --profile web add @kunolu/dsh-sbtd@next
    Then dump-config 能看到 id: sbtd
