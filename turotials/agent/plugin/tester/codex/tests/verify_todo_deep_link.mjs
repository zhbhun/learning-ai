import assert from "node:assert/strict";
import { taskDeepLink, taskIdFromPath } from "../plugins/mcp-app-tester/web/deep-link.js";

const id = "12345678-1234-4234-8234-123456789abc";
const link = new URL(taskDeepLink(id));
assert.equal(link.protocol, "codex:");
assert.equal(link.hostname, "plugins");
assert.equal(link.pathname, "/mcp-app-tester@codex-plugin-tester/app/open_todo_app");
assert.equal(link.searchParams.get("path"), `/tasks/${id}`);
assert.equal(taskIdFromPath(link.searchParams.get("path")), id);
assert.equal(taskIdFromPath("/"), null);
for (const path of [undefined, null, "", "//example.com/tasks/" + id, "https://example.com/tasks/" + id, `/tasks/${id}?other=true`, `/tasks/${id}#x`, "/tasks/../other", "/tasks/unknown"]) {
  assert.throws(() => taskIdFromPath(path));
}
for (const value of [null, undefined, "", "../x", "not-a-task"]) assert.throws(() => taskDeepLink(value));
console.log("PASS: canonical Todo deep links, route parsing, home route and invalid-route rejection");
