import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";

// The configured project root keeps this local lesson's log in one project.
const projectRoot = process.argv[2];
if (!projectRoot || !isAbsolute(projectRoot)) {
  throw new Error("Hook 需要项目根目录的绝对路径。");
}
const event = JSON.parse(readFileSync(0, "utf8"));
if (event.hook_event_name === "Stop" && typeof event.cwd === "string") {
  const pathFromProject = relative(resolve(projectRoot), resolve(event.cwd));
  const inProject = !isAbsolute(pathFromProject)
    && pathFromProject !== ".." && !pathFromProject.startsWith(`..${sep}`);
  if (inProject) {
    const directory = join(projectRoot, ".tester-data");
    mkdirSync(directory, { recursive: true });
    appendFileSync(join(directory, "hooks.jsonl"), JSON.stringify({
      timestamp: new Date().toISOString(),
      event: "Stop",
      session_id: event.session_id ?? null,
      turn_id: event.turn_id ?? null,
    }) + "\n", "utf8");
  }
}

// A successful Stop hook must not ask Codex to continue the turn.
process.stdout.write("{}\n");
