# 示例插件与调用

[返回项目首页](../README.md)

| 内容 | 插件目录 | 调用示例 |
| --- | --- | --- |
| Agent Plugins 可移植格式 | [agent-plugin-tester](../plugins/agent-plugin-tester) | `$agent-plugin-tester:hello 请做一次自我介绍。` |
| Codex 兼容格式 | [codex-plugin-tester](../plugins/codex-plugin-tester) | `$codex-plugin-tester:hello 请做一次自我介绍。` |
| Skill 指令与调用策略 | [skill-tester](../plugins/skill-tester) | `$skill-tester:report 帮我整理一份实验报告。` |
| 脚本、规则与模板 | [skill-resource-tester](../plugins/skill-resource-tester) | `$skill-resource-tester:stats 统计 [10,20,30]。` |
| MCP 新增与查询 | [mcp-tester](../plugins/mcp-tester) | `$mcp-tester:records 查询 ID 为 1 的实验记录。` |
| 回复结束自动执行 | [hook-tester](../plugins/hook-tester) | 审阅并信任后发送普通消息，查看 `.tester-data/hooks.jsonl` |
| MCP Apps Todo、表单与 agent 同步 | [mcp-app-tester](../plugins/mcp-app-tester) | `$mcp-app-tester:todo 打开 Todo 应用。` |
| HTTP MCP 与 OAuth 登录授权 | [mcp-http-tester](../plugins/mcp-http-tester) | 启动服务并授权后说“用 Tester · HTTP OAuth 查看当前登录身份”。 |

独立示例位于 `plugins/`，构建脚本位于 `scripts/`，可重复运行的验证脚本位于 `tests/`。验证结果输出到终端，临时测试数据运行后清理。

本地 UI 协议预览可运行 `npm run preview:mcp-app`，打开命令输出的本地地址。预览使用临时数据库和测试宿主；实际客户端的卡片显示仍通过插件调用体验。
