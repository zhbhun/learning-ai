# Agent 插件开发（agent-plugins.org 与主流客户端）

- [@官方@Agent Plugins 标准官网](https://agent-plugins.org)
  覆盖：v1.0.0 开放标准的规范全文、插件作者指南、客户端实现指南、兼容客户端列表与 JSON Schema 入口。适用于：全部路线节点的一手真值来源。
- [@官方@Agent Plugins 规范 v1.0.0（仓库原文）](https://github.com/agentplugins/agent-plugins-spec/blob/main/spec/1.0.0.md)
  覆盖：plugin.json、skills/、mcp.json、扩展命名空间与失败边界的完整规范性文本。适用于：清单、MCP、扩展与安全相关课程的逐条核对。
- [@官方@plugin.json Schema](https://agent-plugins.org/schemas/1.0.0/plugin.schema.json)
  覆盖：清单封闭 schema 的字段与校验规则。适用于：plugin.json、清单校验相关课程。
- [@官方@mcp.json Schema](https://agent-plugins.org/schemas/1.0.0/mcp.schema.json)
  覆盖：MCP 服务器描述的闭合变体校验（stdio / streamable-http / sse）。适用于：接入 MCP 课程。
- [@开源@agent-plugins-example 官方示例与迁移指南](https://github.com/agentplugins/agent-plugins-example)
  覆盖：可运行的标准插件目录结构与多客户端迁移示例。适用于：第一个插件、多客户端兼容课程。
- [@开源@agent-plugins-conformance 一致性测试](https://github.com/agentplugins/agent-plugins-conformance)
  覆盖：验证插件或客户端实现是否符合规范的标准测试套件。适用于：调试与一致性课程。
- [@官方@Agent Skills 规范](https://agentskills.io/specification)
  覆盖：SKILL.md frontmatter、渐进式披露与目录约定的 skill 层真值标准。适用于：编写 Skills 及各客户端 skills 课程。
- [@官方@MCP 规范](https://modelcontextprotocol.io/specification)
  覆盖：MCP 协议与传输（stdio、Streamable HTTP、SSE）语义。适用于：接入 MCP 及各客户端 MCP 课程。
- [@官方@Codex 文档](https://learn.chatgpt.com/docs)
  覆盖：Codex CLI 的 skills、plugins、MCP、config.toml、AGENTS.md 全套官方文档（developers.openai.com/codex 重定向至此）。适用于：Codex 三门课程。
- [@官方@Codex 插件打包指南](https://developers.openai.com/plugins/build/plugins)
  覆盖：Codex 采用的 Agent Plugins 布局、`.codex-plugin` 叠加与市场打包。适用于：第一个插件、Codex 插件与市场、多客户端兼容课程。
- [@开源@openai/codex 仓库](https://github.com/openai/codex)
  覆盖：CLI 源码与 releases（插件能力演进的一手记录）。适用于：Codex 课程核对实现细节。
- [@官方@Claude Code 文档](https://code.claude.com/docs/en/overview)
  覆盖：Claude Code 全套官方文档入口（skills / plugins / hooks / agents / settings / MCP）。适用于：Claude Code 四门课程。
- [@官方@Claude Code Plugins](https://code.claude.com/docs/en/plugins/overview)
  覆盖：`.claude-plugin` 清单、组件、市场与安装的官方体系。适用于：Claude Code 插件与市场课程。
- [@官方@OpenCode 文档](https://opencode.ai/docs/)
  覆盖：opencode.json 配置、JS 插件 API、agents / commands / skills 与 MCP 官方文档。适用于：OpenCode 三门课程。
- [@开源@opencode 仓库](https://github.com/anomalyco/opencode)
  覆盖：源码与 issues（含 Agent Plugins 支持请求 #40993）。适用于：OpenCode 课程与兼容状态核对。
- [@官方@pi 文档](https://pi.dev/docs/latest)
  覆盖：pi 的 extensions / skills / MCP / packages / settings 全套文档（仓库 docs 同名镜像）。适用于：pi 三门课程。
- [@开源@earendil-works/pi 仓库](https://github.com/earendil-works/pi)
  覆盖：pi 源码与 packages/coding-agent/docs 文档原文。适用于：pi 课程核对实现细节。

## 社区

- [agentplugins/agent-plugins-spec Discussions](https://github.com/agentplugins/agent-plugins-spec/discussions)
  适用于：标准演进、提案与实现问题的现实反馈。
- [Agent Plugins Discord](https://discord.gg/692jE8wsmj)
  适用于：同步协作与快速答疑。
- [OpenCode Agent Plugins 支持请求 #40993](https://github.com/anomalyco/opencode/issues/40993)
  适用于：跟踪 OpenCode 原生支持进展。

## 示例

- [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official)
  覆盖：Claude Code 官方插件市场的仓库结构与真实插件条目。适用于：Claude Code 插件与市场、分发课程。
- [openai/plugins](https://github.com/openai/plugins)
  覆盖：OpenAI 官方示例插件仓库。适用于：Codex 插件与市场、第一个插件课程。
- [pi.dev/packages](https://pi.dev/packages)
  覆盖：pi 包画廊（npm 关键词 `pi-package`），含社区 Agent Plugins 对接包。适用于：pi MCP 与 Packages、分发课程。

## 工具

- [skills-ref 校验工具](https://github.com/agentskills/agentskills)
  覆盖：Agent Skills 官方校验 CLI。适用于：编写 Skills、调试课程中校验 SKILL.md。

## 资源

- [agent-plugins.org/llms.txt](https://agent-plugins.org/llms.txt)
  覆盖：标准站的 LLM 友好全站索引（含各页 `.md` 版本入口）。适用于：课程写作时快速定位规范原文页。
