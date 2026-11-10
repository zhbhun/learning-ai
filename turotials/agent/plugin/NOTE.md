# 学习笔记：Agent 插件开发（agent-plugins.org 与主流客户端）

## 偏好
- 主题主线：以 agent-plugins.org v1.0.0 开放标准为核心，系统覆盖 Codex、Claude Code、OpenCode、pi 四个客户端的插件/扩展开发配置。
- 事实基准（调研截至 2026-11-10，课程内容须如实区分支持状态，不虚构兼容性）：
  - agent-plugins.org v1.0.0 已发布（Published）；官方兼容客户端：VS Code、Cursor、GitHub Copilot、ChatGPT & Codex、Kiro、Hermes Agent、OpenClaw、Grok Bot、NanoClaw、OpenHands、Perplexity Computer。
  - Codex：官方支持 Agent Plugins——根目录 `plugin.json`（$schema 指向 `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json`）+ `.codex-plugin/plugin.json` 兼容叠加层 + `.agents/plugins/marketplace.json` 市场 + `codex plugin` CLI，且兼容读取 `.claude-plugin/marketplace.json`。
  - Claude Code：未采用 Agent Plugins（官方文档无提及）；插件走自有体系 `.claude-plugin/plugin.json` + `marketplace.json` + `/plugin` CLI；Skills 遵循 agentskills.io 标准并有专有 frontmatter 扩展；组件含 skills/commands/agents/hooks/output-styles/MCP/LSP/themes。
  - OpenCode：未原生支持 plugin.json（支持请求 issue #40993 开放中）；Skills 兼容 `.claude/skills` 与 `.agents/skills`；扩展为 JS/TS 插件（opencode.json `plugins` 数组、`.opencode/plugins/` 自动发现、`@opencode/plugin` SDK、V2 hook API）。
  - pi：未原生支持 plugin.json（社区/生态包有对接）；Skills 实现 agentskills.io 并兼容 `~/.agents/skills` 与 `.agents/skills`；扩展为 TypeScript extensions（`pi.on`、`registerTool`、`registerCommand` 等）+ packages（`pi install`）分发。
  - 规范边界：分发、安装、注册表、权限、沙箱都不在 Agent Plugins 规范内，由各客户端自定；规范只标准化 stdio 子进程的 `PLUGIN_ROOT` / `PLUGIN_DATA` 两个变量（占位符仅展开于 args/env 值/cwd）。
  - 文档地址（重要，引用时用现行地址）：Codex 文档已迁移 `learn.chatgpt.com/docs`（developers.openai.com/codex 308 重定向）；Claude Code 在 `code.claude.com/docs`；OpenCode 在 `opencode.ai/docs`（部分页面 308 到 docs.opencode.ai）；pi 在 `pi.dev/docs/latest`（仓库 earendil-works/pi，旧名 badlogic/pi-mono 迁移未经官方声明确认）。
- 范例媒介：以真实配置文件（plugin.json、mcp.json、SKILL.md、config.toml、opencode.json、hooks.json 等）为主要范例；交互 Canvas 实例只用于确实适合的课程（如清单字段校验、传输对照），不强制每课都有。
- 内容语言：正文中文；路径、命令、包名、API 标识符保留英文。资料以英文官方文档为主。

## 工作笔记
- 工作流（用户 2026-11-10 明确指示）：ROADMAP 确认与单课大纲确认均已由用户豁免；课程按 ROADMAP 顺序逐课生成，每课一个子代理、串行执行（任何时刻只有一个子代理），子代理加载 cheatsheet 技能后按 CHEATSHEET-FORMAT.md 生成。
- 工程基础已初始化并验收通过（npm + @storybook/html-vite，Storybook 10.5.6 配套版本）；stories 输入由 `.storybook/roadmap-stories.js` 依据 ROADMAP.md 链接自动派生，新增课程目录无需改配置。
- 每课完成后由主会话按 CHEATSHEET-FORMAT.md 做内容复核（骨架完整性、slug 与 ROADMAP 链接一致性、参考资料），不做构建/类型检查门禁。
- 生态快照会过时：客户端支持状态以 agent-plugins.org/compatible-clients 与各家官方文档为准，课程写作时若发现与 NOTE.md 冲突，以官方现行文档为准并在课程内标注。
