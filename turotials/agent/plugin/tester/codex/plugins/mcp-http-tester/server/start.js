import { resolve } from "node:path";
import { startHttpTester } from "./server.js";

const port = Number(process.env.TESTER_HTTP_PORT ?? 3187);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("TESTER_HTTP_PORT 必须是 1–65535。");
const service = await startHttpTester({ port,
  dataDir: process.env.TESTER_HTTP_DATA_DIR ?? resolve(import.meta.dirname, "../../../.tester-data/mcp-http") });
console.log(`HTTP MCP: ${service.resource}\n演示账号：demo / demo123\n访问令牌有效期：60 秒；支持刷新令牌。\nCtrl+C 停止服务。`);
let stopping = false;
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, async () => {
  if (stopping) return;
  stopping = true;
  await service.close();
  process.exit();
});
