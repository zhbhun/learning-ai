import assert from "node:assert/strict";

export async function verifyTodoSettings({ client, other, connect }) {
  const capability = { readTool: "read_todo_settings", updateTool: "update_todo_settings" };
  const capabilities = client.getServerCapabilities();
  assert.deepEqual(capabilities.extensions?.["openai/settings"] ?? capabilities.experimental?.["openai/settings"], capability);
  const raw = (target, name, args = {}, thread) => target.callTool({ name, arguments: args, ...(thread ? { _meta: { threadId: thread } } : {}) });
  const call = async (target, name, args = {}, thread) => {
    const response = await raw(target, name, args, thread);
    assert(!response.isError, JSON.stringify(response.content));
    return response.structuredContent;
  };
  const initial = await call(client, "read_todo_settings");
  assert.deepEqual(initial.values, { default_priority: "normal", default_filter: "all" });
  assert.deepEqual(Object.keys(initial.schema.properties), Object.keys(initial.values));
  assert.equal(initial.schema.properties.default_priority.title, "默认优先级");
  assert.equal(initial.schema.properties.default_filter.type, "string");
  assert(initial.layout[0].items.every(item => item.property in initial.values));
  await call(client, "update_todo_draft", { title: "设置变动时保留的草稿", priority: "low", expected_draft_revision: 0 }, "settings-existing");
  const before = await call(client, "read_todo_state", {}, "settings-existing");
  const readOnly = await call(client, "read_todo_settings");
  assert.deepEqual(readOnly, initial, "Reading defaults must not create settings or change values");
  assert.deepEqual(await call(client, "read_todo_state", {}, "settings-existing"), before);
  for (const args of [{ set: {} }, { set: { default_priority: "urgent" } }, { set: { default_filter: "unknown" } }, { set: { unexpected: true } }, { set: { default_priority: "high", unexpected: true } }]) {
    assert((await raw(client, "update_todo_settings", args)).isError, JSON.stringify(args));
    assert.deepEqual(await call(client, "read_todo_settings"), initial);
  }
  assert.deepEqual((await call(client, "update_todo_settings", { set: { default_priority: "high" } })).values, { default_priority: "high", default_filter: "all" });
  assert.deepEqual((await call(other, "update_todo_settings", { set: { default_filter: "active" } })).values, { default_priority: "high", default_filter: "active" });
  const after = await call(client, "read_todo_state", {}, "settings-existing");
  assert.deepEqual(after.draft, before.draft);
  assert.equal(after.draft_revision, before.draft_revision);
  assert.equal(after.chat_revision, before.chat_revision);
  assert.equal(after.revision, before.revision);
  assert.deepEqual(after.todos, before.todos, "Settings cannot alter shared tasks");
  assert.deepEqual(after.settings, { default_priority: "high", default_filter: "active", revision: 2 });
  await call(client, "update_todo_settings", { set: { default_priority: "high" } });
  assert.deepEqual((await call(other, "read_todo_state", {}, "settings-existing")).settings, after.settings, "No-op writes do not advance the settings version");
  const fresh = await call(other, "open_todo_app", {}, "settings-new-chat");
  assert.equal(fresh.draft.priority, "high");
  const draft = await call(other, "update_todo_draft", { title: "默认高优先级的新任务", expected_draft_revision: fresh.draft_revision }, "settings-new-chat");
  assert.equal(draft.draft.priority, "high");
  const submitted = await call(other, "submit_todo_draft", { expected_draft_revision: draft.draft_revision }, "settings-new-chat");
  assert.equal(submitted.todos[0].priority, "high"); assert.equal(submitted.draft.priority, "high");
  const restarted = await connect();
  assert.deepEqual((await call(restarted, "read_todo_settings")).values, { default_priority: "high", default_filter: "active" });
  const { tools } = await restarted.listTools();
  assert(tools.find(tool => tool.name === capability.readTool).outputSchema);
  assert(tools.find(tool => tool.name === capability.updateTool).outputSchema);
  console.log("PASS: native settings capability/schema, readonly defaults, partial atomic updates, validation, persistence and preserved drafts/tasks");
}
