import { createServer } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport, getDefaultEnvironment } from "@modelcontextprotocol/client/stdio";
import { build } from "esbuild";

const root = resolve(import.meta.dirname, "..");
const data = await mkdtemp(join(tmpdir(), "mcp-app-browser-"));
const client = new Client({ name: "mcp-app-browser-test", version: "1.0.0" });
await client.connect(new StdioClientTransport({ command: process.execPath,
  args: [join(root, "plugins/mcp-app-tester/server/index.mjs")],
  env: { ...getDefaultEnvironment(), TESTER_DATA_DIR: data } }));
const widget = (await client.readResource({ uri: "ui://mcp-app-tester/todo.html" })).contents[0].text;
const host = (await build({ entryPoints: [join(root, "tests/mcp-app-host.js")],
  bundle: true, write: false, platform: "browser", format: "esm", target: "es2022" })).outputFiles[0].text;
const calls = [];
const messages = [];
let rejectNextMessage = false;
const contextUpdates = {};
const rejectContext = new Set();
const allowed = ["read_todo_settings", "update_todo_settings", "read_todo_state", "update_todo_draft", "submit_todo_draft", "update_todo", "delete_todo"];
const server = createServer(async (req, res) => {
  res.setHeader("cache-control", "no-store");
  try {
    const url = new URL(req.url, "http://127.0.0.1");
    const path = url.pathname;
    const chat = url.searchParams.get("chat") ?? "preview-a";
    if (!["preview-a", "preview-b"].includes(chat)) throw new Error("Unexpected test chat");
    if (path === "/widget") { res.setHeader("content-type", "text/html; charset=utf-8"); return res.end(widget); }
    if (path === "/host.js") { res.setHeader("content-type", "text/javascript"); return res.end(host); }
    if (path === "/initial") {
      res.setHeader("content-type", "application/json");
      return res.end(JSON.stringify(await client.callTool({ name: "open_todo_app", arguments: {}, _meta: { threadId: chat } })));
    }
    if (["/call", "/fixture/agent"].includes(path) && req.method === "POST") {
      let text = ""; for await (const chunk of req) text += chunk;
      const params = JSON.parse(text);
      if (!allowed.includes(params.name)) throw new Error("Unexpected UI tool");
      calls.push(params.name);
      res.setHeader("content-type", "application/json");
      return res.end(JSON.stringify(await client.callTool({ ...params, _meta: { threadId: chat } })));
    }
    if (path === "/context" && req.method === "POST") {
      let body = ""; for await (const chunk of req) body += chunk;
      res.setHeader("content-type", "application/json");
      if (rejectContext.delete(chat)) { res.statusCode = 500; return res.end('{"error":"Test host rejected context"}'); }
      (contextUpdates[chat] ??= []).push(JSON.parse(body));
      return res.end("{}");
    }
    if (path === "/fixture/reject-next-context" && req.method === "POST") {
      rejectContext.add(chat); return res.end("ok");
    }
    if (path === "/message" && req.method === "POST") {
      let text = ""; for await (const chunk of req) text += chunk;
      const message = JSON.parse(text);
      res.setHeader("content-type", "application/json");
      if (rejectNextMessage) { rejectNextMessage = false; return res.end('{"isError":true}'); }
      messages.push(message);
      return res.end('{"isError":false}');
    }
    if (path === "/fixture/reject-next-message" && req.method === "POST") {
      rejectNextMessage = true; return res.end("ok");
    }
    if (path === "/evidence") {
      res.setHeader("content-type", "application/json");
      return res.end(JSON.stringify({ test_host: "local AppBridge harness, not Codex; agent operations use real MCP calls, no model runs", temporary_database: true, button_tool_calls: calls, message_count: messages.length, context_updates: contextUpdates[chat] ?? [] }));
    }
    if (path !== "/") { res.statusCode = 404; return res.end(); }
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end('<!doctype html><meta charset="utf-8"><title>MCP App 本地协议验证</title><style>body{font:14px system-ui;background:#eef1f3;margin:24px}iframe{display:block;border:1px solid #ddd;border-radius:14px;width:min(860px,100%);height:780px;background:white}body[data-display-mode=fullscreen] iframe{width:100%;height:calc(100vh - 100px)}p{color:#65717e}pre{max-width:860px;white-space:pre-wrap;overflow-wrap:anywhere}</style><p>本地协议测试宿主（不运行模型） · <span id="chat"></span> · <span id="connection">连接中</span> · 按钮调用数：<span id="calls">0</span></p><p><button id="toggle-display">测试展开模式</button>（本地宿主模拟显示模式切换）</p><p><input id="deep-link-path" aria-label="测试深链接路径" placeholder="/tasks/任务ID"><button id="test-deep-link">测试深链接通知</button>（本地宿主模拟 host-context-changed）</p><iframe id="widget" title="Todo 应用"></iframe><p>收到的模型上下文（<span id="context-calls">0</span> 次更新）：</p><pre id="model-context">尚未关联</pre><p>收到的聊天消息：</p><pre id="message">尚未发送</pre><script type="module" src="/host.js"></script>');
  } catch (error) {
    res.statusCode = 500; res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ error: error.message }));
  }
});
server.listen(0, "127.0.0.1", () => {
  console.log(`http://127.0.0.1:${server.address().port}`);
  console.log(`Temporary test data: ${data}`);
});
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  server.close(); await client.close(); await rm(data, { recursive: true, force: true }); process.exit();
}
process.on("SIGTERM", close);
process.on("SIGINT", close);
