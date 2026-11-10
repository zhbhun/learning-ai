#!/usr/bin/env bash
# 输出上一个标签以来的提交与变更文件统计，供 SKILL.md 第 1 步调用。
set -euo pipefail

if git describe --tags --abbrev=0 >/dev/null 2>&1; then
  base=$(git describe --tags --abbrev=0)
else
  base=$(git rev-list --max-parents=0 HEAD)
fi

echo "自 ${base} 以来的提交："
git log --oneline "${base}..HEAD"

echo
echo "变更文件统计："
git diff --stat "${base}..HEAD"
