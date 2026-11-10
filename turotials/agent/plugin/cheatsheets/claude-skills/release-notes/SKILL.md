---
# 与 2.1 / 3.1 中的 release-notes 是同一个技能：这里展示它的 Claude Code 版本。
# name / description 来自 Agent Skills 标准；其余字段全部是 Claude Code 专有扩展。
name: release-notes
description: 根据 git 提交与版本标签生成发布说明草稿。当用户提到发布说明、changelog 或版本总结时使用。
# when_to_use 追加在 description 之后，一并参与自动调用匹配（两者合计在技能列表截断至 1536 字符）。
when_to_use: 需要整理两个版本之间的变更、起草 release notes 或 changelog 时使用；仅改写单条提交信息不适用。
# / 自动补全里显示的参数提示。以 [ 开头必须加引号，否则会被 YAML 解析成数组，导致整个 frontmatter 字段全空。
argument-hint: "[提交范围]，如 v1.2.0..HEAD"
# 命名位置参数：用户传入的第一个参数以 $range 替换进正文。
arguments: range
# 调用当轮免审批的工具；${CLAUDE_SKILL_DIR} 指向本 SKILL.md 所在目录。
# 第三条是技能目录自带脚本时的预批写法（完整脚本见 2.1 范例的 scripts/collect-changes.sh）。
allowed-tools: Bash(git log:*) Bash(git describe:*) Bash(${CLAUDE_SKILL_DIR}/scripts/collect-changes.sh *)
---

# 发布说明整理

为提交范围 `$range` 生成发布说明草稿：

1. 运行 `git log --oneline $range` 列出提交；范围无法确定时，先用 `git describe --tags --abbrev=0` 找到上一个发布点。
2. 按「新增 / 修复 / 破坏性变更」三组归类提交，每条一行，保留短提交哈希。
3. 直接输出 Markdown 草稿；不要提交、不要写文件。

## 边界

- 提交信息含糊时，在草稿中标注「待确认」，不要替作者编造意图。
- 本技能不用于改写单条提交信息。
