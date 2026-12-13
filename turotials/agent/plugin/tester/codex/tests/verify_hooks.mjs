import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pluginRoot = join(root, "plugins/hook-tester");
const manifest = JSON.parse(readFileSync(join(pluginRoot, ".codex-plugin/plugin.json"), "utf8"));
const config = JSON.parse(readFileSync(join(pluginRoot, manifest.hooks), "utf8"));
assert.deepEqual(Object.keys(config.hooks), ["Stop"]);
const handler = config.hooks.Stop[0].hooks[0];
assert.equal(handler.type, "command");
assert.equal(handler.timeout, 5);

const temporary = mkdtempSync(join(tmpdir(), "hook-tester-"));
const project = join(temporary, "lesson project");
mkdirSync(join(project, "subdir"), { recursive: true });
const hook = join(pluginRoot, "hooks/log-stop.mjs");
const input = {
  hook_event_name: "Stop", cwd: project,
  session_id: "fixture-session", turn_id: "fixture-turn-1",
  last_assistant_message: "PRIVATE_MESSAGE_SHOULD_NOT_BE_LOGGED",
};
function run(event) {
  const result = spawnSync(process.execPath, [hook, project], {
    input: JSON.stringify(event), encoding: "utf8", timeout: 5000,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {});
}
try {
  run(input);
  run({ ...input, cwd: join(project, "subdir"), turn_id: "fixture-turn-2" });
  run({ ...input, cwd: project + "-other" });
  run({ ...input, hook_event_name: "SessionStart" });
  const raw = readFileSync(join(project, ".tester-data/hooks.jsonl"), "utf8");
  const rows = raw.trim().split("\n").map(line => JSON.parse(line));
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map(row => row.turn_id), ["fixture-turn-1", "fixture-turn-2"]);
  assert(rows.every(row => row.event === "Stop" && Number.isFinite(Date.parse(row.timestamp))));
  assert(!raw.includes(input.last_assistant_message));
  assert.deepEqual(Object.keys(rows[0]).sort(), ["event", "session_id", "timestamp", "turn_id"]);
  console.log("Hook script verification passed (temporary data; automatic host execution pending).");
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
