'use strict';

const STORAGE_KEY = 'today-list.tasks.v1';
const $ = (selector) => document.querySelector(selector);
const list = $('#task-list');
const empty = $('#empty-state');
const search = $('#search');
const dialog = $('#task-dialog');
const form = $('#task-form');
const titleInput = $('#task-title');
const priorityInput = $('#task-priority');
const dateInput = $('#task-date');
const warning = $('#storage-warning');
const announce = (message) => { $('#announcement').textContent = message; };
const filterLabels = { all: '全部任务', active: '未完成', completed: '已完成' };
const priorityLabels = { high: '高优先级', medium: '中优先级', low: '低优先级' };
let filter = 'all';
let editingId = null;
let tasks = [];

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error('Invalid task data');
    tasks = parsed.filter((task) => task && typeof task.id === 'string' && typeof task.title === 'string' && typeof task.completed === 'boolean' && priorityLabels[task.priority]);
  }
} catch (error) {
  warning.hidden = false;
  warning.textContent = '无法读取浏览器中的任务数据，请检查浏览器存储设置。';
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    warning.hidden = true;
  } catch (error) {
    warning.hidden = false;
    warning.textContent = '无法保存到浏览器存储。请检查浏览器设置，当前更改可能在刷新后丢失。';
  }
}

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function dateLabel(date) {
  if (!date) return '无截止日期';
  if (date === localDate()) return '今天截止';
  const [year, month, day] = date.split('-').map(Number);
  return `${year}年${month}月${day}日截止`;
}

function icon(name) {
  const paths = {
    edit: '<path d="M12.5 3.5l2 2M4 14l.7-3 7.8-7.8a1.4 1.4 0 0 1 2 2L6.7 13z"/><path d="M4 14h3"/>',
    delete: '<path d="M3.5 5h11M7 3h4M5 5l.6 9h6.8l.6-9M7.5 7.5v4M10.5 7.5v4"/>'
  };
  return `<svg viewBox="0 0 18 18" aria-hidden="true">${paths[name]}</svg>`;
}

function actionButton(name, task) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-button';
  button.dataset.action = name;
  button.setAttribute('aria-label', `${name === 'edit' ? '编辑' : '删除'}任务：${task.title}`);
  button.title = name === 'edit' ? '编辑任务' : '删除任务';
  button.innerHTML = icon(name);
  return button;
}

function makeRow(task) {
  const row = document.createElement('article');
  row.className = `task-row${task.completed ? ' is-done' : ''}`;
  row.dataset.id = task.id;
  const check = document.createElement('button');
  check.type = 'button';
  check.className = 'check-button';
  check.dataset.action = 'toggle';
  check.setAttribute('aria-pressed', String(task.completed));
  check.setAttribute('aria-label', `${task.completed ? '标记为未完成' : '标记为已完成'}：${task.title}`);
  const circle = document.createElement('span');
  circle.className = 'check-circle';
  circle.setAttribute('aria-hidden', 'true');
  circle.textContent = task.completed ? '✓' : '';
  check.append(circle);
  const body = document.createElement('div');
  body.className = 'task-body';
  const title = document.createElement('span');
  title.className = 'task-title';
  title.textContent = task.title;
  const meta = document.createElement('span');
  meta.className = 'task-meta';
  if (task.date && !task.completed && task.date < localDate()) meta.classList.add('overdue');
  meta.textContent = dateLabel(task.date);
  body.append(title, meta);
  const priority = document.createElement('span');
  priority.className = `priority priority-${task.priority}`;
  priority.textContent = priorityLabels[task.priority];
  const actions = document.createElement('div');
  actions.className = 'task-actions';
  actions.append(actionButton('edit', task), actionButton('delete', task));
  row.append(check, body, priority, actions);
  return row;
}

function render() {
  const done = tasks.filter((task) => task.completed).length;
  const counts = { all: tasks.length, active: tasks.length - done, completed: done };
  document.querySelectorAll('[data-count]').forEach((element) => { element.textContent = counts[element.dataset.count]; });
  document.querySelectorAll('[data-filter]').forEach((button) => {
    const selected = button.dataset.filter === filter;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  const query = search.value.trim().toLocaleLowerCase();
  const visible = tasks.filter((task) => (filter === 'all' || (filter === 'completed' ? task.completed : !task.completed)) && task.title.toLocaleLowerCase().includes(query));
  $('#list-title').firstChild.textContent = `${filterLabels[filter]} `;
  $('#list-count').textContent = visible.length;
  list.replaceChildren(...visible.map(makeRow));
  empty.hidden = visible.length > 0;
  if (!visible.length) {
    let heading, description;
    if (query) { heading = '没有找到相关任务'; description = '换个关键词试试，或清除搜索条件。'; }
    else if (filter === 'completed') { heading = '还没有完成的任务'; description = '完成一件事，它就会出现在这里。'; }
    else if (filter === 'active' && tasks.length) { heading = '未完成任务已清空'; description = '做得不错，可以安心休息一下。'; }
    else { heading = '从一件小事开始'; description = '记录想做的事，让今天更有条理。'; }
    empty.replaceChildren();
    const symbol = document.createElement('div'); symbol.className = 'empty-symbol'; symbol.setAttribute('aria-hidden', 'true'); symbol.textContent = '✓';
    const h = document.createElement('h3'); h.textContent = heading;
    const p = document.createElement('p'); p.textContent = description;
    empty.append(symbol, h, p);
  }
  const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const ring = $('#progress-ring');
  ring.style.setProperty('--progress', `${percent}%`);
  ring.setAttribute('aria-label', `已完成 ${percent}%，共 ${tasks.length} 项任务`);
  $('#progress-percent').textContent = `${percent}%`;
  $('#done-count').textContent = done;
  $('#total-count').textContent = tasks.length;
  $('#progress-caption').textContent = tasks.length ? '一点一点，也在向前。' : '从第一件小事开始。';
}

function openEditor(task = null) {
  editingId = task ? task.id : null;
  form.reset();
  titleInput.setCustomValidity('');
  $('#dialog-title').textContent = task ? '编辑任务' : '新建任务';
  $('#save-task').textContent = task ? '保存修改' : '添加任务';
  titleInput.value = task ? task.title : '';
  priorityInput.value = task ? task.priority : 'medium';
  dateInput.value = task && task.date ? task.date : '';
  dialog.showModal();
  titleInput.focus();
}

$('#new-task').addEventListener('click', () => openEditor());
$('#quick-add').addEventListener('click', () => openEditor());
$('#close-dialog').addEventListener('click', () => dialog.close());
$('#cancel-dialog').addEventListener('click', () => dialog.close());
titleInput.addEventListener('input', () => titleInput.setCustomValidity(''));
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) {
    titleInput.setCustomValidity('请输入任务名称。');
    titleInput.reportValidity();
    return;
  }
  const existing = tasks.find((task) => task.id === editingId);
  if (existing) Object.assign(existing, { title, priority: priorityInput.value, date: dateInput.value });
  else {
    tasks.unshift({ id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`, title, priority: priorityInput.value, date: dateInput.value, completed: false });
    filter = 'all';
    search.value = '';
  }
  save();
  dialog.close();
  render();
  announce(existing ? '任务已更新。' : '任务已添加。');
});
document.querySelector('.filters').addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  filter = button.dataset.filter;
  render();
});
search.addEventListener('input', render);
list.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const task = tasks.find((item) => item.id === button.closest('[data-id]').dataset.id);
  if (!task) return;
  if (button.dataset.action === 'edit') { openEditor(task); return; }
  if (button.dataset.action === 'delete') {
    if (!window.confirm(`确定删除“${task.title}”吗？此操作无法撤销。`)) return;
    tasks = tasks.filter((item) => item.id !== task.id);
    save(); render(); announce('任务已删除。');
    $('#new-task').focus();
    return;
  }
  task.completed = !task.completed;
  save(); render();
  announce(task.completed ? '任务已完成。' : '任务已标记为未完成。');
  const newButton = [...list.querySelectorAll('[data-action="toggle"]')].find((item) => item.closest('[data-id]').dataset.id === task.id);
  (newButton || document.querySelector(`[data-filter="${filter}"]`)).focus();
});
render();
