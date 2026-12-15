Feature: DSH T0 stub 可安装
  用户需要把 @kunolu/dsh-sbtd 作为 T0 stub 装到 DSH 0.2.0-rc.2，
  加载时只打日志并注册非空中文 sbtd section，不写用户磁盘。

  Scenario: 插件加载时打印 T0 stub 日志并注册非空中文 sbtd section
    Given T0 stub 插件已被宿主加载
    When 宿主调用 apply
    Then 终端出现 "[dsh-sbtd] plugin loaded (T0 stub)"
    And 系统提示注册名为 "sbtd"、顺序为 50、正文为非空中文短规则的 section
    And 插件不写入 AGENTS.md 或用户磁盘

  Scenario: README 钉 0.2.0-rc.2 下限、0.3.0-rc.2 开发宿主并给出精确安装命令
    Given 用户分别打开 packages/dsh-sbtd 的 README.md 与 README.zh.md
    Then 文档说明 @deepseek-ai/dsh@0.2.0-rc.2 与 @deepseek-ai/dsh@0.3.0-rc.2
    And 文档给出 dsh plugin --profile web add @kunolu/dsh-sbtd@0.2.0-rc.5
    And 文档不出现裸包名安装或本地路径安装
    And 文档不出现 0.1.0-rc.7 或 0.1.2-alpha

  Scenario: 双语 README 区分发布产物核验与历史发布
    Given 用户要核验 0.2.0-rc.5 的发布产物
    When 用户查看任一语言 README 的发布章节
    Then 文档链接到 0.2.0-rc.5 的 npm 版本页与 GitHub Pre-release 页面
    And 文档不将已合入的提交或 PR CI 当作发布证明
    And 0.2.0-rc.4 的发布日期记录在历史发布中

  Scenario: 双语 README 顶部提供直接语言切换与 rc.5 发布核验入口且章节数量一致
    Given 用户分别打开 packages/dsh-sbtd 的 README.md 与 README.zh.md
    Then 两份文档顶部均直接链接到 ./README.md 与 ./README.zh.md
    And 顶部 GitHub 链接指向 dsh-sbtd-v0.2.0-rc.5 的 Pre-release 页面，而非历史版本 README 快照
    And 英文与中文文档的二级标题数量相同，三级标题数量也相同

  Scenario: 0.2.0-rc.5 可打包且标记为 dsh-plugin
    Given 用户检查 packages/dsh-sbtd 的 package.json
    Then private 为 false、version 为 0.2.0-rc.5
    And keywords 包含 dsh-plugin

  @todo
  # blocked: this environment has no dsh CLI
  Scenario: 用本机 dsh CLI 把 stub 装进 web profile
    Given 本机已安装 @deepseek-ai/dsh@0.2.0-rc.2
    When 用户执行 dsh plugin --profile web add @kunolu/dsh-sbtd@0.2.0-rc.5
    Then dump-config 能看到 id: sbtd
