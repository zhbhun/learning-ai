import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { startHttpTester } from "../plugins/mcp-http-tester/server/server.js";

const dataDir = await mkdtemp(join(tmpdir(), "mcp-http-oauth-test-"));
let clock = Date.now();
let service;
const clients = [];
const checks = [];
const fetch = async (input, options) => {
  const headers = new Headers(options?.headers);
  headers.set("connection", "close"); // Restart checks must not reuse a socket from the stopped listener.
  try { return await globalThis.fetch(input, { ...options, headers }); }
  catch (error) { throw new Error(`HTTP request failed at ${new URL(input).pathname}; completed checks: ${checks.length}`, { cause: error }); }
};
try {
  service = await startHttpTester({ dataDir, port: 0, now: () => clock, log() {} });
  const base = service.base;
  const resource = service.resource;
  const post = (path, values, headers = {}) => fetch(`${base}${path}`, { method: "POST", redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", ...headers }, body: new URLSearchParams(values) });
  const protectedRead = token => fetch(resource, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", connection: "close", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }) });
  const unauthenticated = await protectedRead();
  assert.equal(unauthenticated.status, 401);
  assert(unauthenticated.headers.get("www-authenticate").includes("oauth-protected-resource/mcp"));
  const prm = await (await fetch(`${base}/.well-known/oauth-protected-resource/mcp`)).json();
  const as = await (await fetch(`${base}/.well-known/oauth-authorization-server`)).json();
  assert.equal(prm.resource, resource); assert.deepEqual(prm.authorization_servers, [base]);
  assert.deepEqual(as.code_challenge_methods_supported, ["S256"]);
  checks.push("401 challenge and resource/authorization-server discovery");
  const redirectUri = "http://127.0.0.1:49231/callback";
  const register = async redirects => fetch(as.registration_endpoint, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ client_name: "HTTP OAuth 验证客户端", redirect_uris: redirects, token_endpoint_auth_method: "none" }) });
  assert.equal((await register(["https://example.com/callback"])).status, 400);
  const registration = await register([redirectUri]);
  assert.equal(registration.status, 201);
  const client = await registration.json();
  checks.push("public-client DCR and rejection of external redirects");
  function authorizeUrl(overrides = {}) {
    const verifier = randomBytes(32).toString("base64url");
    const url = new URL(as.authorization_endpoint);
    url.search = new URLSearchParams({ client_id: client.client_id, redirect_uri: redirectUri, response_type: "code",
      code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256",
      scope: "demo:read offline_access", resource, state: "state-roundtrip", ...overrides });
    return { url, verifier };
  }
  const pending = async url => {
    const response = await fetch(url, { redirect: "manual" });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("referrer-policy"), "same-origin", "Browser form POST must retain its real Origin");
    const html = await response.text();
    assert(html.includes("demo123"));
    return /name="pending_id" value="([^"]+)"/.exec(html)[1];
  };
  assert.equal((await fetch(authorizeUrl({ redirect_uri: "http://127.0.0.1:49232/other" }).url, { redirect: "manual" })).status, 400);
  assert.equal((await fetch(authorizeUrl({ code_challenge_method: "plain" }).url)).status, 400);
  assert.equal((await fetch(authorizeUrl({ resource: "https://other.example/mcp" }).url)).status, 400);
  assert.equal((await fetch(authorizeUrl({ scope: "admin" }).url)).status, 400);
  checks.push("redirect binding, S256-only PKCE, resource and scope validation");
  const cancelled = await post("/oauth/authorize", { pending_id: await pending(authorizeUrl().url), decision: "deny" });
  assert.equal(cancelled.status, 302);
  const deniedUrl = new URL(cancelled.headers.get("location"));
  assert.equal(deniedUrl.searchParams.get("error"), "access_denied");
  assert.equal(deniedUrl.searchParams.get("state"), "state-roundtrip");
  assert.equal(deniedUrl.searchParams.get("iss"), base);
  checks.push("explicit denial returns state and issuer without a code");
  const flow = authorizeUrl();
  const pendingId = await pending(flow.url);
  assert.equal((await post("/oauth/authorize", { pending_id: pendingId, username: "demo", password: "wrong", decision: "allow" })).status, 200);
  const consent = await post("/oauth/authorize", { pending_id: pendingId, username: "demo", password: "demo123", decision: "allow" });
  assert.equal(consent.status, 302);
  assert.equal((await post("/oauth/authorize", { pending_id: pendingId, username: "demo", password: "demo123", decision: "allow" })).status, 400);
  const callback = new URL(consent.headers.get("location"));
  const exchange = { grant_type: "authorization_code", code: callback.searchParams.get("code"),
    client_id: client.client_id, redirect_uri: redirectUri, resource, code_verifier: flow.verifier };
  assert.equal((await post("/oauth/token", { ...exchange, code_verifier: "x".repeat(43) })).status, 400);
  const tokenResponse = await post("/oauth/token", exchange);
  assert.equal(tokenResponse.status, 200);
  let tokens = await tokenResponse.json();
  assert(tokens.access_token && tokens.refresh_token);
  assert.equal(tokens.expires_in, 60);
  assert.equal((await post("/oauth/token", exchange)).status, 400);
  checks.push("demo login, single-use consent/code, PKCE proof and token issue");
  for (const modern of [false, true]) {
    const sdk = new Client({ name: "http-oauth-sdk-test", version: "1.0.0" }, modern ? { versionNegotiation: { mode: { pin: "2026-07-28" } } } : {});
    clients.push(sdk);
    await sdk.connect(new StreamableHTTPClientTransport(new URL(resource), { requestInit: { headers: { authorization: `Bearer ${tokens.access_token}`, connection: "close" } } }));
    const catalog = await sdk.listTools();
    assert.deepEqual(catalog.tools.map(tool => tool.name).sort(), ["oauth_echo", "oauth_whoami"]);
    const who = await sdk.callTool({ name: "oauth_whoami", arguments: {} });
    assert.equal(who.structuredContent.user_id, "demo-user");
    assert.equal(who.structuredContent.client_id, client.client_id);
    const echo = await sdk.callTool({ name: "oauth_echo", arguments: { message: "已通过 HTTP OAuth" } });
    assert.equal(echo.structuredContent.message, "已通过 HTTP OAuth");
    assert(!JSON.stringify(who).includes(tokens.access_token));
    assert(!JSON.stringify(who).includes(tokens.refresh_token));
    await sdk.close();
  }
  checks.push("real SDK HTTP MCP discovery and authenticated tools on both protocol eras; no token exposure");
  clock += 61000;
  assert.equal((await protectedRead(tokens.access_token)).status, 401);
  const previousRefresh = tokens.refresh_token;
  assert.equal((await post("/oauth/token", { grant_type: "refresh_token", client_id: client.client_id, refresh_token: previousRefresh, scope: "admin" })).status, 400);
  const refreshed = await post("/oauth/token", { grant_type: "refresh_token", client_id: client.client_id, refresh_token: previousRefresh, resource });
  assert.equal(refreshed.status, 200);
  tokens = await refreshed.json();
  assert.notEqual(tokens.refresh_token, previousRefresh);
  assert.equal((await post("/oauth/token", { grant_type: "refresh_token", client_id: client.client_id, refresh_token: previousRefresh })).status, 400);
  assert.equal((await protectedRead(tokens.access_token)).status, 200);
  checks.push("expired access token rejection, refresh, rotation and replay rejection");
  const port = Number(new URL(base).port);
  await service.close(); service = undefined;
  service = await startHttpTester({ dataDir, port, now: () => clock, log() {} });
  assert.equal((await protectedRead(tokens.access_token)).status, 200);
  const stored = await readFile(join(dataDir, "oauth.sqlite3"));
  assert(!stored.includes(Buffer.from(tokens.access_token)) && !stored.includes(Buffer.from(tokens.refresh_token)));
  checks.push("restart persistence with hashed server-side tokens");
  await post("/oauth/revoke", { client_id: client.client_id, token: tokens.refresh_token });
  assert.equal((await protectedRead(tokens.access_token)).status, 401);
  assert.equal((await post("/oauth/token", { grant_type: "refresh_token", client_id: client.client_id, refresh_token: tokens.refresh_token })).status, 400);
  checks.push("revocation invalidates the authorization family");
  assert.equal((await post("/oauth/register", {}, { origin: "https://untrusted.example" })).status, 403);
  assert.equal((await post("/oauth/register", {}, { origin: "null" })).status, 403);
  checks.push("cross-origin request rejection");
  console.log(JSON.stringify({ checks, temporary_database: true, user_todo_data_modified: false }, null, 2));
} finally {
  for (const client of clients) await client.close();
  if (service) await service.close();
  await rm(dataDir, { recursive: true, force: true });
}
