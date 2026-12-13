# MCP 工具

[返回项目首页](../README.md)

MCP 服务向 Codex 提供可调用工具，声明工具名称、参数和返回格式。Skill 可以编排这些工具。

```text
plugins/mcp-tester/
├── plugin.json
├── mcp.json
├── server/
│   ├── server.js
│   └── index.mjs
└── skills/records/SKILL.md
```

### mcp.json

[实际配置](../plugins/mcp-tester/mcp.json)，位于可移植插件的根目录：

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json",
  "mcpServers": {
    "records": {
      "type": "stdio",
      "command": "node",
      "args": ["${PLUGIN_ROOT}/server/index.mjs"],
      "env": {
        "TESTER_DATA_DIR": "/Users/zhanghuabin/Projects/learning/ai/turotials/agent/plugin/tester/codex/.tester-data"
      }
    }
  }
}
```

| 字段 | 作用 |
| --- | --- |
| `mcpServers.records` | 服务标识 |
| `type: stdio` | Codex 启动本地子进程，通过标准输入输出通信 |
| `command` / `args` | 启动程序与参数 |
| `${PLUGIN_ROOT}` | 插件安装目录 |
| `env.TESTER_DATA_DIR` | 本例持久化数据目录，换机器时需修改 |

标准输出用于 MCP 协议，日志写到标准错误。数据保存在项目 `.tester-data/records.sqlite3`，与插件缓存分离。

### 服务与工具

[服务源码](../plugins/mcp-tester/server/server.js)使用 `@modelcontextprotocol/server` 与 Zod；`registerTool()` 注册工具，`inputSchema`、`outputSchema` 声明数据结构，`serveStdio()` 启动传输。

| 工具 | 参数 | 作用 |
| --- | --- | --- |
| `tester_add_record` | `title`、`result` | 新增记录，返回 ID、内容和 UTC 时间 |
| `tester_query_records` | 可选 `record_id`、`limit`、`offset` | 按 ID 或分页查询 |

`limit` 默认 20、范围 1–50；`offset` 默认 0。指定 ID 时忽略分页参数。`annotations.readOnlyHint` 标注读写性质，实际审批由宿主策略决定。

### 构建与调用

前提：Node.js 24+、npm。本例 SDK 依赖通过 esbuild 打包为单文件，数据库使用 Node 内置的 `node:sqlite`。

```sh
npm ci
npm run build:mcp
npm run test:mcp
codex plugin add mcp-tester@codex-plugin-tester
```

```text
$mcp-tester:records 查询 ID 为 1 的实验记录。
```

新增不是幂等操作；结果不确定时先查询核对。[官方 MCP 说明](https://developers.openai.com/plugins/build/mcp-server)
