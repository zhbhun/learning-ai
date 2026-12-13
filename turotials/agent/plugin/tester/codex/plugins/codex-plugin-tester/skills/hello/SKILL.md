---
name: hello
description: 当用户要求 Tester . Codex Plugins（codex-plugin-tester 插件）自我介绍或检查该插件当前实验阶段时使用。
---

# 插件自我介绍

1. 读取本 Skill 所属插件的 `.codex-plugin/plugin.json`（相对本 Skill 目录为 `../../.codex-plugin/plugin.json`），取得 `name` 和 `version`。
2. 用下面的固定格式回复，将占位符替换为读取到的值，其余行保持原样：

```text
插件：<name>
版本：<version>
实验阶段：01 安装与更新
实验标记：CPT-R01-CODEX-A
清单格式：Codex 兼容格式
当前能力：自我介绍 Skill
```

清单无法读取或缺少字段时，说明具体问题，结束本次实验。用户另有明确要求时按用户要求调整。

本实验的完成条件是实际读取清单后返回上述内容。只介绍当前已提供的能力；其他实验由使用者另行发起。
