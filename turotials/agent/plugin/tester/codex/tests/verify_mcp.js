import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { getDefaultEnvironment, StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const root = resolve(import.meta.dirname, "..");
const server = resolve(process.env.TESTER_SERVER_PATH ?? join(root, "plugins/mcp-tester/server/index.mjs"));
const checks = [];

async function connect(data, command = process.execPath, args = [server]) {
  const client = new Client({ name: "tester-mcp-check", version: "1.0.0" });
  await client.connect(new StdioClientTransport({
    command, args, cwd: data,
    env: { ...getDefaultEnvironment(), TESTER_DATA_DIR: data },
  }));
  return client;
}

async function call(client, name, args = {}) {
  const response = await client.callTool({ name, arguments: args });
  assert.ok(!response.isError, JSON.stringify(response.content));
  assert.deepEqual(JSON.parse(response.content[0].text), response.structuredContent);
  return response.structuredContent;
}

const data = await mkdtemp(join(tmpdir(), "tester-mcp-js-"));
let tools;
let saved;
try {
  const client = await connect(data);
  try {
    ({ tools } = await client.listTools());
    assert.deepEqual(tools.map(tool => tool.name).sort(), ["tester_add_record", "tester_query_records"]);
    assert.ok(tools.every(tool => tool.outputSchema));
    assert.equal(tools.find(tool => tool.name === "tester_query_records").annotations.readOnlyHint, true);
    assert.equal(tools.find(tool => tool.name === "tester_add_record").annotations.readOnlyHint, false);
    checks.push("stdio handshake, tool schemas and annotations");

    assert.equal((await call(client, "tester_query_records")).total, 0);
    checks.push("empty query");
    for (const [title, result] of [["安装测试", "通过"], ["Skills 触发", "尚未测试"], ["脚本计算", "通过"]]) {
      const added = await call(client, "tester_add_record", { title, result });
      assert.equal(added.title, title);
      assert.ok(added.created_at.endsWith("Z"));
    }
    checks.push("three persisted additions and consistent text/structured results");

    const single = await call(client, "tester_query_records", { record_id: 1 });
    assert.equal(single.records[0].title, "安装测试");
    checks.push("query by ID");
    const first = await call(client, "tester_query_records", { limit: 2 });
    const last = await call(client, "tester_query_records", { limit: 2, offset: 2 });
    assert.deepEqual(first.records.map(record => record.id), [3, 2]);
    assert.deepEqual(last.records.map(record => record.id), [1]);
    assert.equal(first.has_more, true);
    assert.equal(last.has_more, false);
    assert.equal(first.total, 3);
    assert.equal(last.total, 3);
    checks.push("bounded pagination, descending IDs and total");

    const invalid = [
      ["tester_add_record", { title: "", result: "通过" }],
      ["tester_add_record", { title: "   ", result: "通过" }],
      ["tester_add_record", { title: "缺少结果" }],
      ["tester_query_records", { record_id: 999 }],
      ["tester_query_records", { record_id: 0 }],
      ["tester_query_records", { limit: 0 }],
      ["tester_query_records", { limit: 51 }],
      ["tester_query_records", { offset: -1 }],
    ];
    for (const [name, args] of invalid) {
      const response = await client.callTool({ name, arguments: args });
      assert.equal(response.isError, true, JSON.stringify({ name, args }));
    }
    assert.equal((await call(client, "tester_query_records")).total, 3);
    checks.push("eight invalid/missing-input tool errors without extra writes");
  } finally {
    await client.close();
  }
  const restarted = await connect(data);
  try {
    saved = await call(restarted, "tester_query_records");
    assert.equal(saved.total, 3);
    checks.push("records survive server restart");
  } finally {
    await restarted.close();
  }
} finally {
  await rm(data, { recursive: true, force: true });
}

const legacyOption = process.argv.indexOf("--legacy-server");
if (legacyOption !== -1) {
  const legacy = resolve(process.argv[legacyOption + 1]);
  const migrationData = await mkdtemp(join(tmpdir(), "tester-mcp-migration-"));
  const legacyArgs = ["run", "--offline", "--no-project", "--with", "mcp==2.3.0", "python", legacy];
  try {
    const old = await connect(migrationData, "uv", legacyArgs);
    let original;
    try {
      original = await call(old, "tester_add_record", { title: "迁移保留", result: "Python 创建的记录" });
    } finally {
      await old.close();
    }
    const current = await connect(migrationData);
    try {
      const page = await call(current, "tester_query_records", { record_id: original.id });
      assert.deepEqual(page.records[0], original);
      const added = await call(current, "tester_add_record", { title: "JS 写入", result: "迁移后新增" });
      assert.equal(added.id, original.id + 1);
    } finally {
      await current.close();
    }
    const oldAgain = await connect(migrationData, "uv", legacyArgs);
    try {
      const page = await call(oldAgain, "tester_query_records");
      assert.equal(page.total, 2);
      assert.equal(page.records[0].title, "JS 写入");
    } finally {
      await oldAgain.close();
    }
    checks.push("Python/JS SQLite compatibility, preserved ID/content/timestamp and sequence");
  } finally {
    await rm(migrationData, { recursive: true, force: true });
  }
}

console.log(JSON.stringify({ passed: checks, toolNames: tools.map(tool => tool.name) }, null, 2));
