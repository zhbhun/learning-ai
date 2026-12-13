---
name: hello
description: 当用户要求查看 Tester · Hooks 插件的实验说明、日志位置或版本时使用。
---

# Hook 实验说明

读取本技能目录下的 `../../.codex-plugin/plugin.json`，返回插件名称和版本。
说明本课的 `Stop` Hook 在回复结束时自动向指定项目的 `.tester-data/hooks.jsonl` 追加时间、事件名、会话和回合 ID。
提示首次运行须在 Codex 的 Hook 审阅入口信任该插件的 Hook；CLI 入口为 `/hooks`。
实际是否执行应通过 Hook 状态和日志核对；本说明 Skill 的运行本身不证明自动触发成功。
