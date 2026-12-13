import { createServer } from "node:http";
import { mkdirSync } from "node:fs";
import { once } from "node:events";
import { McpServer, createMcpHandler, requireBearerAuth, OAuthError } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { createOAuth } from "./oauth.js";

const VERSION = "0.1.2";
const result = structuredContent => ({ content: [{ type: "text", text: JSON.stringify(structuredContent) }], structuredContent });

export async function startHttpTester({ dataDir, port = 3187, accessTtl = 60, now = Date.now, log = console.error } = {}) {
  if (!dataDir) throw new Error("需要指定 HTTP OAuth 演示数据目录。");
  mkdirSync(dataDir, { recursive: true });
  let dispatch;
  const server = createServer(async (incoming, outgoing) => {
    const controller = new AbortController();
    outgoing.on("close", () => controller.abort());
    try {
      const base = `http://127.0.0.1:${server.address().port}`;
      if (incoming.headers.host !== new URL(base).host || (incoming.headers.origin && incoming.headers.origin !== base)) {
        log("HTTP request rejected:", incoming.method, "host:", incoming.headers.host, "origin:", incoming.headers.origin);
        outgoing.writeHead(403, { "content-type": "text/plain; charset=utf-8" }); outgoing.end("仅允许本机同源访问。"); return;
      }
      let body;
      if (!["GET", "HEAD"].includes(incoming.method)) {
        const chunks = []; let size = 0;
        for await (const chunk of incoming) {
          size += chunk.length;
          if (size > 65536) { outgoing.writeHead(413); outgoing.end("请求过大。"); return; }
          chunks.push(chunk);
        }
        body = Buffer.concat(chunks);
      }
      const headers = new Headers();
      for (const [name, value] of Object.entries(incoming.headers)) if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
      const request = new Request(new URL(incoming.url, base), { method: incoming.method, headers, body, signal: controller.signal });
      let response;
      try { response = await dispatch(request); }
      catch (error) {
        response = error instanceof OAuthError
          ? Response.json({ error: error.code, error_description: error.message }, { status: 400 })
          : Response.json({ error: "server_error", error_description: "本地示例服务处理失败。" }, { status: 500 });
        if (!(error instanceof OAuthError)) log("HTTP MCP error:", error.message);
      }
      outgoing.writeHead(response.status, { ...Object.fromEntries(response.headers), "cache-control": "no-store",
        // no-referrer makes browsers send Origin: null on HTML form POSTs.
        // same-origin preserves the form's Origin and omits cross-origin referrers.
        "referrer-policy": "same-origin", "x-content-type-options": "nosniff" });
      if (response.body) for await (const chunk of response.body) if (!outgoing.write(chunk)) await once(outgoing, "drain");
      outgoing.end();
    } catch (error) {
      if (!controller.signal.aborted) log("HTTP connection error:", error.message);
      if (!outgoing.headersSent) outgoing.writeHead(400);
      outgoing.end();
    }
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(port, "127.0.0.1", resolve); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const oauth = createOAuth({ base, dataDir, accessTtl, now });
  const gate = requireBearerAuth({ verifier: oauth, requiredScopes: ["demo:read"],
    expectedResource: new URL(oauth.resource), resourceMetadataUrl: `${base}/.well-known/oauth-protected-resource/mcp` });
  const handler = createMcpHandler(({ authInfo }) => {
    const mcp = new McpServer({ name: "mcp-http-tester", version: VERSION });
    const annotations = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
    const identity = () => ({ user_id: authInfo.extra.userId, display_name: authInfo.extra.displayName,
      client_id: authInfo.clientId, scopes: authInfo.scopes, expires_at: new Date(authInfo.expiresAt * 1000).toISOString() });
    mcp.registerTool("oauth_whoami", {
      title: "查看 OAuth 登录身份", description: "读取 HTTP MCP 令牌对应的演示账号、授权范围和到期时间，不返回访问令牌或刷新令牌。",
      inputSchema: z.strictObject({}), annotations,
    }, async () => { log("MCP 已授权调用：oauth_whoami"); return result(identity()); });
    mcp.registerTool("oauth_echo", {
      title: "测试已授权的 HTTP 调用", description: "通过已授权的 HTTP MCP 服务回显一段文本，返回账号信息以验证令牌已被校验。",
      inputSchema: z.strictObject({ message: z.string().trim().min(1).max(200) }), annotations,
    }, async ({ message }) => { log("MCP 已授权调用：oauth_echo"); return result({ message, ...identity() }); });
    return mcp;
  });
  dispatch = async request => {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") return Response.json({ ok: true, name: "mcp-http-tester", version: VERSION });
    if (request.method === "GET" && ["/.well-known/oauth-protected-resource/mcp", "/.well-known/oauth-protected-resource"].includes(url.pathname)) return Response.json({ resource: oauth.resource,
      authorization_servers: [base], scopes_supported: ["demo:read"], bearer_methods_supported: ["header"], resource_name: "Tester · HTTP OAuth" });
    if (request.method === "GET" && url.pathname === "/.well-known/oauth-authorization-server") return Response.json(oauth.metadata);
    if (request.method === "POST" && url.pathname === "/oauth/register") return oauth.register(await request.json());
    if (request.method === "GET" && url.pathname === "/oauth/authorize") return oauth.authorization(url.searchParams);
    if (request.method === "POST" && url.pathname === "/oauth/authorize") {
      const response = oauth.authorize(new URLSearchParams(await request.text()));
      if (response.status === 302) log("OAuth：用户已选择授权或拒绝，正在返回客户端。");
      return response;
    }
    if (request.method === "POST" && url.pathname === "/oauth/token") {
      const params = new URLSearchParams(await request.text());
      const response = oauth.token(params);
      log(params.get("grant_type") === "refresh_token" ? "OAuth：已刷新并轮换令牌。" : "OAuth：已通过 PKCE 校验，签发令牌。");
      return response;
    }
    if (request.method === "POST" && url.pathname === "/oauth/revoke") return oauth.revoke(new URLSearchParams(await request.text()));
    if (url.pathname === "/mcp") {
      const auth = await gate(request);
      if (auth instanceof Response) return auth;
      return handler.fetch(request, { authInfo: auth });
    }
    return new Response("请在 Codex 中连接此 MCP 服务并发起 OAuth 登录。", { status: url.pathname === "/" ? 200 : 404 });
  };
  return { base, resource: oauth.resource, async close() {
    await handler.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    oauth.close();
  } };
}
