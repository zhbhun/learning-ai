(() => {
  'use strict';
  const STORAGE_KEY = 'qingdan-daily.tasks.v1';
  const $ = (selector) => document.querySelector(selector);
  const elements = {
    list: $('#task-list'), empty: $('#empty-state'), search: $('#search'),
    dialog: $('#task-dialog'), form: $('#task-form'), title: $('#task-title'),
    priority: $('#task-priority'), date: $('#task-date'), dialogTitle: $('#dialog-title'),
    save: $('#save-task'), deleteDialog: $('#delete-dialog'), announcement: $('#announcement')
  };
  const priorityLabels = { high: '高优先级', medium: '中优先级', low: '低优先级' };
  let filter = 'all';
  let editingId = null;
  let deletingId = null;
  let returnFocus = null;
  let storageAvailable = true;

  function dateOffset(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
  function sampleTasks() {
    return [
      { id: 'sample-1', title: '整理本周工作计划', priority: 'high', dueDate: dateOffset(0), completed: false },
      { id: 'sample-2', title: '预约年度体检', priority: 'medium', dueDate: dateOffset(3), completed: false },
      { id: 'sample-3', title: '给阳台植物浇水', priority: 'low', dueDate: dateOffset(4), completed: false },
      { id: 'sample-4', title: '阅读 20 分钟', priority: 'medium', dueDate: '', completed: false },
      { id: 'sample-5', title: '提交报销单', priority: 'low', dueDate: '', completed: true }
    ];
  }
  function loadTasks() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === null) return sampleTasks();
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed.filter(task => task && typeof task.id === 'string' && typeof task.title === 'string');
    } catch (error) { storageAvailable = false; }
    return [];
  }
  let tasks = loadTasks();
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
    catch (error) {
      if (storageAvailable) {
        storageAvailable = false;
        const warning = document.createElement('p');
        warning.className = 'storage-warning';
        warning.setAttribute('role', 'alert');
        warning.textContent = '浏览器无法保存数据，本次修改在关闭页面后可能丢失。';
        document.querySelector('.page').prepend(warning);
      }
    }
  }
  function announce(message) { elements.announcement.textContent = message; }
  function formatDate(value) {
    if (!value) return '无截止日期';
    if (value === dateOffset(0)) return '今天截止';
    if (value === dateOffset(1)) return '明天截止';
    const [year, month, day] = value.split('-').map(Number);
    return `${year === new Date().getFullYear() ? '' : `${year}年`}${month}月${day}日截止`;
  }
  function icon(type) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', type === 'edit' ? 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z' : 'M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5');
    svg.append(path); return svg;
  }
  function actionButton(type, task) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'icon-button';
    button.dataset.action = type; button.dataset.id = task.id;
    button.setAttribute('aria-label', `${type === 'edit' ? '编辑' : '删除'}任务：${task.title}`);
    button.append(icon(type)); return button;
  }
  function taskRow(task) {
    const row = document.createElement('li'); row.className = `task-row${task.completed ? ' is-done' : ''}`;
    const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.className = 'task-check';
    checkbox.checked = Boolean(task.completed); checkbox.dataset.id = task.id;
    checkbox.setAttribute('aria-label', `${task.completed ? '标记为未完成' : '标记为已完成'}：${task.title}`);
    const main = document.createElement('div'); main.className = 'task-main';
    const title = document.createElement('div'); title.className = 'task-title'; title.textContent = task.title;
    const meta = document.createElement('div'); meta.className = 'task-meta';
    if (!task.completed && task.dueDate && task.dueDate < dateOffset(0)) meta.classList.add('overdue');
    meta.textContent = task.completed ? '已完成' : formatDate(task.dueDate);
    main.append(title, meta);
    const priority = document.createElement('span');
    const priorityName = priorityLabels[task.priority] ? task.priority : 'medium';
    priority.className = `priority ${priorityName}`; priority.textContent = priorityLabels[priorityName];
    const actions = document.createElement('div'); actions.className = 'row-actions';
    actions.append(actionButton('edit', task), actionButton('delete', task));
    row.append(checkbox, main, priority, actions); return row;
  }
  function renderEmpty(query) {
    elements.empty.replaceChildren();
    const iconEl = document.createElement('div'); iconEl.className = 'empty-icon'; iconEl.setAttribute('aria-hidden', 'true'); iconEl.textContent = query ? '⌕' : '✓';
    const title = document.createElement('h3');
    const description = document.createElement('p');
    if (query) { title.textContent = '没有找到相关任务'; description.textContent = '换个关键词试试看，或切换任务筛选。'; }
    else if (!tasks.length) { title.textContent = '清单还是空的'; description.textContent = '先记下一件想做的小事吧。'; }
    else if (filter === 'completed') { title.textContent = '还没有完成的任务'; description.textContent = '完成一件任务后，就会出现在这里。'; }
    else { title.textContent = '待办都完成了'; description.textContent = '给自己一点休息时间吧。'; }
    elements.empty.append(iconEl, title, description);
    if (!tasks.length && !query) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'secondary-button'; button.textContent = '添加第一项任务'; button.addEventListener('click', () => openTaskDialog()); elements.empty.append(button);
    }
  }
  function render() {
    const completed = tasks.filter(task => task.completed).length;
    const active = tasks.length - completed;
    const percent = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
    $('#total-count').textContent = $('#filter-all').textContent = tasks.length;
    $('#active-count').textContent = $('#filter-active').textContent = active;
    $('#completed-count').textContent = $('#filter-completed').textContent = completed;
    $('#progress-value').textContent = `${percent}%`;
    $('#progress-ring').style.setProperty('--progress', `${percent}%`);
    $('#progress-ring').setAttribute('aria-valuenow', percent);
    $('#progress-message').textContent = !tasks.length ? '从一件小事开始吧' : active === 0 ? '全部完成，给自己点个赞' : `已经完成 ${completed} 件，继续保持`;
    document.querySelectorAll('.filter').forEach(button => { const selected = button.dataset.filter === filter; button.classList.toggle('is-active', selected); button.setAttribute('aria-pressed', String(selected)); });
    const query = elements.search.value.trim().toLocaleLowerCase();
    const visible = tasks.filter(task => (filter === 'all' || (filter === 'completed' ? task.completed : !task.completed)) && task.title.toLocaleLowerCase().includes(query));
    $('#visible-count').textContent = `${visible.length} 项`;
    elements.list.replaceChildren(...visible.map(taskRow));
    elements.empty.hidden = visible.length > 0;
    if (!visible.length) renderEmpty(query);
  }
  function openTaskDialog(task) {
    returnFocus = document.activeElement;
    editingId = task ? task.id : null;
    elements.form.reset();
    elements.title.setCustomValidity('');
    elements.dialogTitle.textContent = task ? '编辑任务' : '添加任务';
    elements.save.textContent = task ? '保存修改' : '添加任务';
    if (task) { elements.title.value = task.title; elements.priority.value = task.priority; elements.date.value = task.dueDate || ''; }
    elements.dialog.showModal(); elements.title.focus();
  }
  function closeTaskDialog() { elements.dialog.close(); if (returnFocus && returnFocus.isConnected) returnFocus.focus(); else $('#add-task').focus(); }
  $('#add-task').addEventListener('click', () => openTaskDialog());
  $('#close-dialog').addEventListener('click', closeTaskDialog);
  $('#cancel-dialog').addEventListener('click', closeTaskDialog);
  elements.title.addEventListener('input', () => elements.title.setCustomValidity(''));
  elements.form.addEventListener('submit', event => {
    event.preventDefault();
    const title = elements.title.value.trim();
    if (!title) { elements.title.setCustomValidity('请输入任务名称'); elements.title.reportValidity(); return; }
    const values = { title, priority: elements.priority.value, dueDate: elements.date.value };
    if (editingId) { const task = tasks.find(item => item.id === editingId); if (task) Object.assign(task, values); }
    else { tasks.unshift({ id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`, ...values, completed: false }); filter = 'all'; elements.search.value = ''; }
    const message = editingId ? '任务已更新' : '任务已添加';
    save(); render(); closeTaskDialog(); announce(message);
  });
  document.querySelector('.filters').addEventListener('click', event => {
    const button = event.target.closest('[data-filter]'); if (!button) return;
    filter = button.dataset.filter; render(); announce(`已切换至${button.textContent.trim()}`);
  });
  elements.search.addEventListener('input', render);
  elements.list.addEventListener('change', event => {
    if (!event.target.matches('.task-check')) return;
    const task = tasks.find(item => item.id === event.target.dataset.id); if (!task) return;
    task.completed = event.target.checked; save(); render();
    const replacement = [...elements.list.querySelectorAll('.task-check')].find(input => input.dataset.id === task.id);
    if (replacement) replacement.focus(); else document.querySelector(`.filter[data-filter="${filter}"]`).focus();
    announce(task.completed ? '任务已完成' : '任务已标记为未完成');
  });
  elements.list.addEventListener('click', event => {
    const button = event.target.closest('[data-action]'); if (!button) return;
    const task = tasks.find(item => item.id === button.dataset.id); if (!task) return;
    if (button.dataset.action === 'edit') openTaskDialog(task);
    else { deletingId = task.id; returnFocus = button; $('#delete-description').textContent = `“${task.title}”删除后无法恢复。`; elements.deleteDialog.showModal(); $('#cancel-delete').focus(); }
  });
  $('#cancel-delete').addEventListener('click', () => { elements.deleteDialog.close(); if (returnFocus?.isConnected) returnFocus.focus(); });
  $('#confirm-delete').addEventListener('click', () => { tasks = tasks.filter(task => task.id !== deletingId); deletingId = null; save(); render(); elements.deleteDialog.close(); $('#add-task').focus(); announce('任务已删除'); });
  elements.dialog.addEventListener('cancel', () => { setTimeout(() => { if (returnFocus?.isConnected) returnFocus.focus(); }, 0); });
  elements.deleteDialog.addEventListener('cancel', () => { setTimeout(() => { if (returnFocus?.isConnected) returnFocus.focus(); }, 0); });
  if (storageAvailable) save();
  else {
    const warning = document.createElement('p');
    warning.className = 'storage-warning'; warning.setAttribute('role', 'alert');
    warning.textContent = '浏览器无法读取本地数据，本次修改可能无法保留。';
    document.querySelector('.page').prepend(warning);
  }
  render();
})();
