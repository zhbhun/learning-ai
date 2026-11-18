# 001 让搜索结果立即更新并显示命中数

- **状态** TODO
- **基线** `15f9e21`，样例是未跟踪文件，审计版本 SHA-256 为 `6d36da7ec8279440af0c454d66b2967ad4528d3c9cc5ffec786c04602f5b4c79`。
- **级别** HIGH · P1
- **类别** 高频反馈、动效时长、可访问性
- **范围** `improve-animations/input.html` 一处列表样式、一处结果标记、一个事件处理器。

## 问题

`improve-animations/input.html:3` 给卡片设置 `animation:enter 1s ease-in both`，同时以 `.card[hidden]{display:none}` 隐藏筛除项。某项恢复显示时会重新从透明、下移 24px 的状态入场。`improve-animations/input.html:4` 每次输入都写固定的「已筛选任务」，无法区分零条、部分命中和全部命中。

```css
.card{animation:enter 1s ease-in both;transition:all 1s ease-in}
.card[hidden]{display:none}
```

```js
document.querySelector("#search").oninput=e=>{for(const li of document.querySelectorAll(".card"))li.hidden=!li.textContent.includes(e.target.value);document.querySelector("#result").textContent="已筛选任务"};
```

## 目标与步骤

页面使用内联 CSS 和原生 DOM 事件。沿用第 4 行的 `input` 事件、`textContent.includes` 和 `hidden`。

1. 移除 `.card` 上的入场动画。保留 `.card[hidden]{display:none}`。列表首次显示和每次筛选均立即呈现，时长为 0ms。菜单仍在引用 `enter` 时保留其定义。
2. 筛选时先读取输入值，遍历全部 `.card`，按现有匹配规则赋值 `li.hidden = !matches`，并累计命中数。
3. 保留 `#result` 的 `aria-live="polite"`。初始化时使用同一个筛选函数同步列表和结果区域，避免在标记中硬编码条数。结果文字按下表选择，仅在文字发生变化时更新 `textContent`。

| 条件 | 文案 |
| --- | --- |
| 搜索框为空 | `共 N 项任务` |
| 查询非空，命中 0 条 | `未找到匹配任务` |
| 查询非空，命中至少 1 条 | `找到 N 项任务` |

## 范围边界

保留当前匹配规则、任务顺序和数据。计划 004 负责悬停样式，并应与本计划同批实施，避免入场移除后短暂暴露原先被盖住的位移。

## 验证

- 初始显示 3 项。依次输入「确认」、追加到「确认甲」、清空搜索框，分别核对 1 项、0 项和 3 项及对应文案。
- 连续键入、退格和清空，逐帧确认恢复项的计算样式为 `animation-name: none`，并在筛选更新时立即可见。用中文输入法完成一次输入，确认最终列表与文案一致。
- 打开屏幕阅读器，检查零结果和恢复结果时的播报是否清楚。对命中数相同的连续输入，确认结果节点没有重复写入。实际播报时机以设备测试为准。
