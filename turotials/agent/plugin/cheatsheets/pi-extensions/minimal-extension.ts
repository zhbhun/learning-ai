/**
 * 最小 pi 扩展：一个自定义工具 + 一个 tool_call 事件处理。
 *
 * 演示内容：扩展通过默认导出工厂函数拿到 ExtensionAPI（惯用名 pi），
 * 用 registerTool 注册 LLM 可调用的工具，用 pi.on 订阅事件拦截危险命令。
 *
 * 前置状态：无特殊前置；工具参数用 TypeBox schema 声明，由 pi 校验。
 *
 * 运行方式：
 *   pi -e ./minimal-extension.ts   # 临时加载，仅本次会话
 *   # 或复制到 ~/.pi/agent/extensions/ 自动加载（改动后 /reload）
 *
 * 会话内操作与预期结果：
 *   1. 问模型"现在几点"——模型调用 datetime 工具，工具结果出现在会话中；
 *   2. 让模型执行含 rm -rf 的 bash 命令——弹出确认框，拒绝后
 *      该次 tool_call 被阻断，模型收到 reason 中的拒绝原因。
 *
 * 阅读主线：先看默认导出工厂，再看注册工具的 schema 与 execute，
 * 最后看 tool_call 事件里的确认与阻断返回值。
 */
import { Type } from "typebox";
import { isToolCallEventType } from "@earendil-works/pi-coding-agent";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
  // 注册自定义工具：parameters 用 TypeBox 声明，pi 按 JSON Schema 校验并宽松强转
  pi.registerTool({
    name: "datetime",
    label: "Datetime",
    description: "获取当前日期时间，可指定 IANA 时区（如 Asia/Shanghai）。",
    parameters: Type.Object({
      timezone: Type.Optional(
        Type.String({ description: "IANA 时区名；省略时返回 ISO 8601 的 UTC 时间" })
      ),
    }),
    async execute(_toolCallId, params) {
      const now = new Date();
      const text = params.timezone
        ? now.toLocaleString("zh-CN", { timeZone: params.timezone })
        : now.toISOString();
      // content 进模型上下文；details 供 UI 渲染与回查
      return {
        content: [{ type: "text", text }],
        details: { timezone: params.timezone ?? "UTC" },
      };
    },
  });

  // 订阅 tool_call：模型每次要调用工具前触发，返回 block 阻断本次调用
  pi.on("tool_call", async (event, ctx) => {
    // isToolCallEventType 收窄出 bash 工具的类型化 input
    if (!isToolCallEventType("bash", event)) return;
    const command = event.input.command;
    if (!command.includes("rm -rf")) return;
    // ctx.ui 提供终端对话框；print/json 等无 UI 模式应先查 ctx.hasUI
    const ok = await ctx.ui.confirm("检测到 rm -rf", `允许执行？\n${command}`);
    if (!ok) return { block: true, reason: "用户拒绝执行 rm -rf" };
  });
}
