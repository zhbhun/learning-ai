# 安装、更新与管理

[返回项目首页](../README.md)

本项目的市场名为 `codex-plugin-tester`，安装标识为 `<插件名>@codex-plugin-tester`。

```sh
codex plugin marketplace add .
codex plugin add agent-plugin-tester@codex-plugin-tester
codex plugin list --marketplace codex-plugin-tester --json
```

| 操作 | 命令或入口 |
| --- | --- |
| 注册本地市场 | `codex plugin marketplace add .` |
| 查看市场 | `codex plugin marketplace list` |
| 查看已安装插件 | `codex plugin list --marketplace codex-plugin-tester --json` |
| 包含未安装插件 | 在上述 list 命令后加 `--available` |
| 安装或刷新某个插件 | `codex plugin add <插件名>@codex-plugin-tester` |
| 卸载某个插件 | `codex plugin remove <插件名>@codex-plugin-tester` |
| 移除市场注册 | `codex plugin marketplace remove codex-plugin-tester` |
| 查看命令帮助 | `codex plugin --help` |
| 查看、审阅与信任 Hook | Codex CLI 交互会话中的 `/hooks` |

修改源码后，只重新安装对应插件，再在新聊天验证。客户端没有刷新时重启客户端。MCP 源码与 UI 源码需要先构建再安装。

安装缓存：

```text
~/.codex/plugins/cache/codex-plugin-tester/<插件名>/<版本>/
```

源码目录和安装缓存是两份文件；验证时检查实际加载的路径。本机 CLI 0.169.0 已验证同版本重装会刷新缓存。`marketplace upgrade` 用于刷新 Git 市场快照，本地源码更新使用 `plugin add`。

Todo 插件配置了安装后引导。在 `plugin.json` 的 `extensions.com.openai` 下添加 `onboardingSkill`，与现有的 `interface` 并列：

```json
"onboardingSkill": "./skills/setup/SKILL.md"
```

该路径相对插件根目录，指向打包的 [setup 技能](../plugins/mcp-app-tester/skills/setup/SKILL.md)。用户主动运行宿主提供的 Setup／开始使用入口后，宿主调用此技能；在聊天中安装时可使用当前聊天，否则在新聊天运行。它属于插件的使用引导入口。示例技能声明 `disable-model-invocation: true`，供用户显式运行，也可输入 `$mcp-app-tester:setup` 试用。

本例引导介绍共享任务、聊天草稿、卡片单选和常用入口，然后只读打开 Todo；保留已有数据和偏好，示例新增命令留给用户后续尝试。实际入口名称和显示位置由客户端决定。[安装后引导规范](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md#plugin-onboarding)
