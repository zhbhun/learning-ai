# Hooks

[返回项目首页](../README.md)

Hook 在宿主事件发生时自动执行脚本。本项目监听 `Stop`，在回复结束后向 `.tester-data/hooks.jsonl` 追加事件日志。

```text
plugins/hook-tester/
├── .codex-plugin/plugin.json
├── skills/hello/SKILL.md
└── hooks/
    ├── hooks.json
    └── log-stop.mjs
```

[兼容清单](../plugins/hook-tester/.codex-plugin/plugin.json)中声明：

```json
{
  "hooks": "./hooks/hooks.json"
}
```

[hooks.json](../plugins/hook-tester/hooks/hooks.json)的事件与处理器结构：

```json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"${PLUGIN_ROOT}/hooks/log-stop.mjs\" \"/Users/zhanghuabin/Projects/learning/ai/turotials/agent/plugin/tester/codex\"",
            "timeout": 5
          }
        ]
      }
    ]
  }
}
```

| 内容 | 作用 |
| --- | --- |
| `Stop` | 回复结束事件 |
| 内层 `hooks` | 匹配事件时执行的处理器列表 |
| `type: command` | 执行命令处理器 |
| `command` | 脚本命令，本例额外传入项目根目录 |
| `timeout` | 超时秒数 |
| stdin | 宿主传来的事件 JSON，如 `hook_event_name`、`session_id`、`turn_id`、`cwd` |
| stdout | 本例返回 `{}`，不要求模型继续回复 |

安装并审阅、信任 Hook 后，发送普通消息即可触发，无需调用 Skill。CLI 的 `/hooks` 用于查看来源和信任状态。[官方事件与信任说明](https://learn.chatgpt.com/docs/hooks)

本机 Codex 0.169.0 的 Agent Plugins 加载分支跳过插件 Hook，因此本示例单独使用 Codex 兼容格式；项目没有另建 `.codex/hooks.json`。对应版本的[加载代码](https://github.com/openai/codex/blob/rust-v0.169.0/codex-rs/core-plugins/src/loader.rs#L929)明确区分了这两种格式。
