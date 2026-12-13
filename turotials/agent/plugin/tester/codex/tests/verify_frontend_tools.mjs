import assert from "node:assert/strict";
import { registerTodoFrontendTools } from "../plugins/mcp-app-tester/web/frontend-tools.js";

const registered = new Map();
const modelContext = { async registerTool(tool, { signal }) {
  registered.set(tool.name, tool);
  signal.addEventListener("abort", () => registered.delete(tool.name), { once: true });
} };
let view = { filter: "all", form: { title: "", priority: "normal", unsaved: false }, selected_task_id: null };
const actions = {
  read: () => view,
  setFilter(filter) { view = { ...view, filter }; return view; },
  focusTask(id) { if (id !== "known") throw new Error("任务不存在"); view = { ...view, selected_task_id: id }; return view; },
  fillForm(patch) { view = { ...view, form: { ...view.form, ...patch, unsaved: true } }; return view; },
};
const handle = await registerTodoFrontendTools(modelContext, actions);
assert.deepEqual(handle.names, ["todo_ui_get_state", "todo_ui_set_filter", "todo_ui_focus_task", "todo_ui_fill_form"]);
const call = async (name, input) => JSON.parse(await registered.get(name).execute(input));
assert.equal((await call("todo_ui_get_state")).view.filter, "all");
assert.equal((await call("todo_ui_set_filter", { filter: "done" })).view.filter, "done");
assert.equal((await call("todo_ui_set_filter", { filter: "invalid" })).ok, false);
assert.equal(view.filter, "done");
assert.equal((await call("todo_ui_focus_task", { id: "missing" })).ok, false);
assert.equal((await call("todo_ui_focus_task", { id: "known" })).view.selected_task_id, "known");
assert.equal((await call("todo_ui_fill_form", { title: "填写输入框", priority: "high" })).view.form.unsaved, true);
const before = JSON.stringify(view);
for (const input of [{}, { title: 42 }, { title: "x".repeat(201) }, { priority: "urgent" }, null]) {
  assert.equal((await call("todo_ui_fill_form", input)).ok, false);
}
assert.equal(JSON.stringify(view), before, "Invalid actions cannot change the view");
assert(registered.get("todo_ui_get_state").annotations.readOnlyHint);
handle.dispose(); assert.equal(registered.size, 0, "Abort unregisters owned tools");
assert.deepEqual((await registerTodoFrontendTools(undefined, actions)).names, []);
let rollback;
await assert.rejects(registerTodoFrontendTools({ async registerTool(tool, { signal }) {
  rollback = signal;
  if (tool.name === "todo_ui_set_filter") throw new Error("registration failed");
} }, actions));
assert(rollback.aborted, "Partial registration must be cleaned up");
console.log("PASS: WebMCP registration, local actions, invalid inputs, actionable errors and teardown");
