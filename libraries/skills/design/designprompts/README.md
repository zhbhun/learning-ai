# DesignPrompts 速查

[DesignPrompts](https://designprompts.dev/) 是一个面向编程助手的网页设计提示词工具。它允许先选择页面模板、视觉风格和区块，再生成提示词，交给 Codex、Claude Code 等助手在项目中实现。

- 企业官网、品牌网站、产品介绍页和活动落地页。
- SaaS、开发工具、移动应用的营销网站。
- 商店、餐厅等本地业务网站，以及活动、课程和个人作品集页面。

它主要用于**展示与转化页面**。网站上的 `Mobile app` 模板是 App 介绍页，并非完整的 App 内部界面设计方案。

## 使用前准备

免费提示词无需安装或注册：打开网站选择设计，复制提示词，再交给目标项目中的编程助手。[Start 和 Builder](https://designprompts.dev/about) 均可免费使用。

如果在设计方法中选择 TasteSkill、Anthropic Frontend Design 等第三方技能，先确认目标 Agent 能访问相应技能；网页中的选择不会自动保证技能已经安装。付费版还提供 React/Tailwind 组件和完整设计包，具体内容与价格见[官方说明](https://designprompts.dev/about)和[价格页面](https://designprompts.dev/pricing)。

## 原理

DesignPrompts 将页面结构、视觉风格和 Agent 工作方式组合成一段提示词：

1. **选择模板**：按业务选择 SaaS、开发工具、本地商家等页面结构。
2. **选择风格**：在 Look 中选择配色、字体和视觉方向，查看桌面与手机预览。
3. **调整区块**：通过 Builder 增删或排序首屏、功能、价格、FAQ 等区块，并选择布局。
4. **生成提示词**：填写产品和页面需求，设置 Agent 的确认节点、设计方法和构建方式。
5. **交给助手实现**：将提示词与真实文案、素材和技术要求一起发送给编程助手，再检查实际页面。

免费路径提供的是**设计指令**，最终代码由 Agent 在目标项目中编写；预览不保证与最终结果完全一致。模板中的客户评价、价格和统计数据可能是示例，使用前应替换或删除。

## Agent instructions 参数

这些选项影响生成的提示词，控制 Agent 的工作方式：

### Approval checkpoints：确认节点

| 选项 | 作用 |
| --- | --- |
| Approve the first screen | 先展示页面规划和首屏，确认后再完成其余部分。 |
| No checkpoints | 中途不等待设计确认，直接完成页面。 |
| Approve each step | 每个区块和主要视觉决策都先确认，再继续。 |

### Design method：设计方法

| 选项 | 作用 |
| --- | --- |
| DesignPrompts Harness | 使用网站内置的构图、排版和视觉检查指导，保留所选 Look。 |
| TasteSkill | 使用 Taste Skill 的设计流程，包括视觉方向、素材和浏览器检查。 |
| Anthropic Frontend Design | 使用 Anthropic 的前端设计技能，关注配色、排版、布局和避免模板化。 |

### Creative freedom：创作自由度

- **Bold**：保留所选风格和区块内容，同时允许 Agent 更大幅度调整构图。
- **Balanced**：更接近网站预览，在有助于页面效果时调整。

### Build approach：构建方式

| 选项 | 作用 |
| --- | --- |
| Image first | 先生成品牌视觉图和首屏效果图，再参考它们实现；无法生图时可从 HTML 原型开始。 |
| Build directly | 直接使用项目技术栈构建，再在浏览器中检查和调整。 |
| HTML prototype | 先制作并调整静态 HTML 原型，再用项目技术栈实现。 |

如果最终交付本身就是静态 HTML，可在需求中明确说明。

### Extra skills：附加技能

- **Scrollcraft**：加入滚动体验设计，可能调整区块顺序或覆盖其他设计指令；页面提示需要 Node、浏览器和 ffmpeg。
- **Emil’s animation skills**：为页面添加合适的动效，并检查动画表现和性能。

可先关闭附加技能，观察基础结果后再分别启用。第三方技能能否使用取决于 Agent 的安装和运行环境。

## 用法

1. 打开 [DesignPrompts](https://designprompts.dev/)，在 **Page template** 中选择页面类型。
2. 在 **Look** 中选择风格并查看预览；需要调整区块时点击 **Edit in Builder**。
3. 点击 **Get prompt**，填写产品名称和页面需求，按需调整 Agent instructions。
4. 点击 **Copy prompt**，在目标项目中打开 Codex，将完整提示词与业务需求一起发送。

例如，为虚构产品 Patchwise 制作官网，可以选择 `SaaS launch`，再选择喜欢的 Look。将网站生成的提示词粘贴到下面的需求之后：

```text
请根据下方的 DesignPrompts 提示词，在当前项目中实现 Patchwise 产品官网。

产品背景：
- Patchwise 是一款虚构的 AI 代码审查工具。
- 面向小型软件开发团队，帮助开发者理解代码变更并发现潜在问题。
- 目标读者是开发者和技术负责人；主要行动是申请试用。

要求：
1. 使用项目现有技术栈；如果项目为空，使用 HTML、CSS 和 JavaScript。
2. 文案使用简体中文，不要编造客户、评价、价格或统计数据。
3. 试用表单仅作本地演示，明确标注，不要假装已提交。
4. 保留所选设计方向，检查桌面和手机布局，并测试页面交互。

以下是 DesignPrompts 生成的完整提示词：
【在此粘贴复制的提示词】
```

品牌规范、产品截图、真实素材、文案和主要行动目标越明确，助手越容易按实际需求实现。也可以参考官方的 [Builder 与 LandingKit 使用示例](https://designprompts.dev/blog/builder-prompt-or-landingkit)。
