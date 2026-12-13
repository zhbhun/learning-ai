# 脚本与资源

[返回项目首页](../README.md)

```text
plugins/skill-resource-tester/skills/stats/
├── SKILL.md
├── scripts/stats.py
├── references/rules.md
└── assets/summary.md
```

| 目录 | 用途 | 本项目示例 |
| --- | --- | --- |
| `scripts/` | 确定性计算或文件处理代码 | 数量、总和、平均值 |
| `references/` | 按需读取的规则与参考资料 | 平均值大于等于 20 为“高” |
| `assets/` | 用于生成输出的模板与素材 | 数值统计 Markdown 表格 |

这些文件由 SKILL.md 明确引用后使用，放入目录本身不会自动执行。路径相对 Skill 目录；安装后使用包内资源。

[Skill 指令](../plugins/skill-resource-tester/skills/stats/SKILL.md) · [脚本](../plugins/skill-resource-tester/skills/stats/scripts/stats.py) · [规则](../plugins/skill-resource-tester/skills/stats/references/rules.md) · [模板](../plugins/skill-resource-tester/skills/stats/assets/summary.md)

直接运行脚本：

```sh
python3 plugins/skill-resource-tester/skills/stats/scripts/stats.py '[10,20,30]'
```

```json
{"count": 3, "sum": 60.0, "average": 20.0}
```

通过 Skill 调用：

```text
$skill-resource-tester:stats 统计 [10,20,30]。
```

脚本提供计算值，参考文件提供分级规则，模板提供输出布局。[附带资源说明](https://developers.openai.com/plugins/build/skills#add-supporting-resources)
