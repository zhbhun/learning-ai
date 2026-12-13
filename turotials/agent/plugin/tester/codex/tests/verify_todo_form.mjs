import assert from "node:assert/strict";
import * as z from "zod/v4";

export async function verifyTodoForm({ client, other, connect }) {
  const thread = "native-form-test";
  const invoke = (target, name, args = {}, withChat = true) => target.callTool({ name, arguments: args, ...(withChat ? { _meta: { threadId: thread } } : {}) });
  const state = async target => (await invoke(target, "read_todo_state")).structuredContent;
  let before = await state(client);
  await invoke(client, "update_todo_draft", { title: "保留已有草稿", priority: "low", expected_draft_revision: before.draft_revision });
  before = await state(client);
  assert((await invoke(client, "add_todo_with_form")).isError, "Unsupported client must not create a task");
  assert.deepEqual(await state(client), before);

  for (const mode of ["legacy-core", "legacy-openai", "modern-core", "modern-openai"]) {
    const modern = mode.startsWith("modern");
    const extended = mode.endsWith("openai");
    const formClient = await connect({ capabilities: { elicitation: { form: {} }, ...(extended ? { extensions: { "openai/elicitation": { form: {} } } } : {}) },
      ...(modern ? { versionNegotiation: { mode: { pin: "2026-07-28" } } } : {}) });
    let reply = { action: "cancel" };
    let lastForm;
    let count = 0;
    let onForm;
    const handle = async params => { lastForm = params; count++; return onForm ? onForm(params) : reply; };
    formClient.setRequestHandler("elicitation/create", request => handle(request.params));
    formClient.setRequestHandler("openai/elicitation/create", { params: z.object({}).passthrough(), result: z.object({ action: z.enum(["accept", "decline", "cancel"]), content: z.unknown().optional() }) }, handle);
    for (const action of ["cancel", "decline"]) {
      before = await state(client); reply = { action };
      const response = await invoke(formClient, "add_todo_with_form");
      assert(!response.isError, JSON.stringify(response));
      assert.equal(response.structuredContent.outcome, "cancelled");
      assert.equal(response.structuredContent.task, null);
      assert.deepEqual(await state(other), before, `${mode}: cancellation cannot write data`);
    }
    const schema = lastForm._meta?.["openai/elicitation"]?.requestedSchema ?? lastForm.requestedSchema;
    assert.equal(lastForm.mode, "form");
    assert.deepEqual(schema.required, ["title", "priority"]);
    assert.equal(schema.properties.priority.default, before.settings.default_priority);
    assert.deepEqual(schema.properties.priority.oneOf.map(option => option.title), ["低", "普通", "高"]);
    const countBeforeMissingChat = count;
    assert((await invoke(formClient, "add_todo_with_form", {}, false)).isError);
    assert.equal(count, countBeforeMissingChat, "Do not show a form without chat identity");

    before = await state(client);
    reply = { action: "accept", content: { title: `  原生表单 ${mode}  `, priority: "high" } };
    const accepted = await invoke(formClient, "add_todo_with_form");
    assert(!accepted.isError, JSON.stringify(accepted));
    const output = accepted.structuredContent;
    assert.equal(output.outcome, "created"); assert.equal(output.task.title, `原生表单 ${mode}`);
    assert.equal(output.task.priority, "high"); assert.equal(output.task.completed, false);
    assert.equal(output.state.todos.length, before.todos.length + 1);
    assert.equal(output.state.revision, before.revision + 1);
    assert.deepEqual(output.state.draft, before.draft);
    assert.equal(output.state.draft_revision, before.draft_revision);
    assert.equal(output.state.chat_revision, before.chat_revision);
    assert.deepEqual(await state(other), output.state, "New task is visible across processes");
    for (const content of [{ title: "   ", priority: "high" }, { title: "非法优先级", priority: "urgent" }, { title: "缺少优先级" }]) {
      before = await state(client); reply = { action: "accept", content };
      const invalid = await invoke(formClient, "add_todo_with_form");
      assert(invalid.isError, `${mode}: invalid submissions must be rejected`);
      assert.deepEqual(await state(client), before);
    }

    // Another process must be able to write while the user is filling the form.
    if (mode === "legacy-openai") {
      let entered, release;
      const ready = new Promise(resolve => { entered = resolve; });
      onForm = async () => { entered(); return new Promise(resolve => { release = resolve; }); };
      before = await state(client);
      const pending = invoke(formClient, "add_todo_with_form");
      await ready;
      const changed = await invoke(other, "update_todo", { id: before.todos[0].id, title: "表单等待时其他进程修改", expected_revision: before.revision });
      assert(!changed.isError, "Form must not hold a database transaction");
      release({ action: "accept", content: { title: "并发后的新任务", priority: "normal" } });
      const completed = (await pending).structuredContent;
      assert(completed.state.todos.some(todo => todo.id === before.todos[0].id && todo.title === "表单等待时其他进程修改"));
      assert.equal(completed.state.revision, before.revision + 2);
      onForm = undefined;
    }
  }
  console.log("PASS: native form submit/cancel/decline, legacy and modern protocols, OpenAI and core forms, validation, preserved drafts and concurrent edits");
}
