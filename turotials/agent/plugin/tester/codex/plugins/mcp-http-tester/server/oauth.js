import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { OAuthError, OAuthErrorCode } from "@modelcontextprotocol/server";

export const DEMO_USER = { id: "demo-user", name: "演示用户", username: "demo", password: "demo123" };
const random = () => randomBytes(32).toString("base64url");
const hash = value => createHash("sha256").update(value).digest("base64url");
const escape = value => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fail = (code, message) => { throw new OAuthError(code, message); };
const json = (value, status = 200) => Response.json(value, { status });
function redirect(uri, values) {
  const target = new URL(uri);
  for (const [key, value] of Object.entries(values)) if (value !== undefined) target.searchParams.set(key, value);
  return new Response(null, { status: 302, headers: { location: target.href } });
}

export function createOAuth({ base, dataDir, accessTtl = 60, now = Date.now }) {
  const resource = `${base}/mcp`;
  const db = new DatabaseSync(join(dataDir, "oauth.sqlite3"));
  db.exec("PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS oauth_entries (kind TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(kind,key))");
  const get = (kind, key) => {
    const row = db.prepare("SELECT value FROM oauth_entries WHERE kind=? AND key=?").get(kind, key);
    return row && JSON.parse(row.value);
  };
  const put = (kind, key, value) => db.prepare("INSERT OR REPLACE INTO oauth_entries VALUES(?,?,?)").run(kind, key, JSON.stringify(value));
  const remove = (kind, key) => db.prepare("DELETE FROM oauth_entries WHERE kind=? AND key=?").run(kind, key);
  const seconds = () => Math.floor(now() / 1000);
  const scopes = value => {
    const selected = [...new Set((value ?? "demo:read").split(/\s+/).filter(Boolean))];
    if (!selected.includes("demo:read") || selected.some(s => !["demo:read", "offline_access"].includes(s))) fail("invalid_scope", "此示例只支持 demo:read 和 offline_access。");
    return selected;
  };
  const requireClient = id => get("client", id) ?? fail("invalid_client", "客户端未注册，请重新发起授权。");
  function validateRedirect(uri) {
    let url;
    try { url = new URL(uri); } catch { fail("invalid_redirect_uri", "回调地址无效。"); }
    if (url.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || url.username || url.password || url.hash) fail("invalid_redirect_uri", "本地示例只允许 HTTP 回环地址作为回调。");
    return url.href;
  }
  function register(body) {
    if (!Array.isArray(body.redirect_uris) || !body.redirect_uris.length || body.redirect_uris.length > 8) fail("invalid_client_metadata", "需要 1–8 个本地回调地址。");
    if (body.token_endpoint_auth_method && body.token_endpoint_auth_method !== "none") fail("invalid_client_metadata", "示例使用公共客户端，不需要 client secret。");
    const id = random();
    const client = { client_id: id, client_id_issued_at: seconds(), client_name: String(body.client_name ?? "MCP 客户端").slice(0, 100),
      redirect_uris: body.redirect_uris.map(validateRedirect), token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"], response_types: ["code"] };
    put("client", id, client);
    return json(client, 201);
  }
  function authorization(params) {
    const clientId = params.get("client_id");
    const client = requireClient(clientId);
    const redirectUri = validateRedirect(params.get("redirect_uri"));
    if (!client.redirect_uris.includes(redirectUri)) fail("invalid_redirect_uri", "回调地址与客户端登记不一致。");
    if (params.get("response_type") !== "code") fail("unsupported_response_type", "只支持授权码模式。");
    const challenge = params.get("code_challenge") ?? "";
    if (params.get("code_challenge_method") !== "S256" || !/^[A-Za-z0-9_-]{43}$/.test(challenge)) fail("invalid_request", "必须使用 PKCE S256。");
    if (params.get("resource") !== resource) fail("invalid_target", "令牌只能用于此 MCP 服务。");
    const pendingId = random();
    put("pending", hash(pendingId), { clientId, clientName: client.client_name, redirectUri, challenge, resource,
      scopes: scopes(params.get("scope")), state: params.get("state") ?? undefined, expiresAt: seconds() + 300 });
    return loginPage(pendingId, client.client_name);
  }
  function loginPage(pendingId, clientName, error = "") {
    return new Response(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tester · HTTP OAuth 授权</title>
<style>body{font:15px system-ui;background:#f4f5f7;color:#202328;margin:0;padding:32px 16px}main{max-width:390px;margin:32px auto;background:white;padding:28px;border:1px solid #e0e3e8;border-radius:14px}h1{font-size:22px;margin:0 0 14px}p{line-height:1.6;color:#596170}label{display:block;margin:14px 0 6px}input{box-sizing:border-box;width:100%;padding:10px;border:1px solid #ccd1d9;border-radius:6px;font:inherit}.actions{display:flex;gap:10px;margin-top:22px}button{padding:10px 14px;border:0;border-radius:6px;background:#2563eb;color:white;font:inherit;cursor:pointer}button[name=decision][value=deny]{background:#eef0f4;color:#303640}.error{color:#b42318}</style>
<main><h1>登录并授权 HTTP MCP 服务</h1><p><strong>${escape(clientName)}</strong> 请求访问演示身份和回声工具。权限：<code>demo:read</code>。</p><p>本地演示账号：<strong>demo</strong> ／ 密码：<strong>demo123</strong>。请使用演示账号。</p>
${error ? `<p class="error" role="alert">${escape(error)}</p>` : ""}<form method="post" action="/oauth/authorize"><input type="hidden" name="pending_id" value="${escape(pendingId)}">
<label for="username">账号</label><input id="username" name="username" autocomplete="username" value="demo" required>
<label for="password">密码</label><input id="password" name="password" type="password" autocomplete="current-password" required>
<div class="actions"><button name="decision" value="allow">登录并授权</button><button name="decision" value="deny" formnovalidate>拒绝授权</button></div></form><p>授权后自动返回 Codex；令牌由 Codex 保存。</p></main></html>`,
      { headers: { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" } });
  }
  function authorize(form) {
    const id = form.get("pending_id") ?? "";
    const pending = get("pending", hash(id));
    if (!pending || pending.expiresAt <= seconds()) fail("invalid_request", "授权页面已过期，请在 Codex 中重新连接。");
    if (form.get("decision") === "deny") {
      remove("pending", hash(id));
      return redirect(pending.redirectUri, { error: "access_denied", state: pending.state, iss: base });
    }
    if (form.get("decision") !== "allow" || form.get("username") !== DEMO_USER.username || form.get("password") !== DEMO_USER.password) return loginPage(id, pending.clientName, "请使用演示账号 demo / demo123。");
    remove("pending", hash(id));
    const code = random();
    put("code", hash(code), { ...pending, userId: DEMO_USER.id, expiresAt: seconds() + 60 });
    return redirect(pending.redirectUri, { code, state: pending.state, iss: base });
  }
  function issue(grant) {
    const access = random();
    const refresh = random();
    const family = grant.family ?? random();
    const common = { clientId: grant.clientId, resource: grant.resource, scopes: grant.scopes, userId: grant.userId, family };
    put("access", hash(access), { ...common, expiresAt: seconds() + accessTtl });
    put("refresh", hash(refresh), { ...common, expiresAt: seconds() + 7 * 86400 });
    return json({ access_token: access, token_type: "Bearer", expires_in: accessTtl, refresh_token: refresh, scope: common.scopes.join(" ") });
  }
  function token(form) {
    const clientId = form.get("client_id");
    requireClient(clientId);
    const target = form.get("resource");
    if (target && target !== resource) fail("invalid_target", "资源地址不匹配。");
    const type = form.get("grant_type");
    const kind = type === "authorization_code" ? "code" : type === "refresh_token" ? "refresh" : undefined;
    if (!kind) fail("unsupported_grant_type", "只支持授权码和刷新令牌。");
    const key = hash(form.get(kind === "code" ? "code" : "refresh_token") ?? "");
    const grant = get(kind, key);
    if (!grant || grant.expiresAt <= seconds() || grant.clientId !== clientId) fail("invalid_grant", "授权已过期或已使用，请重新登录。");
    if (kind === "code") {
      const verifier = form.get("code_verifier") ?? "";
      const proof = hash(verifier);
      if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier) || form.get("redirect_uri") !== grant.redirectUri || !timingSafeEqual(Buffer.from(proof), Buffer.from(grant.challenge))) fail("invalid_grant", "PKCE 或回调地址校验失败。");
    } else if (form.has("scope")) {
      const narrowed = scopes(form.get("scope"));
      if (narrowed.some(scope => !grant.scopes.includes(scope))) fail("invalid_scope", "刷新令牌不能扩大权限。");
      grant.scopes = narrowed;
    }
    db.exec("BEGIN IMMEDIATE");
    try {
      remove(kind, key); // Codes are single-use; refresh tokens rotate.
      const response = issue(grant);
      db.exec("COMMIT");
      return response;
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  }
  function revoke(form) {
    const key = hash(form.get("token") ?? "");
    const grant = get("refresh", key) ?? get("access", key);
    if (grant && grant.clientId === form.get("client_id")) {
      for (const row of db.prepare("SELECT kind,key,value FROM oauth_entries WHERE kind IN ('access','refresh')").all()) {
        if (JSON.parse(row.value).family === grant.family) remove(row.kind, row.key);
      }
    }
    return new Response(null, { status: 200 });
  }
  return {
    resource,
    metadata: { issuer: base, authorization_endpoint: `${base}/oauth/authorize`, token_endpoint: `${base}/oauth/token`,
      registration_endpoint: `${base}/oauth/register`, revocation_endpoint: `${base}/oauth/revoke`,
      response_types_supported: ["code"], grant_types_supported: ["authorization_code", "refresh_token"],
      token_endpoint_auth_methods_supported: ["none"], revocation_endpoint_auth_methods_supported: ["none"],
      code_challenge_methods_supported: ["S256"], scopes_supported: ["demo:read", "offline_access"],
      authorization_response_iss_parameter_supported: true },
    register, authorization, authorize, token, revoke,
    async verifyAccessToken(value) {
      const grant = get("access", hash(value));
      if (!grant || grant.expiresAt <= seconds()) throw new OAuthError(OAuthErrorCode.InvalidToken, "令牌无效或已过期，请重新登录或刷新。");
      return { token: value, clientId: grant.clientId, scopes: grant.scopes, expiresAt: grant.expiresAt,
        resource: new URL(grant.resource), extra: { userId: grant.userId, displayName: DEMO_USER.name } };
    },
    close() { db.close(); },
  };
}
