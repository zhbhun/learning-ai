# 测试场景：重复出现的 Sonner 提示

```text
/ask-sonner 请分析下面这段 React 代码：点击「保存」后为什么可能出现重复提示？请给出修正后的完整组件代码，写入 ./ask-sonner/TaskForm.tsx。

要求保留表单提交与成功提示；只保留合理数量的 Toaster，不要声称有真实的网络保存。说明 Sonner 如何安装与接入，并区分已验证的结果和未验证的步骤。

import { Toaster, toast } from "sonner";
import type { FormEvent } from "react";

export function TaskForm() {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    toast.success("保存成功");
  }
  return <>
    <Toaster /><Toaster />
    <form onSubmit={save}>
      <label>任务名称<input required defaultValue="整理会议记录" /></label>
      <button type="submit" onClick={() => toast.success("保存成功")}>保存</button>
    </form>
  </>;
}
```
