# 本地市场清单

[返回项目首页](../README.md)

位置：[.agents/plugins/marketplace.json](../.agents/plugins/marketplace.json)。一个市场可以收录多个插件，下面展示其中两个：

```json
{
  "name": "codex-plugin-tester",
  "plugins": [
    {
      "name": "agent-plugin-tester",
      "source": { "source": "local", "path": "./plugins/agent-plugin-tester" },
      "policy": { "installation": "AVAILABLE", "authentication": "ON_INSTALL" },
      "category": "Productivity"
    },
    {
      "name": "codex-plugin-tester",
      "source": { "source": "local", "path": "./plugins/codex-plugin-tester" },
      "policy": { "installation": "AVAILABLE", "authentication": "ON_INSTALL" },
      "category": "Productivity"
    }
  ]
}
```

`source.path` 相对项目根目录解析。完整安装标识使用“插件名@市场名”，因此第二个示例的安装命令是：

```sh
codex plugin add codex-plugin-tester@codex-plugin-tester
```
