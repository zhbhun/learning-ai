# 004 移除普通任务行的悬停位移

- **状态** TODO
- **基线** `15f9e21`，样例是未跟踪文件，审计版本 SHA-256 为 `6d36da7ec8279440af0c454d66b2967ad4528d3c9cc5ffec786c04602f5b4c79`。
- **级别** MEDIUM · P2
- **类别** 动效目的、属性冲突、输入设备适配
- **范围** `improve-animations/input.html` 两处卡片样式。与计划 001 同批实施。

## 问题

`improve-animations/input.html:3` 中，`enter` 的末帧用 `both` 继续占用 `transform`。对当前卡片，动画值会盖过普通 `:hover` 的位移声明。计划 001 移除动画后，原样保留的悬停规则会让静态任务行尝试右移 16px 并执行 1 秒的全属性过渡。触屏上的悬停行为取决于浏览器，需实测。

```css
.card{animation:enter 1s ease-in both;transition:all 1s ease-in}
.card:hover{transform:translateX(16px)}
@keyframes enter{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}
```

## 目标与步骤

任务行是第 3 行的普通 `li`，布局由第 2 行的 `.list li` 定义。维持静态任务行，悬停时位移为 0、过渡时长为 0ms。

1. 删除 `.card:hover{transform:translateX(16px)}`。
2. 删除 `.card` 上的 `transition:all 1s ease-in`。计划 001 删除入场属性后移除空的 `.card` 样式块，保留 `.card[hidden]`。

## 范围边界

保留任务行的静态语义、分隔线和布局。无需依赖或交互标记。

## 验证

- 与计划 001 一同验收。在桌面连续划过三行，在触屏点击任务行并滚动。任务文字及圆点位置应保持稳定。
- 在 DevTools 强制任务行 `:hover`，检查 `transform: none` 和 `transition-duration: 0s`。用键盘走完搜索框和菜单，确认 Tab 顺序仍符合现有控件结构。
