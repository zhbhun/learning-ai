# 002 缩短菜单打开时间并支持快速反向切换

- **状态** TODO
- **基线** `15f9e21`，样例是未跟踪文件，审计版本 SHA-256 为 `6d36da7ec8279440af0c454d66b2967ad4528d3c9cc5ffec786c04602f5b4c79`。
- **级别** HIGH · P1
- **类别** 缓动、空间关系、可中断性、可访问性
- **范围** `improve-animations/input.html` 内联 CSS、菜单触发按钮和点击处理器。

## 问题

`improve-animations/input.html:3` 的菜单通过 `enter` 从透明、下移 24px 处入场，历时 1200ms 且以 `ease-in` 慢启动。`improve-animations/input.html:4` 每次点击立即切换 `hidden`，关闭直接消失，再开启从起点重播。菜单在文档流内增删，下方列表随布局切换改变位置。这个位移的实际观感需要打开页面验证。

```css
#menu{animation:enter 1.2s ease-in}
@keyframes enter{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}
```

```js
const menu=document.querySelector("#menu");document.querySelector("#toggle").onclick=()=>menu.hidden=!menu.hidden;
```

## 目标与步骤

沿用第 3 行的 `#menu` 和第 4 行的 `hidden`。菜单保留在文档流内，过渡只插值透明度和位移。以下数值定义在页面内联样式中。页面目前没有动效令牌，曲线只在菜单使用。

1. 删除原有 `#menu` 入场动画，加入下面的样式。`display` 允许离散过渡，让关闭时的元素在退场结束后退出布局。`@starting-style` 为从 `display:none` 进入提供起始值。浏览器可用性须在验收时确认。即时开关作为 CSS 降级路径。

```css
#menu {
  display: block;
  opacity: 1;
  transform: translateY(0);
  transition: opacity 180ms cubic-bezier(0.23, 1, 0.32, 1),
              transform 180ms cubic-bezier(0.23, 1, 0.32, 1),
              display 180ms allow-discrete;
}
#menu[hidden] {
  display: none;
  opacity: 0;
  transform: translateY(-4px);
}
@starting-style {
  #menu:not([hidden]) {
    opacity: 0;
    transform: translateY(-4px);
  }
}
@media (prefers-reduced-motion: reduce) {
  #menu {
    transition: none;
    transform: none;
  }
  #menu[hidden] {
    transform: none;
  }
}
```

2. 给 `#toggle` 设置 `aria-controls="menu"` 和初始 `aria-expanded="false"`。给初始关闭的 `#menu` 加 `inert`。每次点击从 `menu.hidden` 计算下一状态，同步设置 `menu.hidden`、`menu.inert` 和按钮的 `aria-expanded`。关闭前若焦点仍在菜单内部，先将焦点还给触发按钮。退场期间菜单按钮立即退出键盘顺序并禁止交互。
3. 如果计划 001 已移除卡片对 `enter` 的引用，删除 `@keyframes enter`。使用菜单按钮原生的 Enter 和 Space 事件路径。

## 范围边界

保留菜单的内联导航结构、两个按钮及其当前行为。样式不插值布局尺寸，不将导航改成浮层。

## 验证

- 首次加载菜单关闭且无空白占位。打开后菜单按钮可通过 Tab 到达。关闭过程中立即再次 Tab，检查焦点跳过菜单按钮。最终状态核对 `hidden`、`inert`、`aria-expanded` 和实际显示一致。
- 在浏览器 DevTools 放慢播放，打开途中关闭、关闭途中重开，检查支持离散过渡的浏览器是否从当前画面反向、最终能否恢复正确的布局。观察实际速度下列表的布局切换是否抢眼，并记录发生在打开起点还是关闭终点。
- 模拟 `prefers-reduced-motion: reduce`，核对菜单立即切换且状态反馈清楚。在项目实际支持的浏览器中核对快速切换和降级路径。
