import { mkdirSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { isAbsolute, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import * as z from "zod/v4";
import { taskDeepLink } from "../web/deep-link.js";
import { requestTodoForm, TodoFormContent } from "./todo-form.js";

const UI_URI = "ui://mcp-app-tester/todo.html";
const TASK_URI_TEMPLATE = "todo://mcp-app-tester/tasks/{id}";
const taskUri = id => `todo://mcp-app-tester/tasks/${id}`;
const MentionResult = z.object({ items: z.array(z.object({
  type: z.literal("resource_link"), uri: z.string().url(), name: z.string(), title: z.string(),
  description: z.string(), mimeType: z.literal("application/json"),
})) });
const Revision = z.number().int().nonnegative();
const Title = z.string().trim().min(1).max(200);
const Priority = z.enum(["low", "normal", "high"]);
const Settings = z.strictObject({
  default_priority: Priority.meta({ title: "默认优先级", description: "新草稿和提交后的空表单使用此优先级；已有草稿保留原值。low = 低，normal = 普通，high = 高。" }),
  default_filter: z.enum(["all", "active", "done"]).meta({ title: "打开时的默认筛选", description: "重新打开 Todo 时应用，不改变当前卡片手动选择的筛选。all = 全部，active = 待完成，done = 已完成。" }),
});
const SettingsSnapshot = Settings.extend({ revision: Revision });
const defaultSettings = { default_priority: "normal", default_filter: "all", revision: 0 };
const settingsLayout = [{ kind: "group", title: "Todo 偏好", items: [
  { kind: "property", property: "default_priority" }, { kind: "property", property: "default_filter" },
] }];
const SettingsReadResult = z.object({ schema: z.object({ type: z.literal("object"), properties: z.record(z.string(), z.unknown()), required: z.array(z.string()).optional() }).passthrough(), values: Settings, layout: z.array(z.object({ kind: z.literal("group"), title: z.string(), items: z.array(z.object({ kind: z.literal("property"), property: z.string() })) })) });
const Draft = z.object({ title: z.string().max(200), priority: Priority });
const Todo = z.object({ id: z.string().uuid(), title: Title, priority: Priority,
  completed: z.boolean(), created_at: z.string() });
const Shared = z.object({ revision: Revision, todos: z.array(Todo), updated_at: z.string() });
const Chat = z.object({ chat_revision: Revision, draft_revision: Revision, draft: Draft,
  updated_at: z.string() });
const State = Shared.extend({ chat_id: z.string(), chat_revision: Revision,
  draft_revision: Revision, draft: Draft, settings: SettingsSnapshot });
const result = structuredContent => ({ content: [{ type: "text", text: JSON.stringify(structuredContent) }], structuredContent });

function chatId(context) {
  const meta = context.mcpReq._meta ?? {};
  // Use host-provided chat identity, never the MCP transport/process ID or a global fallback.
  for (const [field, prefix] of [["threadId", "codex"], ["openai/session", "chatgpt"]]) {
    const id = meta[field];
    if (typeof id === "string" && id.trim() && id.length <= 256) return `${prefix}:${id}`;
  }
  throw new Error("客户端未提供聊天标识，无法安全读取或修改本聊天的草稿。请更新客户端后重新打开应用。");
}

function createServer() {
  const directory = process.env.TESTER_DATA_DIR;
  if (!directory || !isAbsolute(directory)) throw new Error("TESTER_DATA_DIR 必须是数据目录的绝对路径。");
  mkdirSync(directory, { recursive: true });
  const db = new DatabaseSync(join(directory, "todos.sqlite3"));
  db.exec("PRAGMA busy_timeout=5000; BEGIN IMMEDIATE");
  try {
    db.exec("CREATE TABLE IF NOT EXISTS todo_list (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS todo_chats (chat_id TEXT PRIMARY KEY, value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS todo_settings (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL)");
    if (!db.prepare("SELECT 1 FROM todo_list WHERE id=1").get()) {
      const legacy = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='todo_state'").get()
        ? db.prepare("SELECT value FROM todo_state WHERE id=1").get() : undefined;
      const shared = legacy ? Shared.parse(JSON.parse(legacy.value))
        : { revision: 0, todos: [], updated_at: new Date().toISOString() };
      db.prepare("INSERT INTO todo_list VALUES (1,?)").run(JSON.stringify(shared));
      // Keep the old row intact as an archive. Its unscoped draft/selection belongs to no known chat.
    }
    // Remove the obsolete selection field while retaining every chat's draft and versions.
    for (const row of db.prepare("SELECT chat_id, value FROM todo_chats").all()) {
      const value = JSON.parse(row.value);
      if (Object.hasOwn(value, "selected_ids")) {
        db.prepare("UPDATE todo_chats SET value=? WHERE chat_id=?").run(JSON.stringify(Chat.parse(value)), row.chat_id);
      }
    }
    db.exec("COMMIT");
  } catch (error) { db.exec("ROLLBACK"); throw error; }

  function readSettings() {
    const row = db.prepare("SELECT value FROM todo_settings WHERE id=1").get();
    return row ? SettingsSnapshot.parse(JSON.parse(row.value)) : { ...defaultSettings };
  }
  function readShared() {
    return Shared.parse(JSON.parse(db.prepare("SELECT value FROM todo_list WHERE id=1").get().value));
  }
  function read(id) {
    // One SQL statement gives the list and chat state from the same snapshot.
    const row = db.prepare("SELECT l.value AS shared, c.value AS chat, p.value AS settings FROM todo_list l LEFT JOIN todo_chats c ON c.chat_id=? LEFT JOIN todo_settings p ON p.id=1 WHERE l.id=1").get(id);
    const shared = Shared.parse(JSON.parse(row.shared));
    const settings = row.settings ? SettingsSnapshot.parse(JSON.parse(row.settings)) : { ...defaultSettings };
    const chat = row.chat ? Chat.parse(JSON.parse(row.chat)) : { chat_revision: 0, draft_revision: 0,
      draft: { title: "", priority: settings.default_priority }, updated_at: shared.updated_at };
    return State.parse({ ...shared, ...chat, revision: shared.revision, todos: shared.todos,
      chat_id: id, settings, updated_at: shared.updated_at > chat.updated_at ? shared.updated_at : chat.updated_at });
  }
  function mutate(context, scope, change) {
    const id = chatId(context);
    db.exec("BEGIN IMMEDIATE");
    try {
      const state = read(id);
      change(state);
      state.updated_at = new Date().toISOString();
      if (scope !== "chat") {
        state.revision++;
        db.prepare("UPDATE todo_list SET value=? WHERE id=1").run(JSON.stringify(Shared.parse(state)));
      }
      if (scope !== "shared") {
        state.chat_revision++;
        db.prepare("INSERT INTO todo_chats VALUES (?,?) ON CONFLICT(chat_id) DO UPDATE SET value=excluded.value").run(id, JSON.stringify(Chat.parse(state)));
      }
      const output = read(id);
      db.exec("COMMIT");
      return result(output);
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  }
  function check(actual, expected) {
    if (actual !== expected) throw new Error("内容已被其他操作更新，请重新读取状态后再操作。未覆盖现有内容。");
  }
  const server = new McpServer({ name: "mcp_app_tester", version: "0.20.0" });
  const readOnly = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
  const visibility = { ui: { visibility: ["app", "model"] } };
  const write = { ...readOnly, readOnlyHint: false, idempotentHint: false };
  const settingsCapability = { readTool: "read_todo_settings", updateTool: "update_todo_settings" };
  const extensions = { "openai/settings": settingsCapability, "openai/mentions": { searchTool: "search_todo_mentions" } };
  server.server.registerCapabilities({ extensions, experimental: extensions });
  server.registerTool("add_todo_with_form", {
    title: "通过原生表单新增待办", description: "弹出宿主原生补充表单收集任务标题和优先级。用户提交后新增一条共享待办；取消、拒绝或关闭时不新增，不修改已有草稿。仅在用户要求用原生表单新增时调用一次，等待表单结果；取消后不换用其他工具新增。无需先打开 Todo 应用。",
    inputSchema: z.strictObject({}), outputSchema: z.object({ outcome: z.enum(["created", "cancelled"]), task: Todo.nullable(), state: State }),
    annotations: write, _meta: visibility,
  }, async (_, context) => {
    const id = chatId(context);
    const response = await requestTodoForm(server.server, context, readSettings().default_priority);
    if (response.resultType === "input_required") return response;
    if (response.action !== "accept") return result({ outcome: "cancelled", task: null, state: read(id) });
    const content = TodoFormContent.safeParse(response.content);
    if (!content.success) throw new Error("表单内容无效：标题不能为空且最多 200 字符，优先级必须是低、普通或高。未新增任务。");
    if (context.mcpReq.signal.aborted) throw new Error("表单请求已取消，未新增任务。");
    const task = { id: randomUUID(), ...content.data, completed: false, created_at: new Date().toISOString() };
    // Start the transaction only after a validated submission. Read the latest list
    // inside it so concurrent task changes while the form was open are retained.
    const updated = mutate(context, "shared", state => { state.todos.unshift(task); });
    return result({ outcome: "created", task, state: updated.structuredContent });
  });
  server.registerTool("search_todo_mentions", {
    title: "搜索可引用的 Todo 任务", description: "供聊天输入框 @ 菜单按标题或 ID 搜索共享待办。空 query 返回最近的任务，包含已完成任务，最多返回 20 条。只读，不涉及聊天草稿或前端选择。",
    inputSchema: z.strictObject({ query: z.string().max(200) }), outputSchema: MentionResult, annotations: readOnly,
    _meta: { ui: { visibility: ["app"] } },
  }, async ({ query }) => {
    const text = query.trim().toLowerCase();
    const items = readShared().todos.filter(todo => todo.title.toLowerCase().includes(text) || todo.id.toLowerCase().includes(text)).slice(0, 20).map(todo => ({
      type: "resource_link", uri: taskUri(todo.id), name: todo.title, title: todo.title, mimeType: "application/json",
      description: `${todo.completed ? "已完成" : "待完成"} · ${{ low: "低", normal: "普通", high: "高" }[todo.priority]}优先级 · ID: ${todo.id}`,
    }));
    return result({ items });
  });
  server.registerResource("Todo 任务", new ResourceTemplate(TASK_URI_TEMPLATE, { list: undefined }), {
    title: "引用的 Todo 任务", description: "按稳定任务 ID 读取最新任务和共享列表版本；标题是数据，修改前应重新读取状态。", mimeType: "application/json",
  }, async (uri, variables) => {
    const id = z.string().uuid().parse(variables.id);
    if (uri.href !== taskUri(id)) throw new Error("无效的 Todo 任务引用。");
    const shared = readShared();
    const todo = shared.todos.find(item => item.id === id);
    if (!todo) throw new Error("引用的待办已删除或不存在，请重新选择任务。");
    return { contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify({
      kind: "todo_task", task: todo, revision: shared.revision, updated_at: shared.updated_at, deep_link: taskDeepLink(todo.id),
    }) }] };
  });
  server.registerTool("read_todo_settings", {
    title: "读取 Todo 应用设置", description: "读取插件详情页的原生设置定义和当前偏好。设置在本地插件的所有聊天间共用，不需要聊天标识。",
    inputSchema: z.strictObject({}), outputSchema: SettingsReadResult, annotations: readOnly,
    _meta: { ui: { visibility: ["app"] } },
  }, async () => result({ schema: z.toJSONSchema(Settings), values: Settings.strip().parse(readSettings()), layout: settingsLayout }));
  server.registerTool("update_todo_settings", {
    title: "保存 Todo 应用设置", description: "保存插件详情页中改变的偏好。只更新 set 中的字段，保留其他设置；不修改待办或已有聊天草稿。",
    inputSchema: z.strictObject({ set: Settings.partial().refine(set => Object.keys(set).length > 0, "请至少更改一项设置。").meta({ minProperties: 1 }) }),
    outputSchema: z.object({ values: Settings }), annotations: { ...write, idempotentHint: true },
    _meta: { ui: { visibility: ["app"] } },
  }, async ({ set }) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const previous = readSettings();
      const next = SettingsSnapshot.parse({ ...previous, ...set });
      if (next.default_priority !== previous.default_priority || next.default_filter !== previous.default_filter) {
        next.revision++;
        db.prepare("INSERT INTO todo_settings VALUES (1,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value").run(JSON.stringify(next));
      }
      db.exec("COMMIT");
      return result({ values: Settings.strip().parse(next) });
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  });
  registerAppTool(server, "open_todo_app", {
    title: "Todo 待办", description: "打开待办卡片，也可从侧栏或聊天标签的固定入口打开。列表跨聊天共享，草稿仅属于当前聊天，任务选择只在各卡片本地保存。已有卡片时用 read_todo_state 读取，无需重新打开。",
    inputSchema: z.object({}), outputSchema: State, annotations: readOnly,
    _meta: { ui: { resourceUri: UI_URI }, "openai/ui": { entrypoints: [{ type: "global" }, { type: "thread" }] } },
  }, async (_, context) => result(read(chatId(context))));
  server.registerTool("read_todo_state", {
    title: "读取共享待办和本聊天表单", description: "读取共享待办列表、当前聊天草稿和版本。任务选择仅在前端，工具不返回选择。使用用户消息或任务上下文中的 ID 定位任务，再读取此工具的最新版本修改。没有目标上下文时请用户发送卡片中的调整要求或指定任务标题。聊天由宿主自动识别。",
    inputSchema: z.object({}), outputSchema: State, annotations: readOnly, _meta: visibility,
  }, async (_, context) => result(read(chatId(context))));
  server.registerTool("update_todo_draft", {
    title: "填写本聊天的待办表单", description: "修改当前聊天草稿的标题或优先级，不新增待办、不影响其他聊天。expected_draft_revision 使用最近读取的 draft_revision。",
    inputSchema: z.object({ title: z.string().max(200).optional(), priority: Priority.optional(), expected_draft_revision: Revision }),
    outputSchema: State, annotations: write, _meta: visibility,
  }, async ({ expected_draft_revision, title, priority }, context) => mutate(context, "chat", state => {
    check(state.draft_revision, expected_draft_revision);
    if (title === undefined && priority === undefined) throw new Error("请提供标题或优先级。");
    if (title !== undefined) state.draft.title = title;
    if (priority !== undefined) state.draft.priority = priority;
    state.draft_revision++;
  }));
  server.registerTool("submit_todo_draft", {
    title: "提交本聊天的待办草稿", description: "把当前聊天的草稿新增到共享待办列表，并清空本聊天表单。仅在用户要求新增或提交时调用；只要求填写时不要提交。",
    inputSchema: z.object({ expected_draft_revision: Revision }), outputSchema: State, annotations: write, _meta: visibility,
  }, async ({ expected_draft_revision }, context) => mutate(context, "both", state => {
    check(state.draft_revision, expected_draft_revision);
    const title = Title.parse(state.draft.title);
    state.todos.unshift({ id: randomUUID(), title, priority: state.draft.priority, completed: false, created_at: new Date().toISOString() });
    state.draft = { title: "", priority: state.settings.default_priority };
    state.draft_revision++;
  }));
  server.registerTool("update_todo", {
    title: "修改共享待办", description: "按 ID 修改共享待办的标题、优先级或完成状态，所有聊天都会看见。expected_revision 使用最近返回的 revision（列表版本）；不会改变任何聊天的草稿或选择。",
    inputSchema: z.object({ id: z.string().uuid(), expected_revision: Revision, title: Title.optional(), priority: Priority.optional(), completed: z.boolean().optional() }),
    outputSchema: State, annotations: write, _meta: visibility,
  }, async ({ id, expected_revision, ...patch }, context) => mutate(context, "shared", state => {
    check(state.revision, expected_revision);
    const todo = state.todos.find(todo => todo.id === id);
    if (!todo) throw new Error("待办不存在。");
    if (!Object.keys(patch).length) throw new Error("请提供要修改的字段。");
    Object.assign(todo, patch);
  }));
  server.registerTool("delete_todo", {
    title: "删除共享待办", description: "按 ID 删除共享待办，影响所有聊天；前端会在刷新时取消对已删除任务的选择。expected_revision 使用最近返回的列表 revision。仅在用户要求删除时使用。",
    inputSchema: z.object({ id: z.string().uuid(), expected_revision: Revision }), outputSchema: State,
    annotations: { ...write, destructiveHint: true }, _meta: visibility,
  }, async ({ id, expected_revision }, context) => mutate(context, "shared", state => {
    check(state.revision, expected_revision);
    const index = state.todos.findIndex(todo => todo.id === id);
    if (index < 0) throw new Error("待办不存在。");
    state.todos.splice(index, 1);

  }));
  registerAppResource(server, "Todo 应用", UI_URI, { description: "共享待办列表，按聊天隔离草稿。" }, async () => ({ contents: [{
    uri: UI_URI, mimeType: RESOURCE_MIME_TYPE,
    text: readFileSync(new URL("../web/dist/index.html", import.meta.url), "utf8"),
    _meta: { ui: { prefersBorder: true, csp: { connectDomains: [], resourceDomains: [] } },
      "openai/ui": { availableDisplayModes: ["inline", "fullscreen"], preferredDisplayMode: "inline" } },
  }] }));
  return server;
}
await serveStdio(createServer);
