const taskIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function taskDeepLink(id) {
  if (typeof id !== "string" || !taskIdPattern.test(id)) throw new Error("无效的任务 ID。");
  return `codex://plugins/mcp-app-tester@codex-plugin-tester/app/open_todo_app?path=${encodeURIComponent(`/tasks/${id}`)}`;
}

export function taskIdFromPath(path) {
  if (path === "/") return null;
  if (typeof path !== "string" || !path.startsWith("/tasks/")) throw new Error("无效的 Todo 任务链接。");
  const id = path.slice("/tasks/".length);
  if (!taskIdPattern.test(id)) throw new Error("无效的 Todo 任务链接。");
  return id;
}
