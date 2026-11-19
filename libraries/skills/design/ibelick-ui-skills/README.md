# UI Skills 速查

[ibelick/ui-skills](https://github.com/ibelick/ui-skills) 是一个面向设计工程的技能平台，包含作者自己的技能、收录其他作者技能的注册表，以及用于查询和获取技能内容的网站、CLI 和 MCP 服务。

- 打磨已有界面的间距、层级、排版和布局。
- 检查与修复可访问性、页面元数据和动画性能问题。
- 审查界面与项目设计规范的一致性，生成改进计划。
- 从源码或公开网站提取设计语言，创建 `DESIGN.md`。
- 用交互画布比较组件和设计方案，或制作带设备外框的展示图。

它适合 Web App、组件和官网的设计工程工作。不同技能的职责不同：有的直接实现，有的只审查或写计划。

## 安装与接入

### CLI：按需查询技能

在目标项目中运行，使用 CLI 需要 Node.js 22.19.0+ 和网络：

```bash
cd /path/to/your-project
npx ui-skills start
npx ui-skills categories
npx ui-skills list --category motion
npx ui-skills get baseline-ui
```

| 命令 | 作用 |
| --- | --- |
| `start` | 输出 `ui-skills-root` 路由技能的完整说明。 |
| `categories` | 列出技能类别。 |
| `list --category <category>` | 列出指定类别中的候选技能。 |
| `get <slug>` | 输出所选技能的完整内容。 |

`start` 和 `get` 向终端输出文本，不会把技能安装到项目，也不会独自开始改代码。需要由 Agent 阅读输出并执行；分类和技能标识应以查询结果为准，上面的 `motion` 与 `baseline-ui` 是独立示例。

### 本地安装：保存仓库中的技能

如果希望将作者自己的技能安装到项目，可使用 skills CLI：

```bash
cd /path/to/your-project
npx skills@latest add ibelick/ui-skills
```

按提示选择技能、Agent 和项目级安装。此方式安装仓库中实际包含的技能，不会把注册表收录的所有第三方技能一起下载。第三方技能所需的配套文件和工具仍需按各自要求准备。

### MCP：让 Agent 通过工具查询

在支持远程 MCP 的客户端中添加服务地址：

```text
https://www.ui-skills.com/mcp
```

| 工具 | 作用 |
| --- | --- |
| `list_skills` | 查询注册表中的技能，支持可选的关键词 `query`。 |
| `get_skill` | 用 `name` 获取技能内容，支持名称、slug 或作者/slug，如 `ibelick/baseline-ui`。 |

MCP 与 CLI 面向同一套技能目录。连接后 Agent 可通过工具发现和加载技能，实际的界面实现、文件修改和验证仍由 Agent 完成。

## 原理

`ui-skills-root` 是路由入口，其流程是：

1. **理解目标**：判断是否属于 UI 任务，结合需求和项目技术栈选择类别。
2. **查询候选**：查看类别中的技能，优先选择具体、适合当前技术栈的技能。
3. **加载内容**：通常只加载一个技能；确有多个需求时可选两个，广泛审查最多三个。
4. **执行任务**：读取完整技能说明后继续工作，并遵循所选技能的职责与交付方式。

候选来自整个注册表，既包含 ibelick 自己的技能，也包含 Emil Kowalski 等其他作者的技能。它通过文字指令引导 Agent 查询和选择，并非独立运行的自动调度程序。

仓库的主要结构如下：

```text
ui-skills/
├── skills/                  # 作者自己的技能及配套参考
│   ├── ui-skills-root/      # 路由入口
│   ├── baseline-ui/         # 界面基础打磨
│   ├── improve-ui/          # 设计审查与实施计划
│   └── ...
├── bin/                     # CLI：start、categories、list、get
├── src/
│   ├── data/registry.ts     # 本仓库与第三方技能的注册表
│   ├── lib/mcp-server.ts    # MCP 工具实现
│   └── pages/              # 网站、技能页面和接口
├── scripts/                 # 注册表维护与构建脚本
└── tests/                   # 平台自身的测试
```

## 分类

注册表按主题分类，一个技能可以同时属于多个分类。以下分类标识可用于 `npx ui-skills list --category <分类>`；覆盖作者自己的技能及收录的第三方技能。

### 设计工程核心分类

| 分类 | 适合处理的工作 |
| --- | --- |
| `accessibility` | 键盘操作、焦点、语义标签、对比度及无障碍审查。 |
| `motion` | 动画、过渡、入场顺序和交互动效时序。 |
| `systems` | 设计系统、组件体系、设计规范和可复用的界面基础。 |
| `visual` | 页面视觉方向、信息层级、版式和整体观感。 |
| `interaction` | 微交互、手势、状态反馈和操作行为。 |
| `performance` | 渲染、资源体积和运行时性能优化。 |
| `craft` | 间距、组件细节、视觉打磨和交付质量。 |
| `taste` | 风格判断、审美方向和减少模板化设计。 |
| `typography` | 字体系统、字号层级、行距和可读性。 |
| `color` | 配色、颜色系统和对比度策略。 |
| `3d` | 空间界面、实时图形和三维视觉场景。 |

### 前端工程与技术栈分类

| 分类 | 适合处理的工作 |
| --- | --- |
| `frontend` | 通用前端界面实现和组件开发。 |
| `architecture` | 项目结构、组合方式和代码架构。 |
| `frameworks` | 前端框架的组件、路由、渲染和集成。 |
| `shadcn-ui-development` | shadcn/ui 组件选择、组合、主题和迁移。 |
| `testing` | 界面质量检查、测试和回归预防。 |
| `debugging` | 问题复现、诊断和根因分析。 |
| `code-quality` | 可维护性审查和代码结构清理。 |
| `tooling` | CLI、构建工具和开发工作流。 |
| `video` | 视频编排、时间轴和视觉叙事。 |
| `nextjs`、`nuxt`、`vue` | 对应框架的界面、渲染和工程实践。 |
| `react-native`、`swiftui` | 原生移动应用的界面与实现。 |
| `threejs` | Three.js 渲染、材质、交互和着色器。 |
| `remotion` | 使用 React 编排和生成视频。 |

例如，动画卡顿可以先查 `performance` 或 `motion`；表单键盘操作问题查 `accessibility`；想让页面更有设计感则查 `visual`、`craft` 或 `taste`。实时分类以 `npx ui-skills categories` 的输出为准。

## 主要技能

以下是作者自有技能及其在本地源码注册表中的分类：

| 技能 | 用途 | 分类 |
| --- | --- | --- |
| `ui-skills-root` | 根据任务选择技能、加载内容并继续处理。 | `systems`、`tooling`、`architecture` |
| `baseline-ui` | 快速检查和打磨间距、层级、字体与布局。 | `systems`、`visual`、`craft` |
| `fixing-accessibility` | 检查标签、键盘导航、焦点、对比度和表单提示。 | `accessibility`、`testing`、`frontend` |
| `fixing-metadata` | 检查与修复标题、描述、canonical 和社交分享信息等。 | `architecture`、`frontend`、`tooling` |
| `fixing-motion-performance` | 检查与修复动画掉帧、布局抖动和渲染性能问题。 | `motion`、`performance`、`frontend` |
| `improve-ui` | 依据项目自身设计证据审查界面，只输出发现与选定的实施计划。 | `visual`、`systems`、`frontend` |
| `create-design-md` | 从产品源码或公开网站创建、更新 `DESIGN.md`。 | `systems`、`tooling`、`visual` |
| `component-canvas` | 在可平移和缩放的画布中展示已有组件及变体。 | `systems`、`interaction`、`frontend` |
| `create-canvas` | 创建用于探索、比较和迭代方案的自由画布。 | `systems`、`interaction`、`frontend` |
| `device-frames` | 将截图、网页、组件或视频放进设备外框。 | `visual`、`frontend`、`video` |

`baseline-ui` 对 Tailwind 和组件原语等有明确偏好，使用时应说明现有技术栈和约束。`improve-ui` 默认不修改产品源码，计划写入 `design-plans/`；`create-design-md` 只修改设计文档。

## 用法

不确定该用哪个技能时，可以让 Agent 读取路由说明并按需选择：

```text
请运行 npx ui-skills start 并阅读输出，按其中的流程选择合适的技能。

目标：优化当前 Todo List 的移动端交互和可访问性。
保留现有技术栈与业务功能，重点检查任务添加、完成、筛选、键盘操作和焦点反馈。
获取并阅读所选技能的完整说明后继续工作，完成后说明修改及验证结果。
```

已经知道需要哪个技能时，可以直接获取其内容：

```text
请运行 npx ui-skills get fixing-accessibility 并阅读输出，
检查并修复当前任务表单的可访问性问题，保持改动范围集中在表单交互与语义。
```

已经连接 MCP 时，可以改用：

```text
请通过 UI Skills MCP 查询适合当前任务的技能，获取完整说明后，
检查并修复当前页面的动画性能问题。沿用现有动画库，不要虚构性能测试结果。
```

更多分类与技能见 [ui-skills.com](https://www.ui-skills.com/)，界面设计经验可参考 [Playbook](https://www.ui-skills.com/playbook)。
