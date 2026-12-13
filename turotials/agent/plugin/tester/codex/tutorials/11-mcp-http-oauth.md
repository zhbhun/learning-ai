# HTTP MCP 与 OAuth

[返回项目首页](../README.md)

示例插件：`mcp-http-tester`，显示名称 **Tester · HTTP OAuth**。

## 本地体验

在项目根目录启动服务，保持终端运行：

```sh
npm run build:mcp-http
npm run start:mcp-http
```

服务地址：`http://127.0.0.1:3187/mcp`。

在另一个终端安装插件：

```sh
codex plugin add mcp-http-tester@codex-plugin-tester
```

在 Codex 中连接该插件，或在终端发起 OAuth 登录：

```sh
codex mcp login http_tester
```

授权页使用演示账号 **demo**、密码 **demo123**，点击“登录并授权”。这是本地演示账号，不是 ChatGPT 账号。

授权后，在聊天中说：

```text
用 Tester · HTTP OAuth 查看我当前的登录身份。
用 Tester · HTTP OAuth 回显“HTTP OAuth 初体验”。
```

**效果**：返回演示用户、权限和令牌到期时间。点击“拒绝授权”不会完成登录。访问令牌有效期 60 秒，Codex 可以用刷新令牌自动续期。

## 插件配置

位置：[mcp.json](../plugins/mcp-http-tester/mcp.json)。HTTP 服务独立运行，插件通过 URL 连接。

```json
{
  "mcpServers": {
    "http_tester": {
      "type": "streamable-http",
      "url": "http://127.0.0.1:3187/mcp"
    }
  }
}
```

Codex 根据服务端的 `401` 和发现端点识别 OAuth，并通过 DCR 动态注册客户端。本例不需要用户配置 API Key、填写 client secret 或在 `mcp.json` 中添加鉴权字段。

## 服务端配置与效果

位置：[server.js](../plugins/mcp-http-tester/server/server.js) 和 [oauth.js](../plugins/mcp-http-tester/server/oauth.js)。

| 配置 / 端点 | 效果 |
| --- | --- |
| `requireBearerAuth`，来自 `@modelcontextprotocol/server` | 在 MCP 请求执行前校验令牌、到期时间、资源和权限 |
| `createMcpHandler`，来自 `@modelcontextprotocol/server` | 提供 Streamable HTTP MCP 服务，将已验证的身份传给工具 |
| `/.well-known/oauth-protected-resource/mcp` | 告诉 Codex 此资源使用哪个授权服务器 |
| `/.well-known/oauth-authorization-server` | 告诉 Codex 注册、授权和换取令牌的地址 |
| `/oauth/register` | 动态注册公共客户端及其本地回调地址 |
| `/oauth/authorize` | 显示演示登录授权页；同意后返回一次性授权码 |
| `/oauth/token` | 校验 PKCE 后换取令牌，或用刷新令牌续期 |
| `/oauth/revoke` | 撤销该次授权的访问令牌和刷新令牌 |
| `oauth_whoami` / `oauth_echo` | 查询授权身份 / 测试已授权的工具调用，不返回令牌 |

流程：**未登录请求 → 401 与授权发现 → 网页登录授权 → Codex 换取并保存令牌 → 携带令牌调用 MCP**。

## 数据与运行

服务端将客户端登记、授权码和令牌记录存到 `.tester-data/mcp-http/oauth.sqlite3`；授权码和令牌只保存哈希。重启服务可继续使用未过期的授权。

Codex 自己保存客户端持有的令牌，不需要你手动复制。服务仅监听 `127.0.0.1`，演示账号用于本地体验。

停止服务：在运行终端按 `Ctrl+C`。修改端口时，需要同时修改服务端口和插件 URL，再重新安装插件。

## 验证

```sh
npm run test:mcp-http
node tests/verify_codex_http_oauth.mjs
```

第一条验证授权、拒绝、PKCE、过期、刷新、撤销与重启；第二条使用隔离的 Codex 凭据目录，验证原生登录、自动保存和刷新。两者都使用临时数据，不替用户完成正式体验授权。

[MCP 鉴权规范](https://modelcontextprotocol.io/specification/latest/basic/authorization)
