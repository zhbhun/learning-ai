# MCP Apps UI 速查

[返回项目首页](../README.md)

以 `mcp-app-tester` 的 Todo 应用为例，按“是什么 → 配置与开发 → 使用 → 参考”查用法。命令在项目根目录执行。

依赖：Node.js 24+、`@modelcontextprotocol/server`、`@modelcontextprotocol/ext-apps`、`zod`；构建用 `esbuild`，版本见 [package.json](../package.json)。

各节沿用基础界面的 `server`、`app`、`UI_URI`；同名注册替换原配置。`read`、`mutate`、`render` 等业务函数来自各节参考源码。

## 基础界面

**是什么**：MCP 工具返回任务数据，宿主加载关联的 HTML，显示 Todo 卡片。

**配置与开发**：服务端注册 HTML 和工具，前端用 `App` 接收结果。下面用固定任务演示，项目实际从 SQLite 读取。

![mcp-app-open.png](./.assets/mcp-app-open.png)

### 1. 服务端：提供 HTML 资源

文件：[server/server.js](../plugins/mcp-app-tester/server/server.js)。

```js
import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/server";
import { registerAppResource, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";

const server = new McpServer({ name: "todo", version: "1.0.0" });
const UI_URI = "ui://mcp-app-tester/todo.html"; // 界面资源标识

registerAppResource(server, "Todo 界面", UI_URI, {}, async () => ({
  contents: [{
    uri: UI_URI,
    mimeType: RESOURCE_MIME_TYPE, // 标记为 MCP App HTML
    text: readFileSync(new URL("../web/dist/index.html", import.meta.url), "utf8")
  }]
}));
```

### 2. 服务端：注册打开工具

同一文件中继续注册。全部注册完成后再启动 stdio 服务。

```js
import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

registerAppTool(server, "open_todo_app", {
  title: "Todo 待办",
  inputSchema: z.object({}), // 打开时传入空对象
  _meta: { ui: { resourceUri: UI_URI } } // 工具使用上一步的界面
}, async () => ({
  content: [],
  structuredContent: { todos: [{ title: "学习 MCP" }] } // 传给前端的数据
}));

await serveStdio(() => server); // 通过标准输入输出提供 MCP 服务
```

### 3. 前端：接收并显示任务

文件：[web/index.html](../plugins/mcp-app-tester/web/index.html) 放置列表，[web/app.js](../plugins/mcp-app-tester/web/app.js) 编写交互。

```html
<ul id="todos"></ul>
```

```js
import { App } from "@modelcontextprotocol/ext-apps";

const app = new App({ name: "Todo", version: "1.0.0" });
app.ontoolresult = result => { // 宿主通过 SDK 传入第 2 步 open_todo_app 的返回值
  if (result.isError) return;
  const items = result.structuredContent.todos.map(todo => {
    const li = document.createElement("li");
    li.textContent = todo.title;
    return li;
  });
  document.getElementById("todos").replaceChildren(...items);
};
await app.connect(); // 在绑定回调后连接宿主
```

**使用**：[构建并安装](#构建与更新)后说“打开 Todo”；构建生成的 `web/dist/index.html` 由第 1 步返回。

**参考**：[服务端](../plugins/mcp-app-tester/server/server.js) · [前端](../plugins/mcp-app-tester/web/app.js) · [MCP Apps SDK](https://apps.extensions.modelcontextprotocol.io/api/)

## 用户和 agent 操作同一份数据

**是什么**：页面和 agent 调用同一组后台工具，读写共享任务与本聊天草稿。

**配置与开发**：在 [server/server.js](../plugins/mcp-app-tester/server/server.js) 注册工具；在 [web/app.js](../plugins/mcp-app-tester/web/app.js) 用 `App.callServerTool` 调用。

```js
import * as z from "zod/v4";

server.registerTool("read_todo_state", {
  inputSchema: z.object({}),
  annotations: { readOnlyHint: true }, // 声明只读
  _meta: { ui: { visibility: ["app", "model"] } } // 页面和模型都可调用
}, async (_, context) => result(read(chatId(context)))); // 按宿主聊天 ID 读取
```

```js
async function call(name, args = {}) {
  const result = await app.callServerTool({ name, arguments: args });
  if (result.isError) throw new Error(result.content?.find(c => c.type === "text")?.text ?? "调用失败");
  return result.structuredContent;
}

let state = await call("read_todo_state");
state = await call("update_todo_draft", {
  title: "学习 MCP Apps", priority: "high",
  expected_draft_revision: state.draft_revision // 使用刚读取的草稿版本
});
state = await call("submit_todo_draft", {
  expected_draft_revision: state.draft_revision // 使用保存草稿后返回的新版本
});
render(state); // 用最新结果更新当前界面
```

| 工具 | 用途 |
| --- | --- |
| `read_todo_state` | 读取列表和本聊天草稿 |
| `update_todo_draft` / `submit_todo_draft` | 保存草稿 / 提交为任务 |
| `update_todo` / `delete_todo` | 按 ID 修改 / 删除任务，携带最新 `expected_revision` |

**使用**：手动新增，或说“把草稿填成学习 MCP Apps，再提交”。页面每 1.5 秒调用 `read_todo_state` 读取最新状态；后台数据改变后，已打开的页面在下一次轮询时更新。页面隐藏或正在提交操作时跳过本次查询，关闭页面后停止轮询。

**参考**：[工具实现](../plugins/mcp-app-tester/server/server.js) · [页面调用](../plugins/mcp-app-tester/web/app.js)

## 资源订阅与更新通知

**是什么**：后台提交变更后发送资源 URI，前端收到通知再读取最新数据。

**配置与开发**：当前本地 stdio 示例采用前端轮询，未启用资源订阅、通知转发或后台文件监听。

**原因**：本机 Codex 的事件订阅入口返回 `MCP event subscriptions are only supported for hosted apps`。后续若更换接入方式，需要重新验证宿主能否把通知转给页面。

**使用**：页面通过 `read_todo_state` 自动轮询刷新，详见上一节。

**参考**：[轮询实现](../plugins/mcp-app-tester/web/app.js) · [资源规范](https://modelcontextprotocol.io/specification/2026-07-28/server/resources)

## 选中任务关联上下文

**是什么**：把当前选中的任务提供给模型，供下一次提问使用。

**配置与开发**：在 [web/app.js](../plugins/mcp-app-tester/web/app.js) 的选择、取消及任务刷新逻辑中调用 `App.updateModelContext`。

```js
async function publishSelection(task) {
  await app.updateModelContext({
    content: task ? [{
      type: "text",
      text: JSON.stringify(task), // 包含 ID、标题、优先级和完成状态
      _meta: { "openai/group": { title: "选中待办" } } // 上下文分组名
    }] : [] // 取消选择或任务删除时清空上下文
  });
}
await publishSelection(state.todos.find(todo => todo.id === selectedId));
```

**使用**：点击任务行，再说“把选中的任务改成高优先级”。更新上下文不自动发消息；修改前仍需读取最新状态。项目用串行同步避免快速切换后恢复旧选择。

**参考**：[页面调用](../plugins/mcp-app-tester/web/app.js) · [串行同步](../plugins/mcp-app-tester/web/selection-context.js) · [上下文规范](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md#uiupdate-model-context-extensions)

![mcp-app-context.png](./.assets/mcp-app-context.png)

## 应用向 agent 发消息

**是什么**：页面按钮把用户要求发送到聊天，由模型调用工具处理。

**配置与开发**：在 [web/app.js](../plugins/mcp-app-tester/web/app.js) 绑定表单事件，调用 `App.sendMessage`。

```js
document.getElementById("adjustment-form").onsubmit = async event => {
  event.preventDefault();
  if (!selectedId) throw new Error("请先选择任务");
  const instruction = document.getElementById("adjustment").value.trim();
  if (!instruction) throw new Error("请输入调整要求");
  const receipt = await app.sendMessage({
    role: "user", // 作为用户消息发送
    content: [{ type: "text", text: `任务 ID：${selectedId}\n调整要求：${instruction}` }]
  });
  if (receipt.isError) throw new Error("宿主未接受消息");
};
```

**使用**：选中任务 → 输入调整要求 → 点击“发送给 agent”。回执只表示发送结果；任务是否已修改以工具结果为准。宿主未提供消息能力时，项目隐藏发送按钮。

**参考**：[按钮与表单实现](../plugins/mcp-app-tester/web/app.js) · [消息规范](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md#uimessage-extensions)

![mcp-app-chat1.png](./.assets/mcp-app-chat1.png)

![mcp-app-chat2.png](./.assets/mcp-app-chat2.png)

## agent 直接操作前端

**是什么**：通过 WebMCP 注册页面工具，让 agent 直接读取或操作当前界面。

**配置与开发**：在 [frontend-tools.js](../plugins/mcp-app-tester/web/frontend-tools.js) 使用宿主提供的 `document.modelContext`；无需额外安装 SDK。以下用切换筛选演示，`setFilter`、`currentView` 来自 [web/app.js](../plugins/mcp-app-tester/web/app.js)。

```js
if (!document.modelContext?.registerTool) throw new Error("当前宿主不支持 WebMCP");
const controller = new AbortController();
// 可按页面状态动态调用 registerTool，例如相关功能面板打开时注册工具。
// 注册或注销会改变可发现的工具集合，但不保证 agent 立即感知（见下方说明）。
const ready = Promise.resolve(document.modelContext.registerTool({
  name: "todo_ui_set_filter",
  description: "切换当前 Todo 界面的筛选",
  inputSchema: {
    type: "object",
    properties: { filter: { type: "string", enum: ["all", "active", "done"] } },
    required: ["filter"], additionalProperties: false
  },
  execute: ({ filter }) => { // agent 调用时执行的页面代码
    if (!["all", "active", "done"].includes(filter)) throw new Error("无效筛选");
    setFilter(filter);
    return JSON.stringify({ ok: true, view: currentView() });
  }
}, { signal: controller.signal })); // 绑定 signal，以便后续取消注册
// 提示工具发现过程等待这批异步注册完成；不会主动唤醒模型或强制刷新其工具列表。
document.modelContext.waitForToolsUntil?.(ready);
await ready;
// 页面状态变化、不再需要工具时，可主动调用 controller.abort() 注销。
// 多个工具共用同一个 signal 时会一起注销；需单独控制时使用独立的 controller。
// 注销后若要重新注册，需新建 AbortController，再调用 registerTool。
window.addEventListener("pagehide", () => controller.abort()); // 页面关闭或离开时注销
```

**感知时机**：动态注册或注销改变的是页面可提供的工具集合，不代表正在运行的模型会立即收到更新。WebMCP 提供异步的 `toolchange` 事件通知工具消费者；模型何时看到新列表，取决于宿主何时重新发现工具并更新模型输入，当前 OpenAI 公开说明未承诺即时同步。`waitForToolsUntil(ready)` 只提示工具发现过程等待注册完成，避免读取到更新中的列表。开发时仍需考虑 agent 按旧列表调用已注销工具的情况，并在工具执行时校验当前页面状态。

| 工具 | 用途 |
| --- | --- |
| `todo_ui_get_state` | 读取当前界面及未保存输入 |
| `todo_ui_set_filter` | 切换筛选 |
| `todo_ui_focus_task` | 按 ID 选中并定位任务 |
| `todo_ui_fill_form` | 填写本地输入框，保持未保存 |

**使用**：在支持 WebMCP 的桌面端展开应用，再说“用前端工具切换到已完成”。这些工具只改当前界面；保存和提交仍调用后台工具。

**参考**：[工具注册](../plugins/mcp-app-tester/web/frontend-tools.js) · [页面接入](../plugins/mcp-app-tester/web/app.js) · [OpenAI WebMCP 说明](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md#webmcp) · [WebMCP 事件规范](https://webmachinelearning.github.io/webmcp/#events) · [等待工具注册说明](https://developer.chrome.com/docs/ai/webmcp/updates)

## 卡片与展开模式

**是什么**：同一应用支持聊天卡片（`inline`）和展开区域（`fullscreen`）。

**配置与开发**：在 [server/server.js](../plugins/mcp-app-tester/server/server.js) 的 HTML 资源内容中声明模式，在 [web/app.js](../plugins/mcp-app-tester/web/app.js) 的 `App` 构造参数中同步声明。

```js
import { readFileSync } from "node:fs";
import { registerAppResource, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";

registerAppResource(server, "Todo 界面", UI_URI, {}, async () => ({
  contents: [{
    uri: UI_URI, mimeType: RESOURCE_MIME_TYPE,
    text: readFileSync(new URL("../web/dist/index.html", import.meta.url), "utf8"),
    _meta: { "openai/ui": { // 配置放在 HTML 资源内容上
      availableDisplayModes: ["inline", "fullscreen"], // 支持两种模式
      preferredDisplayMode: "inline" // 模型打开时优先用卡片
    } }
  }]
}));
```

```js
import { App } from "@modelcontextprotocol/ext-apps";

const app = new App({ name: "Todo", version: "1.0.0" }, {
  availableDisplayModes: ["inline", "fullscreen"] // 前端也声明支持范围
});
function applyDisplayMode({ displayMode }) {
  if (displayMode) document.body.dataset.displayMode = displayMode; // CSS 据此调整布局
}
app.onhostcontextchanged = applyDisplayMode; // 合并到现有宿主上下文回调中
await app.connect();
applyDisplayMode(app.getHostContext() ?? {}); // 应用初始模式
```

**使用**：模型打开时默认显示卡片；点击标题旁的展开入口切换到应用区域。侧栏、聊天标签等固定入口使用展开模式。

**参考**：[资源配置](../plugins/mcp-app-tester/server/server.js) · [布局与 CSS](../plugins/mcp-app-tester/web/index.html) · [前端模式处理](../plugins/mcp-app-tester/web/app.js) · [显示模式规范](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md#display-modes)

![mcp-app-open.png](./.assets/mcp-app-open.png)

![mcp-app-open-fullscreen1.png](./.assets/mcp-app-open-fullscreen1.png)

![mcp-app-open-fullscreen2.png](./.assets/mcp-app-open-fullscreen2.png)

![mcp-app-open-fullscreen3.png](./.assets/mcp-app-open-fullscreen3.png)

## 侧栏与聊天标签入口

![mcp-app-entry.png](./.assets/mcp-app-entry.png)

**是什么**：通过工具的 `_meta`（附加配置），给 Todo 增加侧栏（`global`）和聊天标签（`thread`）入口。

**配置与开发**：在 [server/server.js](../plugins/mcp-app-tester/server/server.js) 中注册打开工具：

```js
import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import * as z from "zod/v4";

registerAppTool(server, "open_todo_app", {
  title: "Todo 待办",
  inputSchema: z.object({}),
  _meta: {
    ui: { resourceUri: UI_URI }, // 沿用前文注册的 HTML 资源
    "openai/ui": { // OpenAI 的应用界面扩展配置
      entrypoints: [ // 用户可直接打开应用的固定入口
        { type: "global" }, // 侧栏入口
        { type: "thread" }  // 当前聊天的内容标签入口
      ]
    }
  }
}, async () => ({
  content: [],
  structuredContent: { todos: [{ title: "学习 MCP" }] }
}));
```

**使用**：[构建并重新安装](#构建与更新)后，点击侧栏或聊天标签中的“Todo 待办”。宿主以 `{}` 调用 `open_todo_app` 并显示界面。

**参考**：[完整实现：server/server.js](../plugins/mcp-app-tester/server/server.js) · [官方入口规范](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md#mcp-app-entrypoints)

![mcp-app-sidebar-entry.png](./.assets/mcp-app-sidebar-entry.png)

## 原生应用设置

**是什么**：插件详情页由宿主渲染“Todo 偏好”，配置默认优先级和默认筛选。

**配置与开发**：在 [server/server.js](../plugins/mcp-app-tester/server/server.js) 声明能力并注册读写工具；字段用 `zod/v4` 定义。`db`、`readSettings`、`settingsLayout` 沿用同文件的存储和布局定义。

```js
import * as z from "zod/v4";

const Settings = z.strictObject({
  default_priority: z.enum(["low", "normal", "high"]).meta({ title: "默认优先级" }),
  default_filter: z.enum(["all", "active", "done"]).meta({ title: "打开时的默认筛选" })
});
const extensions = { "openai/settings": {
  readTool: "read_todo_settings", updateTool: "update_todo_settings" // 宿主调用这两个工具
} };
server.server.registerCapabilities({ extensions, experimental: extensions }); // 兼容旧协议

server.registerTool("read_todo_settings", {
  inputSchema: z.object({}), annotations: { readOnlyHint: true },
  _meta: { ui: { visibility: ["app"] } } // 供宿主设置面板调用
}, async () => result({
  schema: z.toJSONSchema(Settings), // 字段类型、枚举和标题
  values: Settings.strip().parse(readSettings()), // 当前值，去掉内部版本字段
  layout: settingsLayout // 分组与字段顺序
}));

server.registerTool("update_todo_settings", {
  inputSchema: z.strictObject({
    set: Settings.partial().refine(set => Object.keys(set).length > 0, "请至少更改一项设置")
  }),
  _meta: { ui: { visibility: ["app"] } }
}, async ({ set }) => {
  db.exec("BEGIN IMMEDIATE"); // 事务内读取最新值，只合并提交的字段
  try {
    const previous = readSettings();
    const next = { ...previous, ...set };
    if (next.default_priority !== previous.default_priority || next.default_filter !== previous.default_filter) {
      next.revision++;
      db.prepare("INSERT INTO todo_settings VALUES (1,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value")
        .run(JSON.stringify(next));
    }
    db.exec("COMMIT");
    return result({ values: Settings.strip().parse(next) });
  } catch (error) { db.exec("ROLLBACK"); throw error; }
});
```

**使用**：进入插件详情页 → “Todo 偏好”。默认优先级用于新草稿和提交后清空的表单；默认筛选在打开卡片时应用，已有草稿和当前手动筛选保留。

**参考**：[设置定义与存储](../plugins/mcp-app-tester/server/server.js) · [前端应用偏好](../plugins/mcp-app-tester/web/app.js) · [设置规范](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md#structured-settings)

![mcp-app-setting.png](./.assets/mcp-app-setting.png)

## `@` 搜索引用任务

**是什么**：用户在聊天输入框搜索并引用具体任务，模型通过稳定 ID 确定目标。

**配置与开发**：在 [server/server.js](../plugins/mcp-app-tester/server/server.js) 注册搜索工具和任务资源；依赖 MCP Server 的 `ResourceTemplate` 与 Zod。

```js
import { ResourceTemplate } from "@modelcontextprotocol/server";
import * as z from "zod/v4";

const extensions = { "openai/mentions": { searchTool: "search_todo_mentions" } };
server.server.registerCapabilities({ extensions, experimental: extensions }); // 与 settings 等能力合并
server.registerTool("search_todo_mentions", {
  inputSchema: z.object({ query: z.string().max(200) }),
  annotations: { readOnlyHint: true }, // 引用搜索必须只读
  _meta: { ui: { visibility: ["app"] } } // 让宿主的 @ 菜单调用
}, async ({ query }) => result({
  items: readShared().todos
    .filter(todo => `${todo.title} ${todo.id}`.toLowerCase().includes(query.trim().toLowerCase()))
    .slice(0, 20).map(todo => ({
      type: "resource_link", name: todo.title, title: todo.title,
      uri: `todo://mcp-app-tester/tasks/${todo.id}`, // ID 不随改名变化
      mimeType: "application/json"
    }))
}));
server.registerResource("Todo 任务", new ResourceTemplate(
  "todo://mcp-app-tester/tasks/{id}", { list: undefined }
), { mimeType: "application/json" }, async (uri, { id }) => {
  const state = readShared();
  const task = state.todos.find(todo => todo.id === z.string().uuid().parse(id));
  if (!task) throw new Error("任务不存在");
  return { contents: [{ // 选中引用后，宿主按 URI 读取最新内容
    uri: uri.href, mimeType: "application/json", text: JSON.stringify({ task, revision: state.revision })
  }] };
});
```

**使用**：输入 `@` → 找到插件内容入口 → 搜索并选择任务 → 发送“改成高优先级”。修改前仍需读取最新状态；已删除的任务返回错误。

**参考**：[搜索与资源实现](../plugins/mcp-app-tester/server/server.js) · [引用测试](../tests/verify_todo_mentions.mjs) · [引用规范](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md#composer-at-mentions)

![mcp-app-search1.png](./.assets/mcp-app-search1.png)

![mcp-app-search2.png](./.assets/mcp-app-search2.png)

## 深链接打开并选中任务

**是什么**：点击 `codex://` 链接打开 Todo，并选中指定任务；`todo://` 资源 URI 用于读取内容。

**配置与开发**：在 [deep-link.js](../plugins/mcp-app-tester/web/deep-link.js) 生成链接，在 [web/app.js](../plugins/mcp-app-tester/web/app.js) 处理初始路径与后续通知；使用本项目的路径校验函数和 `App` 宿主上下文 API。

```js
import { taskDeepLink, taskIdFromPath } from "./deep-link.js";

document.getElementById("copy-link").onclick = async () => {
  if (!selectedId) return;
  const link = taskDeepLink(selectedId); // 函数内部编码 /tasks/<UUID>
  await navigator.clipboard.writeText(link); // codex://…/app/open_todo_app?path=…
};
async function openLinkedTask(context) {
  if (!Object.hasOwn(context, "openai/deepLink")) return;
  try {
    const id = taskIdFromPath(context["openai/deepLink"].url); // 校验 /tasks/<UUID>
    if (id === null) { selectedId = null; render(state); return; }
    render(await call("read_todo_state")); // 用最新任务列表定位
    if (!state.todos.some(todo => todo.id === id)) throw new Error("任务不存在");
    setFilter("all"); // 让被筛选隐藏的任务可见
    selectTask(id, true); // 单选、滚动并聚焦
  } catch (error) {
    selectedId = null;
    render(state); // 清空旧选择及其上下文
    console.error(error.message);
  }
}
app.onhostcontextchanged = openLinkedTask; // 合并到现有宿主上下文回调中
await app.connect();
await openLinkedTask(app.getHostContext() ?? {}); // 列表就绪后处理初始路径
```

**使用**：选中任务 → “复制链接” → 打开链接。项目处理快速切换时以最后一次链接为准；保留未保存输入，不自动提交或发消息。

**参考**：[链接生成与校验](../plugins/mcp-app-tester/web/deep-link.js) · [页面处理](../plugins/mcp-app-tester/web/app.js) · [深链接规范](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md#deep-links)

## 原生补充表单

**是什么**：工具请求宿主显示标题、优先级表单；用户提交后才新增任务。

**配置与开发**：在 [server/server.js](../plugins/mcp-app-tester/server/server.js) 注册工具，通过本项目的 [todo-form.js](../plugins/mcp-app-tester/server/todo-form.js) 适配 MCP 表单协议，Zod 校验用户输入。

```js
import { randomUUID } from "node:crypto";
import * as z from "zod/v4";
import { requestTodoForm, TodoFormContent } from "./todo-form.js";

server.registerTool("add_todo_with_form", {
  inputSchema: z.strictObject({}), // 标题、优先级由宿主表单收集
  _meta: { ui: { visibility: ["app", "model"] } }
}, async (_, context) => {
  const response = await requestTodoForm(server.server, context, readSettings().default_priority);
  if (response.resultType === "input_required") return response; // 新协议等待用户输入并续传
  if (response.action !== "accept") { // 取消、拒绝或关闭均不写入
    return result({ outcome: "cancelled", task: null, state: read(chatId(context)) });
  }
  const fields = TodoFormContent.parse(response.content); // 再次验证输入
  if (context.mcpReq.signal.aborted) throw new Error("请求已取消");
  const task = { id: randomUUID(), ...fields, completed: false, created_at: new Date().toISOString() };
  const updated = mutate(context, "shared", state => { state.todos.unshift(task); }); // 提交后才开启写事务
  return result({ outcome: "created", task, state: updated.structuredContent });
});
```

| 协议 | `requestTodoForm` 的处理 |
| --- | --- |
| MCP `2026-07-28` 及以后 | 返回 `input_required`，从 `context.mcpReq.inputResponses.todo_details` 读取续传答案 |
| 旧协议＋OpenAI 表单扩展 | `openai/elicitation/create` |
| 旧协议＋标准表单 | `context.mcpReq.elicitInput`（`elicitation/create`） |

**使用**：说“用原生补充表单新增一条待办”，无需先开卡片。提交后新增一项；取消保留已有草稿。

**参考**：[工具注册](../plugins/mcp-app-tester/server/server.js) · [协议与字段定义](../plugins/mcp-app-tester/server/todo-form.js) · [表单规范](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md#openai-form-elicitation)

## 安装后引导

**是什么**：插件安装后提供 Setup／开始使用入口，由技能介绍用法并打开应用。

**配置与开发**：在 [plugin.json](../plugins/mcp-app-tester/plugin.json) 合并下列字段；路径相对插件根目录，宿主负责调用技能。

```json
{
  "extensions": {
    "com.openai": {
      "onboardingSkill": "./skills/setup/SKILL.md"
    }
  }
}
```

在 [skills/setup/SKILL.md](../plugins/mcp-app-tester/skills/setup/SKILL.md) 编写步骤：

```markdown
---
name: setup
description: Todo 插件的首次使用引导。
disable-model-invocation: true
---

1. 介绍共享待办、聊天草稿和卡片选择的范围。
2. 调用 open_todo_app，参数为 {}，只读打开应用。
3. 说明如何选中任务、发送要求及使用原生补充表单。
```

**使用**：安装后主动点击 Setup／开始使用，或输入 `$mcp-app-tester:setup`。安装本身不执行引导；`disable-model-invocation: true` 表示需显式运行。

**参考**：[插件清单](../plugins/mcp-app-tester/plugin.json) · [完整引导技能](../plugins/mcp-app-tester/skills/setup/SKILL.md) · [引导规范](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md#plugin-onboarding)

## 数据存储与同步

**是什么**：共享任务和偏好持久化到 SQLite，草稿按聊天隔离，选择与未保存输入留在当前页面。

**配置与开发**：在 [mcp.json](../plugins/mcp-app-tester/mcp.json) 的 `mcpServers.todo_ui.env.TESTER_DATA_DIR` 设置数据目录的绝对路径；[server/server.js](../plugins/mcp-app-tester/server/server.js) 使用 Node.js 内置 SQLite。

```js
import { DatabaseSync } from "node:sqlite"; // Node.js 24+，无需额外 SQLite 包
import { join, isAbsolute } from "node:path";
import { mkdirSync } from "node:fs";

const directory = process.env.TESTER_DATA_DIR;
if (!directory || !isAbsolute(directory)) throw new Error("TESTER_DATA_DIR 必须是绝对路径");
mkdirSync(directory, { recursive: true });
const db = new DatabaseSync(join(directory, "todos.sqlite3")); // 建表与迁移见参考源码
```

| 数据 | 保存位置 | 范围 |
| --- | --- | --- |
| 待办列表 | `todos.sqlite3` → `todo_list` | 各聊天共享 |
| 表单草稿 | 同库 → `todo_chats` | 按 `context.mcpReq._meta.threadId` 隔离，兼容 `openai/session` |
| 应用设置 | 同库 → `todo_settings` | 各聊天共享 |
| 选中任务、未保存输入 | 前端内存 | 当前卡片 |

**使用**：换机器时修改数据目录。草稿写入携带 `expected_draft_revision`，任务修改携带 `expected_revision`；发生冲突后重新读取，缺少聊天标识时拒绝草稿读写。

**参考**：[数据目录配置](../plugins/mcp-app-tester/mcp.json) · [建表、迁移与版本检查](../plugins/mcp-app-tester/server/server.js) · [页面同步](../plugins/mcp-app-tester/web/app.js)

## 构建与更新

**是什么**：用 `esbuild` 打包服务端和前端，再由插件的 MCP 配置启动服务。

**配置与开发**：[scripts/build-mcp-app.js](../scripts/build-mcp-app.js) 把 `web/app.js` 及依赖合入 `web/dist/index.html`，把服务端打包为 `server/index.mjs`。[mcp.json](../plugins/mcp-app-tester/mcp.json) 指向该入口：

```json
{
  "mcpServers": {
    "todo_ui": {
      "type": "stdio",
      "command": "node",
      "args": ["${PLUGIN_ROOT}/server/index.mjs"],
      "env": { "TESTER_DATA_DIR": "/absolute/path/to/project/.tester-data" }
    }
  }
}
```

**使用**：先把示例数据路径换成本机绝对路径，再在项目根目录执行：

```sh
npm ci                                      # 安装锁定版本依赖
npm run build:mcp-app                        # 生成服务与自包含 HTML
npm run test:mcp-app                         # 用临时数据验证协议与功能
codex plugin marketplace add .              # 首次使用时注册本地市场
codex plugin add mcp-app-tester@codex-plugin-tester # 安装或刷新插件
```

本地预览用 `npm run preview:mcp-app`。更新后若仍加载旧版，用 `⌘Q` 完全退出 Codex 再重开；入口和能力以客户端实际显示为准。

**参考**：[构建脚本](../scripts/build-mcp-app.js) · [命令定义](../package.json) · [MCP 启动配置](../plugins/mcp-app-tester/mcp.json) · [协议测试](../tests/verify_mcp_app.mjs) · [预览宿主](../tests/preview_mcp_app.mjs)
