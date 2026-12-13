import assert from "node:assert/strict";
import { createSelectionContextSync } from "../plugins/mcp-app-tester/web/selection-context.js";

const a = { id: "task-a", title: "学习 MCP", priority: "normal", completed: false };
const b = { id: "task-b", title: "整理笔记", priority: "high", completed: true };
const state = (todos = [a, b]) => ({ chat_id: "chat-a", todos });
const calls = [];
const updates = [];
const sync = createSelectionContextSync(async params => { calls.push(params); }, status => updates.push(status));
await sync.update(state(), a.id);
assert.equal(calls.length, 1);
assert.equal(calls[0].content[0]._meta["openai/title"], "待办 · 学习 MCP");
assert.deepEqual(JSON.parse(calls[0].content[0].text.split("\n")[1]), { chat_id: "chat-a", ...a });
await sync.update({ ...state([a, { ...b, title: "unselected edit" }]), revision: 99 }, a.id);
assert.equal(calls.length, 1, "Polling and unrelated changes must not republish context");
await sync.update(state([{ ...a, title: "新标题", priority: "high", completed: true }, b]), a.id);
assert.equal(calls.length, 2, "Changes to a selected task refresh its snapshot");
await sync.update(state(), b.id);
assert.equal(calls.at(-1).content.length, 1);
assert.equal(calls.at(-1).content[0]._meta["openai/title"], "待办 · 整理笔记");
await sync.update(state([b, a]), b.id);
assert.equal(calls.length, 3, "Task order must not cause duplicate context updates");
await sync.update(state([b]), a.id);
assert.deepEqual(calls.at(-1), { content: [] }, "Deleted or deselected targets clear this view's context");

const delayed = [];
const releases = [];
const queue = createSelectionContextSync(params => {
  delayed.push(params);
  return new Promise(resolve => releases.push(resolve));
}, () => {});
const pending = queue.update(state(), a.id);
queue.update(state(), b.id);
queue.update(state(), null);
assert.equal(delayed.length, 1, "Only one request may be in flight");
releases.shift()();
await new Promise(resolve => setImmediate(resolve));
assert.equal(delayed.length, 2);
assert.deepEqual(delayed[1], { content: [] }, "Coalesce rapid selection changes to the latest clear");
releases.shift()();
await pending;

let attempts = 0;
const failures = [];
const retry = createSelectionContextSync(async () => {
  if (++attempts === 1) throw new Error("Host rejected context update");
}, status => failures.push(status.state));
await retry.update(state(), a.id);
assert.equal(failures.at(-1), "error");
await retry.update(state(), a.id);
assert.equal(attempts, 2); assert.equal(failures.at(-1), "synced");
console.log("PASS: local single-selection context snapshots, deduplication, serialized latest updates, clearing and failure retry");
