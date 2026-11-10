---
description: 只读审查当前改动，按严重程度输出发现
mode: subagent
model: anthropic/claude-sonnet-5-5#high
permissions:
  - action: edit
    resource: "*"
    effect: deny
  - action: shell
    resource: "*"
    effect: deny
  - action: shell
    resource: "git diff *"
    effect: allow
  - action: shell
    resource: "git status *"
    effect: allow
steps: 12
---

审查当前工作区的未提交改动：

1. 先用 git status 与 git diff 了解改动范围。
2. 按严重程度列出发现，每条附文件与行号。
3. 只报告，不修改任何文件。

步数用尽前未完成时，用文字总结已有发现。
