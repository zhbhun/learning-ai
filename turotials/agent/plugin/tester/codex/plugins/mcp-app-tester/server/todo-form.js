import * as z from "zod/v4";

const Response = z.object({ action: z.enum(["accept", "decline", "cancel"]), content: z.unknown().optional() });
export const TodoFormContent = z.strictObject({ title: z.string().trim().min(1).max(200), priority: z.enum(["low", "normal", "high"]) });

export async function requestTodoForm(server, context, priority) {
  const envelope = context.mcpReq.envelope;
  const version = envelope?.["io.modelcontextprotocol/protocolVersion"] ?? server.getNegotiatedProtocolVersion();
  const capabilities = envelope?.["io.modelcontextprotocol/clientCapabilities"] ?? server.getClientCapabilities() ?? {};
  const modern = version >= "2026-07-28";
  const openaiForm = capabilities.extensions?.["openai/elicitation"]?.form !== undefined;
  const coreForm = capabilities.elicitation?.form !== undefined || (!modern && capabilities.elicitation && Object.keys(capabilities.elicitation).length === 0);
  if (!coreForm && !openaiForm) throw new Error("当前客户端不支持原生补充表单，未新增任务。请在支持表单的 Codex 桌面端重试。");
  const requestedSchema = {
    type: "object",
    properties: {
      title: { type: "string", title: "任务标题", description: "请输入 1–200 个字符。", minLength: 1, maxLength: 200 },
      priority: { type: "string", title: "优先级", oneOf: [
        { const: "low", title: "低" }, { const: "normal", title: "普通" }, { const: "high", title: "高" },
      ], default: priority },
    },
    required: ["title", "priority"],
  };
  const params = { mode: "form", message: "新增一条待办：填写标题和优先级，提交后新增；取消则不新增，也不修改已有草稿。", requestedSchema };
  if (modern) {
    if (!coreForm) throw new Error("当前客户端未声明 MCP 原生表单支持，未新增任务。");
    const responses = context.mcpReq.inputResponses;
    if (!responses || !Object.hasOwn(responses, "todo_details")) return {
      resultType: "input_required",
      inputRequests: { todo_details: { method: "elicitation/create", params: openaiForm ? {
        ...params, requestedSchema: { type: "object", properties: {} },
        _meta: { "openai/elicitation": { requestedSchema } },
      } : params } },
    };
    return Response.parse(responses.todo_details);
  }
  const options = { signal: context.mcpReq.signal, timeout: 300000 };
  return openaiForm
    ? context.mcpReq.send({ method: "openai/elicitation/create", params }, Response, options)
    : context.mcpReq.elicitInput(params, options);
}
