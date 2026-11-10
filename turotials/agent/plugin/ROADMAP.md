# Agent 插件开发（agent-plugins.org 与主流客户端）

- 1. 标准与全景
  - [1.1 生态全景](cheatsheets/agent-plugin-ecosystem/README.mdx)
    认识客户端私有插件格式的碎片化问题，agent-plugins.org 标准的范围与边界，以及各客户端的支持现状。
  - [1.2 plugin.json](cheatsheets/plugin-manifest/README.mdx)
    掌握清单的封闭 schema：必填字段、可选字段、校验规则与失败边界。
  - [1.3 第一个插件](cheatsheets/first-plugin/README.mdx)
    从零组装最小可移植插件目录，在 Codex 中加载并验证。

- 2. 可移植核心构件
  - [2.1 编写 Skills](cheatsheets/writing-skills/README.mdx)
    按 Agent Skills 规范编写 SKILL.md：frontmatter 字段、渐进式披露与 scripts/references/assets 目录约定。
  - [2.2 接入 MCP](cheatsheets/mcp-servers/README.mdx)
    用 mcp.json 声明 stdio、streamable-http 与 sse 服务器，理解 PLUGIN_ROOT / PLUGIN_DATA 与失败边界。
  - [2.3 客户端扩展](cheatsheets/client-extensions/README.mdx)
    用反向域名命名空间承载客户端专有扩展：extensions 字段与同名目录两种机制。

- 3. Codex 客户端
  - [3.1 Codex Skills](cheatsheets/codex-skills/README.mdx)
    Codex 的技能发现路径（.agents/skills）、$skill 调用与 skills.config 开关。
  - [3.2 Codex 插件与市场](cheatsheets/codex-plugins/README.mdx)
    .codex-plugin 叠加层、marketplace.json 条目与 codex plugin 命令族。
  - [3.3 Codex 配置与 MCP](cheatsheets/codex-config-mcp/README.mdx)
    config.toml 的 [mcp_servers] 配置、审批模式与沙箱中与插件相关的部分。

- 4. Claude Code 客户端
  - [4.1 Claude Code Skills](cheatsheets/claude-skills/README.mdx)
    .claude/skills 各层级路径、专有 frontmatter 扩展与模型/用户两种触发机制。
  - [4.2 Claude Code 插件与市场](cheatsheets/claude-plugins/README.mdx)
    .claude-plugin/plugin.json 组件清单、marketplace.json 与 /plugin 安装体系。
  - [4.3 Hooks 与子代理](cheatsheets/claude-hooks-subagents/README.mdx)
    hooks.json 事件与退出码协议、.claude/agents 子代理定义。
  - [4.4 MCP 与 settings](cheatsheets/claude-mcp-settings/README.mdx)
    .mcp.json 三作用域、claude mcp 命令与 settings.json 权限配置。

- 5. OpenCode 客户端
  - [5.1 OpenCode 配置与 MCP](cheatsheets/opencode-config-mcp/README.mdx)
    opencode.json 结构、配置优先级与 local/remote MCP 服务器配置。
  - [5.2 Agents 与 Commands](cheatsheets/opencode-agents-commands/README.mdx)
    用 Markdown frontmatter 定义 agent 与自定义命令，理解 mode 与 permissions。
  - [5.3 JavaScript 插件](cheatsheets/opencode-plugins/README.mdx)
    插件声明方式、V2 hook API（tool/session/permission 域）与自定义工具注册。

- 6. pi 客户端
  - [6.1 pi 配置与 Skills](cheatsheets/pi-config-skills/README.mdx)
    ~/.pi/agent 目录结构、settings.json 与 .agents/skills 兼容路径。
  - [6.2 pi Extensions](cheatsheets/pi-extensions/README.mdx)
    TypeScript 扩展的加载位置、pi.on 事件与 registerTool/registerCommand 注册。
  - [6.3 pi MCP 与 Packages](cheatsheets/pi-mcp-packages/README.mdx)
    mcp.json 服务器配置与 pi install 包分发机制。

- 7. 工程化进阶
  - [7.1 多客户端兼容](cheatsheets/multi-client-portability/README.mdx)
    一份 skills 多端复用的路径映射、各客户端清单格式对照与迁移策略。
  - [7.2 调试与一致性](cheatsheets/debugging-conformance/README.mdx)
    各客户端本地调试命令与 agent-plugins-conformance 一致性测试。
  - [7.3 分发与版本](cheatsheets/distribution-versioning/README.mdx)
    市场、npm、git 等分发渠道与 SemVer 版本管理。
  - [7.4 安全与权限](cheatsheets/security-permissions/README.mdx)
    headers 密钥红线、路径越界防护、审批与沙箱配置。
