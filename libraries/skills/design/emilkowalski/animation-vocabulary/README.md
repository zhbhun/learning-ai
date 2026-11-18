# 测试场景：描述动画的专业术语

```text
/animation-vocabulary 我在设计移动端抽屉：手指向下拖动时面板紧跟手指；超过边界后阻力逐渐变大；松手后面板根据速度滑向最近的停靠位置，运动途中还能再次抓住。

请分别告诉我这些交互常用的英文术语和中文解释，区分手势跟随、越界阻力、惯性、吸附与可中断性，并给我一段可以用于描述这个效果的简短提示词。这次只解释术语，不需要实现代码。
```

```md
这组交互可以拆成五个部分：

1. **手势跟随：Drag / direct manipulation**  
   词汇表中的 **Drag**：“Moving an element by grabbing it, often with momentum when released.”  
   手指拖动时，面板直接跟随手指的位置，通常称为 **1:1 gesture tracking**。这里强调的是拖动期间的跟手感。

2. **越界阻力：Rubber-banding**  
   “Resistance and snap-back when you drag past a boundary (the iOS overscroll feel).”  
   面板被拖过边界后仍能移动，但越拖越费力；松手后会回到有效范围。中文常称「橡皮筋效果」。

3. **惯性：Momentum**  
   “Motion that carries velocity, especially after a drag or interruption.”  
   松手时保留拖动的速度和方向，让面板继续运动。它描述的是运动如何延续，本身不决定最终停在哪里。

4. **吸附：Snap to detent / snap to snap point**  
   面板根据松手时的位置和速度，滑向某个预设停靠位置（**detent / snap point**），例如半展开、全展开或关闭。这组术语不在该技能的词汇表中，但适合描述这里的效果。速度较大时，目标也可能不是松手位置在几何上最近的停靠点。

5. **可中断性：Interruptible animation**  
   “An animation that can be smoothly redirected mid-flight instead of finishing first.”  
   面板运动途中，用户可以再次按住并接管拖动，不必等动画结束；重新松手后，运动会根据新的手势继续。

可用的简短提示词：

> 设计一个移动端抽屉：拖动时 1:1 跟随手指，越界时呈现 rubber-banding 阻力；松手后保留 momentum，并根据位置与速度 snap to a detent；整个运动保持 interruptible，允许用户随时再次抓住面板。
```