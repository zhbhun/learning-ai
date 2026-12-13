# 两种插件清单格式

[返回项目首页](../README.md)

| 项目 | Agent Plugins 可移植格式 | Codex 兼容格式 |
| --- | --- | --- |
| 示例 | [agent-plugin-tester](../plugins/agent-plugin-tester) | [codex-plugin-tester](../plugins/codex-plugin-tester) |
| 清单入口 | 根目录 `plugin.json` | `.codex-plugin/plugin.json` |
| Skills | 自动发现 `skills/` | 本例声明 `skills: "./skills/"` |
| MCP 配置 | 根目录 `mcp.json` | 可通过 `mcpServers` 引用配置文件 |
| 展示信息 | `extensions.com.openai.interface` | `interface` |
| 本项目用途 | Skills、脚本资源、MCP、MCP Apps | 兼容格式演示、Hooks |

两种最小示例分别放在独立目录中。可移植格式面向支持 Agent Plugins 规范的客户端，兼容格式用于 Codex。[官方打包说明](https://developers.openai.com/plugins/build/plugins)

### Agent Plugins 可移植格式

```text
plugins/agent-plugin-tester/
├── plugin.json
└── skills/hello/SKILL.md
```

[plugin.json](../plugins/agent-plugin-tester/plugin.json) 的基本结构：

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  "name": "agent-plugin-tester",
  "version": "0.1.0",
  "description": "Agent Plugins 可移植格式的最小示例。",
  "extensions": {
    "com.openai": {
      "interface": {
        "displayName": "Tester · Agent Plugins",
        "shortDescription": "Agent Plugins 格式示例",
        "category": "Productivity",
        "capabilities": [],
        "defaultPrompt": "请做一次自我介绍。"
      }
    }
  }
}
```

### Codex 兼容格式

```text
plugins/codex-plugin-tester/
├── .codex-plugin/plugin.json
└── skills/hello/SKILL.md
```

[.codex-plugin/plugin.json](../plugins/codex-plugin-tester/.codex-plugin/plugin.json) 的基本结构：

```json
{
  "name": "codex-plugin-tester",
  "version": "0.1.0",
  "description": "Codex 兼容格式的最小示例。",
  "skills": "./skills/",
  "interface": {
    "displayName": "Tester . Codex Plugins",
    "shortDescription": "Codex 兼容格式示例",
    "category": "Productivity",
    "capabilities": [],
    "defaultPrompt": "请做一次自我介绍。"
  }
}
```

| 字段 | 作用 |
| --- | --- |
| `name` | 插件标识，决定安装标识与 Skill 调用前缀 |
| `version` | 插件版本与本地缓存版本目录 |
| `description` | 插件功能说明 |
| `displayName` | 客户端展示名，例如 `Tester · Skills` |
| `shortDescription` / `longDescription` | 插件简介与详细说明 |
| `defaultPrompt` | 插件默认提示文本 |
| `capabilities` | 展示能力标签，本项目普通示例为空数组，UI 示例使用 `Interactive` |
