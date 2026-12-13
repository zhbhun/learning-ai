# 本项目命令速查

[返回项目首页](../README.md)

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 安装锁定的开发依赖 |
| `npm run build:mcp` | 构建第四课 MCP 服务 |
| `npm run test:mcp` | 临时数据库验证 MCP 工具与持久化 |
| `npm run build:mcp-app` | 构建第六课服务与自包含 UI |
| `npm run test:mcp-app` | 临时数据验证跨聊天隔离、同聊天同步、迁移与持久化 |
| `npm run test:hooks` | 模拟事件验证 Hook 脚本 |
| `npm run test:plugins` | 通过 app-server 检查安装与组件发现，不调用模型 |
| `npm run preview:mcp-app` | 启动使用临时数据的本地 UI 协议预览 |
| `npm run build:mcp-http` | 构建 HTTP OAuth 演示服务 |
| `npm run start:mcp-http` | 启动本机 `127.0.0.1:3187` HTTP MCP 服务 |
| `npm run test:mcp-http` | 临时数据验证 OAuth 与受保护的 HTTP MCP 调用 |
| `node tests/verify_codex_http_oauth.mjs` | 隔离凭据验证原生 Codex 登录、保存、刷新与重启复用 |
