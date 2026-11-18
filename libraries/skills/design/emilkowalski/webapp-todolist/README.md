# 日常清单

一个使用原生 HTML、CSS 和 JavaScript 构建的个人任务清单，数据保存在当前浏览器的 localStorage 中。

## 使用

直接打开 `index.html`，或在本目录启动静态服务器：

```sh
python3 -m http.server 8000
```

然后访问 `http://localhost:8000`。在输入框中输入内容并按 Enter 即可添加任务；使用任务右侧的编辑按钮设置优先级和截止日期，删除前需要确认。任务数据只保存在当前浏览器中，清除浏览器站点数据会同时删除任务。
