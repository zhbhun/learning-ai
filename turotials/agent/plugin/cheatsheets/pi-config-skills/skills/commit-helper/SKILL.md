---
name: commit-helper
description: 按约定式提交（Conventional Commits）从暂存区改动生成 git commit 信息。当用户要求提交代码、写 commit message 或整理暂存改动时使用。
license: MIT
---

# Commit Helper

1. 运行 `git diff --staged` 查看暂存区改动；暂存区为空时提示用户先 `git add`。
2. 归类改动类型：`feat` / `fix` / `refactor` / `docs` / `chore`。
3. 生成一行 `<type>: <summary>`（不超过 72 字符），必要时在正文补充动机与影响范围。
4. 先输出建议的 commit 信息，等用户确认后再执行 `git commit`。
