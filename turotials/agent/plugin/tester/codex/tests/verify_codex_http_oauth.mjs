// Native Codex OAuth + MCP integration. All credentials live in an isolated CODEX_HOME.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { startHttpTester } from "../plugins/mcp-http-tester/server/server.js";

const codex = process.env.TESTER_CODEX_PATH ?? "/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex";
const root = resolve(import.meta.dirname, "..");
const temporary = await mkdtemp(join(tmpdir(), "codex-http-oauth-"));
const codexHome = join(temporary, "codex-home");
const children = [];
const logs = [];
let service;
const waitFor = async predicate => {
  const deadline = Date.now() + 25000;
  while (!predicate()) {
    assert(Date.now() < deadline, "Timed out waiting for native Codex OAuth");
    await new Promise(resolveWait => setTimeout(resolveWait, 25));
  }
};
function launch(args) {
  const child = spawn(codex, args, { cwd: root, env: { ...process.env, CODEX_HOME: codexHome }, stdio: ["pipe", "pipe", "pipe"] });
  children.push(child);
  child.on("error", error => { child.startError = error; });
  return child;
}
async function appServer() {
  const child = launch(["app-server"]);
  const reader = createInterface({ input: child.stdout });
  const pending = new Map();
  let id = 0;
  let errors = "";
  child.stderr.on("data", value => { errors = (errors + value).slice(-2500); });
  reader.on("line", line => {
    const message = JSON.parse(line);
    const entry = pending.get(message.id);
    if (!entry || message.method) return;
    pending.delete(message.id); clearTimeout(entry.timer);
    if (message.error) entry.reject(new Error(JSON.stringify(message.error)));
    else entry.resolve(message.result);
  });
  const request = (method, params) => new Promise((resolveRequest, reject) => {
    const requestId = ++id;
    const timer = setTimeout(() => { pending.delete(requestId); reject(new Error(`${method}: ${errors}`)); }, 25000);
    pending.set(requestId, { resolve: resolveRequest, reject, timer });
    child.stdin.write(`${JSON.stringify({ id: requestId, method, params })}\n`);
  });
  await request("initialize", { clientInfo: { name: "tester-http-oauth-verification", version: "1.0.0" }, capabilities: { experimentalApi: true } });
  child.stdin.write('{"method":"initialized"}\n');
  const thread = (await request("thread/start", { cwd: root, ephemeral: true })).thread.id;
  return { child, request, thread, close() {
    for (const entry of pending.values()) clearTimeout(entry.timer);
    reader.close(); child.kill();
  } };
}
try {
  await mkdir(codexHome);
  // A short lifetime exercises the native client's refresh-before-use path.
  service = await startHttpTester({ dataDir: join(temporary, "server-data"), port: 0, accessTtl: 20, log: (...items) => logs.push(items.join(" ")) });
  await writeFile(join(codexHome, "config.toml"), `mcp_oauth_credentials_store = "file"\n[mcp_servers.http_tester]\nurl = ${JSON.stringify(service.resource)}\n`);
  const login = launch(["mcp", "login", "http_tester", "--no-browser", "--oauth-client-registration", "dcr"]);
  let output = "";
  for (const stream of [login.stdout, login.stderr]) stream.on("data", value => { output += value; });
  const authorization = () => /http:\/\/127\.0\.0\.1:\d+\/oauth\/authorize\?[^\s]+/.exec(output)?.[0];
  await waitFor(() => authorization() || login.exitCode !== null || login.startError);
  assert(authorization(), `Codex did not start OAuth: ${output}`);
  const page = await (await fetch(authorization())).text();
  const pendingId = /name="pending_id" value="([^"]+)"/.exec(page)?.[1];
  assert(pendingId, "Native authorization URL must open the local login page");
  const consent = await fetch(`${service.base}/oauth/authorize`, { method: "POST", redirect: "manual",
    body: new URLSearchParams({ pending_id: pendingId, username: "demo", password: "demo123", decision: "allow" }) });
  assert.equal(consent.status, 302);
  login.stdin.write(`${consent.headers.get("location")}\n`);
  await waitFor(() => login.exitCode !== null);
  assert.equal(login.exitCode, 0, `Native OAuth login failed: ${output}`);
  const credentialFile = join(codexHome, ".credentials.json");
  assert((await readFile(credentialFile)).length > 0);
  for (let pass = 0; pass < 2; pass++) {
    const app = await appServer();
    try {
      const status = (await app.request("mcpServerStatus/list", { threadId: app.thread, serverName: "http_tester" })).data[0];
      assert.equal(status.serverInfo?.version, "0.1.2", JSON.stringify(status));
      const who = await app.request("mcpServer/tool/call", { threadId: app.thread, server: "http_tester", tool: "oauth_whoami", arguments: {} });
      assert(!who.isError, JSON.stringify(who));
      assert.equal(who.structuredContent.user_id, "demo-user");
      const echo = await app.request("mcpServer/tool/call", { threadId: app.thread, server: "http_tester", tool: "oauth_echo", arguments: { message: "原生 Codex OAuth 验证" } });
      assert.equal(echo.structuredContent.message, "原生 Codex OAuth 验证");
    } finally { app.close(); }
  }
  assert(logs.some(line => line.includes("已刷新并轮换令牌")), "Native Codex should use the refresh token for short-lived access");
  console.log(JSON.stringify({ native_codex: codex, oauth_login: true, persisted_by_codex: true, authenticated_tool_calls: true,
    works_after_client_restart: true, native_refresh: true, isolated_credentials: true, real_user_login_untouched: true }, null, 2));
} finally {
  for (const child of children) if (child.exitCode === null) child.kill();
  await new Promise(resolveWait => setTimeout(resolveWait, 250));
  if (service) await service.close();
  await rm(temporary, { recursive: true, force: true });
}
