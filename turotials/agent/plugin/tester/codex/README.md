# Codex 插件开发速查手册

以本项目的独立示例说明常用目录、配置字段和调用方式。命令均在项目根目录执行。

每个示例插件独立维护；配置、命令与调用方式按章节收录在 [`tutorials/`](tutorials/)。

## 教程目录

| 章节 | 内容 | 说明 |
| --- | --- | --- |
| 01 | [安装、更新与管理](tutorials/01-installation.md) | 市场注册、安装刷新、卸载与安装后引导 |
| 02 | [两种插件清单格式](tutorials/02-plugin-manifests.md) | Agent Plugins 可移植格式与 Codex 兼容格式 |
| 03 | [本地市场清单](tutorials/03-marketplace.md) | 市场配置、插件来源与安装标识 |
| 04 | [Skills](tutorials/04-skills.md) | 技能定义、展示配置与调用策略 |
| 05 | [脚本与资源](tutorials/05-scripts-and-resources.md) | 脚本、参考规则与输出模板 |
| 06 | [MCP 工具](tutorials/06-mcp-tools.md) | 服务配置、工具注册、构建与调用 |
| 07 | [Hooks](tutorials/07-hooks.md) | 事件处理、日志、审阅与信任 |
| 08 | [MCP Apps UI](tutorials/08-mcp-apps-ui.md) | Todo 应用、原生表单、设置、引用与前端交互 |
| 09 | [本项目命令速查](tutorials/09-commands.md) | 依赖安装、构建、验证与本地预览命令 |
| 10 | [示例插件与调用](tutorials/10-examples.md) | 插件目录、调用示例与预览入口 |
| 11 | [HTTP MCP 与 OAuth](tutorials/11-mcp-http-oauth.md) | 本地 HTTP 服务、登录授权、令牌保存与刷新 |

独立示例位于 [`plugins/`](plugins/)，构建脚本位于 [`scripts/`](scripts/)，验证脚本位于 [`tests/`](tests/)。
