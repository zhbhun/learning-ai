import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

export async function verifyTodoMentions({ client, other, connect }) {
  const capabilities = client.getServerCapabilities();
  assert.deepEqual(capabilities.extensions?.["openai/mentions"] ?? capabilities.experimental?.["openai/mentions"], { searchTool: "search_todo_mentions" });
  const invoke = async (target, name, args = {}, thread) => {
    const result = await target.callTool({ name, arguments: args, ...(thread ? { _meta: { threadId: thread } } : {}) });
    assert(!result.isError, JSON.stringify(result.content));
    return result.structuredContent;
  };
  const read = target => invoke(target, "read_todo_state", {}, "mentions-test");
  let state = await read(client);
  const create = async title => {
    state = await invoke(client, "update_todo_draft", { title, priority: "normal", expected_draft_revision: state.draft_revision }, "mentions-test");
    state = await invoke(client, "submit_todo_draft", { expected_draft_revision: state.draft_revision }, "mentions-test");
    return state.todos[0];
  };
  const first = await create("重名任务");
  const second = await create("重名任务");
  state = await invoke(client, "update_todo", { id: first.id, completed: true, priority: "high", expected_revision: state.revision }, "mentions-test");
  for (let i = 0; i < 22; i++) await create(`Mention MCP 示例 ${i}`);
  const before = await read(client);
  const search = (query, target = client) => invoke(target, "search_todo_mentions", { query });
  const all = await search("");
  assert.equal(all.items.length, 20); assert.equal(all.items[0].name, "Mention MCP 示例 21");
  assert.equal((await search("  mCp  ")).items.length, 20);
  assert.equal((await search("这个查询不会命中任何标题")).items.length, 0);
  const duplicates = await search("重名任务", other);
  assert.equal(duplicates.items.length, 2);
  assert.equal(new Set(duplicates.items.map(item => item.uri)).size, 2, "Duplicate titles remain separate resources");
  const item = duplicates.items.find(item => item.uri.endsWith(first.id));
  assert(item.description.includes("已完成") && item.description.includes("高优先级") && item.description.includes(first.id));
  assert.equal(item.type, "resource_link"); assert.equal(item.mimeType, "application/json");
  assert.equal((await search(first.id)).items[0].uri, item.uri);
  const templates = await client.listResourceTemplates();
  assert(templates.resourceTemplates.some(template => template.uriTemplate === "todo://mcp-app-tester/tasks/{id}"));
  const readTask = async (target, uri) => {
    const resource = (await target.readResource({ uri })).contents[0];
    assert.equal(resource.uri, uri); assert.equal(resource.mimeType, "application/json");
    return JSON.parse(resource.text);
  };
  const referenced = await readTask(other, item.uri);
  assert.equal(referenced.kind, "todo_task"); assert.equal(referenced.task.id, first.id);
  assert.equal(referenced.revision, before.revision); assert.equal(referenced.task.completed, true);
  const link = new URL(referenced.deep_link);
  assert.equal(link.protocol, "codex:");
  assert.equal(link.pathname, "/mcp-app-tester@codex-plugin-tester/app/open_todo_app");
  assert.equal(link.searchParams.get("path"), `/tasks/${first.id}`);
  assert.deepEqual(await read(client), before, "Search and resource reads do not change tasks, drafts or settings");
  for (const args of [{}, { query: 123 }, { query: "x".repeat(201) }, { query: "", extra: true }]) {
    assert((await client.callTool({ name: "search_todo_mentions", arguments: args })).isError);
  }
  state = await invoke(client, "update_todo", { id: first.id, title: "改名后仍然定位原任务", expected_revision: before.revision }, "mentions-test");
  assert.equal((await readTask(other, item.uri)).task.title, "改名后仍然定位原任务");
  assert.equal((await search(first.id)).items[0].name, "改名后仍然定位原任务");
  const restarted = await connect();
  assert.equal((await readTask(restarted, item.uri)).task.id, first.id, "URI survives server restart");
  state = await invoke(client, "delete_todo", { id: first.id, expected_revision: state.revision }, "mentions-test");
  assert.equal((await search(first.id)).items.length, 0);
  await assert.rejects(readTask(other, item.uri), /已删除或不存在/);
  await assert.rejects(readTask(client, `todo://mcp-app-tester/tasks/${randomUUID()}`), /已删除或不存在/);
  await assert.rejects(readTask(client, `todo://mcp-app-tester/tasks/${second.id}?other=true`));
  assert(state.todos.some(todo => todo.id === second.id && todo.title === "重名任务"));
  console.log("PASS: @ search capability, readonly/limited search, duplicate titles, resource resolution, rename/restart stability and deleted-task errors");
}
