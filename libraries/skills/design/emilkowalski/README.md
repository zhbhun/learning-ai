# Emil Kowalski Skills 速查

[emilkowalski/skills](https://github.com/emilkowalski/skills) 是一组面向设计师和前端工程师的 Agent Skills，主要帮助助手设计、实现和审查界面的交互细节与动画。

- 为按钮、弹窗、抽屉、列表等组件设计和实现动效。
- 审查已有动画，寻找性能问题、多余动效或适合增加反馈的位置。
- 打磨 Web App 的交互细节和移动端体验。
- 为单个界面组件制作多个可切换的原型方案。
- 使用边界数据检查界面，或整理项目中的设计偏好。

这组技能侧重**界面交互和动效打磨**，适合已有产品或具体组件，也可以用于新界面的实现；它不是完整的页面模板或设计素材库。

## 安装

进入目标项目，执行仓库提供的安装命令：

```bash
cd /path/to/your-project
npx skills@latest add emilkowalski/skills
```

按提示选择需要的技能、Agent 和项目级安装。安装后新开 Agent 会话，即可在任务中指定技能。各技能的说明和示例可在 [aiforui.dev/skills](https://aiforui.dev/skills) 查看。

## 原理

这组技能把作者的界面设计和动画经验拆成可单独使用的工作流程：

1. **明确任务**：区分新增动画、审查已有动效、优化性能或探索组件方案。
2. **了解现状**：查看项目的技术栈、现有组件、动效与设计规范。
3. **处理具体问题**：按技能职责实现交互、提出审查意见，或生成不同方案供比较。
4. **检查体验**：结合任务检查操作反馈、移动端表现和减少动态效果偏好。

各技能职责不同：`animate` 负责实现具体动画；`review-animations` 负责审查；`improve-animations` 默认扫描项目并输出改进计划，不直接修改源代码。

## 主要技能

| 技能 | 用途 |
| --- | --- |
| `emil-design-eng` | 通用界面打磨，关注悬停、按压、弹出层和过渡等细节。 |
| `animate` | 从零设计并实现具体动画，考虑是否需要动效、时长和缓动方式。 |
| `animate-expo` | 为 React Native / Expo 实现动画、手势和页面转场。 |
| `review-animations` | 审查已有动画并指出问题。 |
| `improve-animations` | 扫描项目中的动画，输出按优先级排列的改进计划。 |
| `find-animation-opportunities` | 寻找适合添加动效的位置，也指出不需要动画的位置。 |
| `remove-animations` | 查找并移除多余或影响操作的动画。 |
| `choreograph` | 协调多个元素的动画顺序和节奏。 |
| `animation-performance` | 排查动画掉帧和性能问题。 |
| `animation-vocabulary` | 用更准确的术语描述和讨论动效。 |
| `prototype` | 为一个 UI 组件制作多个可切换的交互方案。 |
| `gestures` | 实现拖动、滑动和抽屉等手势交互。 |
| `mobile-native` | 优化移动网页的安全区、点击、输入和视口等体验。 |
| `break-ui` | 使用长文本、空列表、大数字等边界数据检查界面。 |
| `apple-design` | 参考 Apple 的界面设计和流畅动效原则。 |
| `pick-ui-library` | 根据需求选择合适的 UI 库。 |
| `learn-taste` | 将会话中的设计修改意见整理到项目的 `DESIGN.md`。 |
| `ask-emil` | 根据问题推荐合适的技能或技能组合。 |
| `ask-sonner` | 协助使用 Sonner 提示消息组件。 |

## 用法

在已安装技能的项目中打开 Codex，描述具体组件、期望效果和约束，例如：

```text
使用 emil-design-eng 优化当前 Todo List 的交互细节。

重点检查添加任务、完成任务、按钮按压和筛选切换的反馈。
保留现有布局、功能和技术栈；动效应简洁，并支持减少动态效果偏好。
完成后检查桌面和手机上的交互，说明改动和验证结果。
```

如果想先审查项目动效并得到实施计划：

```text
使用 improve-animations 审查当前项目的动画。
按影响和优先级列出问题，并为每项给出可执行的改进计划。
```

如果需要先比较方案，可显式指定 `prototype`，例如让它为任务卡片制作三种可切换的交互原型，再选择合适的一种。根据任务选用具体技能，比同时启用所有技能更容易判断效果。
