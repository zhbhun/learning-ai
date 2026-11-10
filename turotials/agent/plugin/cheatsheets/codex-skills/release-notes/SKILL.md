---
name: release-notes
description: 根据上次发布以来的 git 提交整理发布说明（changelog）。当用户要求起草发布说明、release notes 或版本摘要时使用；不用于改写单条提交信息。
---

# 发布说明整理

按以下步骤从仓库历史生成发布说明：

1. 确定上一个发布点：优先用 `git describe --tags --abbrev=0`；仓库没有标签时，改用当前分支与主分支的分叉点。
2. 运行 `git log --oneline <上次发布点>..HEAD` 列出提交。
3. 按 Added / Fixed / Changed 三类归组，每条一行，保留短提交哈希便于追溯。
4. 输出 Markdown 列表；只归类提交信息里写明的内容，不推断未提及的改动。

没有可归组的提交时，直接说明"本次发布没有可写入的变更"，不要编造条目。
