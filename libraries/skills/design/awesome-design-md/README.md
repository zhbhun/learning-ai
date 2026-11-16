# Awesome DESIGN.md 速查

[Awesome DESIGN.md](https://github.com/VoltAgent/awesome-design-md) 收集了对不同网站视觉语言的分析，将颜色、字体、间距、组件和布局规则整理成 `DESIGN.md`，供编程助手生成或改造界面时参考。

- 为官网、产品介绍页或落地页选择视觉方向。
- 参考现有产品的视觉语言，设计 Web 界面或原型。
- 为多页面项目提供统一的配色、排版和组件参考。
- 改造已有页面时，为视觉调整提供共同依据。

它是**设计规范文件集合**，不是 Agent Skill 或现成组件库。规范由仓库维护者根据公开网站独立分析，不代表品牌官方发布；具体界面和功能仍需由助手实现。

## 获取设计规范

1. 从[仓库分类列表](https://github.com/VoltAgent/awesome-design-md#collection)或 [getdesign.md](https://getdesign.md/) 选择一个设计，例如 [Linear](https://getdesign.md/linear.app/design-md) 或 [Vercel](https://getdesign.md/vercel/design-md)。
2. 下载所选 `DESIGN.md`，或从仓库复制其内容，保存到目标项目中。
3. 在提示词里明确要求助手读取该文件；已有项目应先检查是否存在同名文件，避免覆盖。

例如，Linear 页面提供以下命令，在目标项目根目录运行：

```bash
cd /path/to/your-project
npx getdesign@latest add linear.app
```

也可以直接打开仓库中的 [Linear DESIGN.md](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/linear.app/DESIGN.md)，手动复制到项目根目录，无需安装 Skill。

## 原理

1. **选择参考**：按产品类型和视觉偏好，选择一份网站设计分析。
2. **提供规范**：将 `DESIGN.md` 放入项目，并指定需要参考的颜色、排版、间距或组件规则。
3. **结合需求实现**：助手读取规范，结合项目技术栈和业务内容编写页面或应用界面。
4. **检查与调整**：在浏览器中检查响应式布局、可读性和交互，再按项目品牌调整。

仓库的主要结构：

```text
awesome-design-md/
├── README.md                 # 设计规范分类与入口
├── design-md/                # 各网站的设计分析
│   ├── linear.app/DESIGN.md  # Linear 视觉语言分析
│   ├── vercel/DESIGN.md      # Vercel 视觉语言分析
│   └── ...                   # 其他网站
├── CONTRIBUTING.md           # 贡献说明
└── LICENSE                   # 仓库许可证
```

`DESIGN.md` 是普通 Markdown 文档，是否自动加载取决于 Agent 和项目配置。实际使用时在任务中写明文件路径更可靠。

## 用法

将选中的规范保存为目标项目的 `DESIGN.md`，然后向 Codex 等助手描述任务，例如：

```text
请先阅读项目根目录的 DESIGN.md，参考其中的配色、排版、间距和组件规则，
为 Patchwise 实现一个产品官网。

产品背景：
- Patchwise 是一款虚构的 AI 代码审查工具。
- 面向小型软件开发团队，帮助开发者理解代码变更并发现潜在问题。
- 目标读者是开发者和技术负责人；主要行动是申请试用。

要求：
1. 使用项目现有技术栈；如果项目为空，使用 HTML、CSS 和 JavaScript。
2. 包含首屏、功能展示、工作流程和申请试用区域。
3. 文案使用简体中文，不要编造客户、评价、价格或统计数据。
4. 试用表单仅作本地演示，明确标注，不要假装已提交。
5. 适配桌面和手机，检查键盘操作和页面交互。
6. 参考设计原则，不使用参考品牌的名称、Logo 或原网站文案。
```

改造已有页面时，可以明确需要保留的内容：

```text
请先阅读 DESIGN.md，参考它的配色和排版优化当前页面。
保留现有技术栈、品牌名称、文案事实和业务功能；完成后检查桌面和手机布局。
```

规范中可能提到品牌专有字体或素材；使用时应确认授权，缺少字体时可指定可用的替代字体。若项目已有品牌规范，应明确哪些规则优先。
