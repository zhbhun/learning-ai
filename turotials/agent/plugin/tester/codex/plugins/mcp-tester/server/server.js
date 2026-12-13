import { mkdirSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

const Record = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  result: z.string(),
  created_at: z.string(),
});
const RecordPage = z.object({
  records: z.array(Record),
  total: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
  offset: z.number().int().nonnegative(),
  has_more: z.boolean(),
});

let connection;
function database() {
  if (connection) return connection;
  const directory = process.env.TESTER_DATA_DIR;
  if (!directory || !isAbsolute(directory)) {
    throw new Error("请在 MCP 配置中设置 TESTER_DATA_DIR 为数据目录的绝对路径。");
  }
  mkdirSync(directory, { recursive: true });
  connection = new DatabaseSync(join(directory, "records.sqlite3"));
  connection.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      result TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
  `);
  return connection;
}

function toolResult(schema, data) {
  const structuredContent = schema.parse(data);
  return {
    content: [{ type: "text", text: JSON.stringify(structuredContent) }],
    structuredContent,
  };
}

function createServer() {
  const server = new McpServer({ name: "tester_mcp", version: "0.4.1" });
  server.registerTool(
    "tester_add_record",
    {
      title: "新增实验记录",
      description: "新增一条本地实验记录并返回 ID、内容及 UTC 创建时间；重复调用会新增多条。",
      inputSchema: z.object({
        title: z.string().min(1).max(120).describe("实验名称，例如 Skills 发现"),
        result: z.string().min(1).max(2000).describe("实验结果；按用户提供的内容保存"),
      }),
      outputSchema: Record,
      annotations: {
        readOnlyHint: false, destructiveHint: false,
        idempotentHint: false, openWorldHint: false,
      },
    },
    async ({ title, result }) => {
      title = title.trim();
      result = result.trim();
      if (!title || !result) throw new Error("实验名称和结果不能为空白，请补充后重试。");
      const db = database();
      const { lastInsertRowid } = db.prepare(
        "INSERT INTO records (title, result) VALUES (?, ?)",
      ).run(title, result);
      return toolResult(Record, db.prepare("SELECT * FROM records WHERE id = ?").get(lastInsertRowid));
    },
  );

  server.registerTool(
    "tester_query_records",
    {
      title: "查询实验记录",
      description: "查询本地实验记录。指定 ID 时读取单条并忽略分页参数；不存在则返回工具错误。",
      inputSchema: z.object({
        record_id: z.number().int().positive().nullable().default(null)
          .describe("指定记录 ID；省略时按最新在前分页查询"),
        limit: z.number().int().min(1).max(50).default(20)
          .describe("每页条数，仅列表查询有效"),
        offset: z.number().int().nonnegative().default(0)
          .describe("跳过条数，仅列表查询有效"),
      }),
      outputSchema: RecordPage,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ record_id, limit, offset }) => {
      const db = database();
      if (record_id !== null) {
        const row = db.prepare("SELECT * FROM records WHERE id = ?").get(record_id);
        if (!row) throw new Error(`记录 ${record_id} 不存在；省略 record_id 可先查询已有记录。`);
        return toolResult(RecordPage, {
          records: [row], total: 1, limit: 1, offset: 0, has_more: false,
        });
      }
      const { total } = db.prepare("SELECT COUNT(*) AS total FROM records").get();
      const records = db.prepare(
        "SELECT * FROM records ORDER BY id DESC LIMIT ? OFFSET ?",
      ).all(limit, offset);
      return toolResult(RecordPage, {
        records, total, limit, offset, has_more: offset + records.length < total,
      });
    },
  );
  return server;
}

process.on("exit", () => connection?.close());
await serveStdio(createServer);
