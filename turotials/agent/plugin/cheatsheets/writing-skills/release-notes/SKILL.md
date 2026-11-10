---
name: release-notes
description: 根据 git log 与版本标签生成发布说明草稿。当用户提到发布说明、changelog 或版本总结时使用。
license: MIT
metadata:
  author: acme
  version: "1.0"
---

把一段时间内的提交整理成一份发布说明草稿。

## 步骤

1. 运行 scripts/collect-changes.sh，获取自上一个标签以来的提交列表与变更文件。
2. 按「新增 / 修复 / 破坏性变更」三组归类提交。
3. 套用 assets/release-template.md 的骨架，逐组填写条目。
4. 按 references/FORMAT.md 的措辞规则润色每一条。

## 边界

- 用户指定了版本范围时使用该范围；未指定时从最新标签到 HEAD。
- 提交信息本身含糊时，在草稿中标注「待确认」，不要替作者编造意图。
