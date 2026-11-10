// 演示：OpenCode V2 插件的最小可用形态——注册一个自定义工具，并挂一个工具执行 hook。
// 前置：把本文件放进项目 .opencode/plugins/ 目录（自动发现），或放进被 plugins 数组声明的本地目录。
// 操作：启动 opencode，让模型调用问候工具；任意工具执行时观察 server 日志。
// 预期：模型可用工具中出现 acme_greeting；每次 read 工具执行前打印一行 [acme-tools] 日志。
// 主线：Plugin.define({ id, setup }) → ctx.tool.transform 注册工具 → ctx.tool.hook 挂钩 → cleanup 释放。
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "acme-tools",
  async setup(ctx) {
    // 注册自定义工具：先建 acme 命名空间，再添加工具；模型侧生效 ID 为 acme_greeting
    const registration = await ctx.tool.transform((editor) => {
      editor.namespace({
        name: "acme",
        description: "Customer account tools",
      })
      editor.add({
        name: "greeting",
        description: "Create a greeting for a customer",
        input: {
          type: "object",
          properties: { name: { type: "string" } },
          required: ["name"],
          additionalProperties: false,
        },
        execute: async (input, context) => {
          await context.progress({ status: "greeting" })
          return { content: `Hello ${(input as { name: string }).name}!` }
        },
      })
    })

    // 工具 hook：每个工具执行前都能检查或修改输入（console.log 为官方示例同款观察方式）
    await ctx.tool.hook("execute.before", (event) => {
      if (event.tool === "read") console.log("[acme-tools] read input:", event.input)
    })

    // cleanup：插件卸载时运行，释放本次注册
    return () => {
      registration.dispose()
    }
  },
})
