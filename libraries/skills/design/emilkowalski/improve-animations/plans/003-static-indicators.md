# 003 停止任务圆点持续闪烁

- **状态** TODO
- **基线** `15f9e21`，样例是未跟踪文件，审计版本 SHA-256 为 `6d36da7ec8279440af0c454d66b2967ad4528d3c9cc5ffec786c04602f5b4c79`。
- **级别** MEDIUM · P2
- **类别** 动效目的、持续性、可访问性
- **范围** `improve-animations/input.html` 一处选择器和一段关键帧。

## 问题

`improve-animations/input.html:3` 的三个任务圆点只要可见就会反复在不透明与 10% 不透明之间切换。每个方向耗时 600ms，往返约 1.2 秒。标记和事件处理均未赋予圆点各自的状态，也未提供减弱动效分支。

```css
.dot{width:10px;height:10px;border-radius:50%;background:#2eb67d;animation:blink .6s infinite alternate}
@keyframes blink{to{opacity:.1}}
```

## 目标与步骤

沿用第 3 行现有的 `.dot` 选择器和圆点尺寸、形状及颜色。

1. 删除 `.dot` 的 `animation` 声明。圆点以默认不透明度 1 静态显示，动效时长 0ms。
2. 搜索本文件中的 `blink` 引用，确认清除声明后只剩定义，再删除整段 `@keyframes blink`。

## 范围边界

保留圆点标记和外观。任务状态及其文案由产品语义另行决定。

## 验证

- 在 DevTools 检查每个可见 `.dot` 的 `animationName` 为 `none`、`opacity` 为 `1`。
- 正常速度下观察静置页面至少三个原循环，并在搜索隐藏和恢复任务后观察一次。圆点应保持稳定。扫读列表时是否更容易专注，以实际体验为准。
