(() => {
  const STORAGE_KEY = "yiri-todos-v1";
  const $ = (selector) => document.querySelector(selector);
  const list = $("#task-list");
  const dialog = $("#edit-dialog");
  const announcement = $("#announcement");
  const priorityLabels = { high: "高优先级", medium: "中优先级", low: "低优先级" };
  let tasks = [];
  let filter = "all";
  let editingId = null;

  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(stored)) tasks = stored.filter((task) =>
      task && typeof task.id === "string" && typeof task.title === "string" &&
      typeof task.completed === "boolean" && priorityLabels[task.priority] &&
      typeof task.dueDate === "string"
    );
  } catch {
    $("#storage-message").hidden = false;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      $("#storage-message").hidden = true;
    } catch {
      $("#storage-message").hidden = false;
    }
  }

  function localDate() {
    const date = new Date();
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  }

  function icon(type) {
    return type === "edit"
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l11-11-4-4L4 16v4Z"></path><path d="m13.5 6.5 4 4"></path></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"></path></svg>';
  }

  function render() {
    const done = tasks.filter((task) => task.completed).length;
    const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
    $("#total-count").textContent = tasks.length;
    $("#done-count").textContent = done;
    $("#filter-all-count").textContent = tasks.length;
    $("#percentage").textContent = percent;
    $("#progress-fill").style.width = percent + "%";
    $(".progress-track").setAttribute("aria-valuenow", percent);
    $("#progress-copy").textContent = tasks.length && done === tasks.length ? "全部完成，给自己一个赞。" : "每一步，都算数。";

    const query = $("#search").value.trim().toLocaleLowerCase();
    const visible = tasks.filter((task) =>
      (filter === "all" || (filter === "completed" ? task.completed : !task.completed)) &&
      task.title.toLocaleLowerCase().includes(query)
    );
    $("#list-count").textContent = visible.length + " 项任务";
    list.replaceChildren();

    for (const task of visible) {
      const row = document.createElement("li");
      row.className = "task-row" + (task.completed ? " completed" : "");
      row.dataset.id = task.id;
      const check = document.createElement("input");
      check.type = "checkbox";
      check.className = "task-check";
      check.checked = task.completed;
      check.setAttribute("aria-label", (task.completed ? "标记未完成：" : "标记完成：") + task.title);
      const content = document.createElement("div");
      content.className = "task-content";
      const title = document.createElement("div");
      title.className = "task-title";
      title.textContent = task.title;
      const details = document.createElement("div");
      details.className = "task-details";
      const priority = document.createElement("span");
      priority.className = "priority " + task.priority;
      priority.textContent = priorityLabels[task.priority];
      details.append(priority);
      if (task.dueDate) {
        const due = document.createElement("span");
        const overdue = !task.completed && task.dueDate < localDate();
        due.className = overdue ? "overdue" : "";
        due.textContent = (overdue ? "已逾期 · " : "截止 · ") + task.dueDate.replaceAll("-", "/");
        details.append(due);
      }
      content.append(title, details);
      const actions = document.createElement("div");
      actions.className = "task-actions";
      for (const action of ["edit", "delete"]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "icon-button";
        button.dataset.action = action;
        button.setAttribute("aria-label", (action === "edit" ? "编辑：" : "删除：") + task.title);
        button.innerHTML = icon(action);
        actions.append(button);
      }
      row.append(check, content, actions);
      list.append(row);
    }

    const empty = $("#empty-state");
    empty.hidden = visible.length > 0;
    if (!tasks.length) {
      $("#empty-title").textContent = "从一件小事开始";
      $("#empty-copy").textContent = "写下第一件想做的事，让今天更有方向。";
    } else if (query) {
      $("#empty-title").textContent = "没有找到相关任务";
      $("#empty-copy").textContent = "换个关键词试试，或查看其他状态。";
    } else {
      $("#empty-title").textContent = filter === "completed" ? "还没有完成的任务" : "这里暂时没有任务";
      $("#empty-copy").textContent = filter === "completed" ? "完成一件事后，它会出现在这里。" : "可以添加新任务，或切换筛选查看。";
    }
  }

  $("#add-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const titleInput = $("#new-title");
    const title = titleInput.value.trim();
    if (!title) {
      titleInput.setCustomValidity("请输入任务名称");
      titleInput.reportValidity();
      return;
    }
    tasks.unshift({
      id: globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2),
      title,
      priority: $("#new-priority").value,
      dueDate: $("#new-date").value,
      completed: false
    });
    save();
    event.currentTarget.reset();
    filter = "all";
    $("#search").value = "";
    updateFilters();
    render();
    announcement.textContent = "已添加任务：" + title;
    titleInput.focus();
  });

  for (const input of [$("#new-title"), $("#edit-title")]) {
    input.addEventListener("input", () => input.setCustomValidity(""));
  }

  function updateFilters() {
    document.querySelectorAll(".filter").forEach((button) => {
      const selected = button.dataset.filter === filter;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  document.querySelectorAll(".filter").forEach((button) => button.addEventListener("click", () => {
    filter = button.dataset.filter;
    updateFilters();
    render();
  }));
  $("#search").addEventListener("input", render);

  list.addEventListener("change", (event) => {
    if (!event.target.matches(".task-check")) return;
    const task = tasks.find((item) => item.id === event.target.closest(".task-row").dataset.id);
    if (!task) return;
    task.completed = event.target.checked;
    save();
    render();
    announcement.textContent = task.title + (task.completed ? "已完成" : "已标记为未完成");
    const row = [...list.children].find((item) => item.dataset.id === task.id);
    (row?.querySelector(".task-check") || document.querySelector(".filter.active")).focus();
  });

  list.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const task = tasks.find((item) => item.id === button.closest(".task-row").dataset.id);
    if (!task) return;
    if (button.dataset.action === "delete") {
      if (!window.confirm("确定删除任务“" + task.title + "”吗？")) return;
      tasks = tasks.filter((item) => item.id !== task.id);
      save();
      render();
      announcement.textContent = "已删除任务：" + task.title;
      document.querySelector(".filter.active").focus();
      return;
    }
    editingId = task.id;
    $("#edit-title").value = task.title;
    $("#edit-title").setCustomValidity("");
    $("#edit-priority").value = task.priority;
    $("#edit-date").value = task.dueDate;
    dialog.showModal();
    $("#edit-title").focus();
  });

  document.querySelectorAll(".close-dialog").forEach((button) => button.addEventListener("click", () => dialog.close()));
  $("#edit-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#edit-title");
    const title = input.value.trim();
    if (!title) {
      input.setCustomValidity("请输入任务名称");
      input.reportValidity();
      return;
    }
    const task = tasks.find((item) => item.id === editingId);
    if (!task) return;
    task.title = title;
    task.priority = $("#edit-priority").value;
    task.dueDate = $("#edit-date").value;
    save();
    dialog.close();
    render();
    announcement.textContent = "已保存任务：" + title;
    const row = [...list.children].find((item) => item.dataset.id === task.id);
    (row?.querySelector('[data-action="edit"]') || document.querySelector(".filter.active")).focus();
  });

  const today = new Date();
  $("#today-weekday").textContent = new Intl.DateTimeFormat("zh-CN", { weekday: "long" }).format(today);
  $("#today-date").textContent = new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric" }).format(today);
  render();
})();
