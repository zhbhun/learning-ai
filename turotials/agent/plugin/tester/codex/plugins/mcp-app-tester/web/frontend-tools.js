// WebMCP tools execute in this document. They never call the backend directly.
export async function registerTodoFrontendTools(modelContext, actions) {
  if (typeof modelContext?.registerTool !== "function") return { names: [], dispose() {} };
  const controller = new AbortController();
  const run = action => async (input = {}) => {
    try {
      if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("参数必须是对象。");
      return JSON.stringify({ ok: true, view: await action(input) });
    } catch (error) { return JSON.stringify({ ok: false, error: error.message }); }
  };
  const tools = [
    {
      name: "todo_ui_get_state", description: "读取这张 Todo 卡片的当前筛选、可见任务、本地单选和表单输入（含未保存内容）。这是前端实时状态，后台 read_todo_state 读不到未保存输入。",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true, untrustedContentHint: true }, execute: run(() => actions.read()),
    },
    {
      name: "todo_ui_set_filter", description: "直接切换这张 Todo 卡片的筛选：all 全部、active 待完成、done 已完成。只改变当前界面，不写入数据库。",
      inputSchema: { type: "object", properties: { filter: { type: "string", enum: ["all", "active", "done"] } }, required: ["filter"], additionalProperties: false },
      annotations: { readOnlyHint: false, untrustedContentHint: true },
      execute: run(({ filter }) => {
        if (!["all", "active", "done"].includes(filter)) throw new Error("filter 必须是 all、active 或 done。");
        return actions.setFilter(filter);
      }),
    },
    {
      name: "todo_ui_focus_task", description: "按真实任务 ID 在这张卡片中单选、滚动并聚焦该任务。如果任务被筛选隐藏，会切换到全部。只改变本地界面和选择上下文，不修改任务数据。先 get_state 取得任务 ID。",
      inputSchema: { type: "object", properties: { id: { type: "string", minLength: 1, maxLength: 128 } }, required: ["id"], additionalProperties: false },
      annotations: { readOnlyHint: false, untrustedContentHint: true },
      execute: run(({ id }) => {
        if (typeof id !== "string" || !id || id.length > 128) throw new Error("请提供有效任务 ID。");
        return actions.focusTask(id);
      }),
    },
    {
      name: "todo_ui_fill_form", description: "直接填写这张卡片的本地标题输入框或优先级，标为未保存。不保存草稿、不提交待办、不写数据库。仅在用户要求填写输入框时使用。",
      inputSchema: { type: "object", properties: { title: { type: "string", maxLength: 200 }, priority: { type: "string", enum: ["low", "normal", "high"] } }, minProperties: 1, additionalProperties: false },
      annotations: { readOnlyHint: false, untrustedContentHint: true },
      execute: run(({ title, priority }) => {
        if (title === undefined && priority === undefined) throw new Error("请提供 title 或 priority。");
        if (title !== undefined && (typeof title !== "string" || title.length > 200)) throw new Error("标题必须是最多 200 字符的字符串。");
        if (priority !== undefined && !["low", "normal", "high"].includes(priority)) throw new Error("无效优先级。");
        return actions.fillForm({ title, priority });
      }),
    },
  ];
  const ready = (async () => {
    for (const tool of tools) await modelContext.registerTool(tool, { signal: controller.signal });
  })();
  try {
    modelContext.waitForToolsUntil?.(ready);
    await ready;
  } catch (error) { controller.abort(); throw error; }
  return { names: tools.map(tool => tool.name), dispose: () => controller.abort() };
}
