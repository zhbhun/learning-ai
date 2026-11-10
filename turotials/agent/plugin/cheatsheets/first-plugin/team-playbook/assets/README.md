# assets 目录

本目录是可选组件 `mcp.json` 的示例数据：其中的 stdio 服务器声明把 `${PLUGIN_ROOT}/assets`
暴露为文件系统访问根（`@modelcontextprotocol/server-filesystem`）。

删除 `mcp.json`（或整个本目录）不影响插件的其余部分——Agent Plugins 规范规定，
固定组件位置缺席不是错误。
