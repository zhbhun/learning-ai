# Skills

[返回项目首页](../README.md)

Skill 定义触发条件与执行步骤，可以编排宿主已经提供的文件、终端和 MCP 工具。

```text
plugins/skill-tester/skills/report/
├── SKILL.md
└── agents/openai.yaml
```

### SKILL.md

[实际文件](../plugins/skill-tester/skills/report/SKILL.md)。最小示例：

```markdown
---
name: report
description: 当用户需要整理插件实验报告时使用。
---

提取实验名称、检查项、预期、实际结果和证据。
缺少必要信息时先询问，再按表格输出报告。
```

| 内容 | 作用 |
| --- | --- |
| `name` | 技能名；本例完整调用名为 `skill-tester:report` |
| `description` | 触发条件，供模型判断何时使用 |
| 正文 | 执行步骤、输入要求和输出格式 |

Codex 先发现技能名称和描述，选中技能后再加载正文。

### agents/openai.yaml

[实际文件](../plugins/skill-tester/skills/report/agents/openai.yaml)：

```yaml
interface:
  display_name: "测试报告"
  short_description: "汇总插件测试结果"
  default_prompt: "整理这些插件测试结果"
policy:
  allow_implicit_invocation: false
```

这是单个 Skill 的可选配置，与插件清单的 `interface` 分开。

| 字段 | 作用 |
| --- | --- |
| `display_name` | Skill 选择器里的显示名称 |
| `short_description` | Skill 简介 |
| `default_prompt` | Skill 默认提示文本 |
| `allow_implicit_invocation: false` | 需显式点名或在选择器中选中 |
| `allow_implicit_invocation: true` | 允许根据自然语言请求自动选用 |

显式调用：

```text
$skill-tester:report 帮我整理一份实验报告。
```

自然语言触发还取决于技能描述与调用策略。修改后重新安装对应插件。[官方 Skill 说明](https://developers.openai.com/plugins/build/skills)
