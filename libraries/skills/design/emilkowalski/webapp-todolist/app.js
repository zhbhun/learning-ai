'use strict';

const STORAGE_KEY = 'daylist.tasks.v1';
const $ = (selector) => document.querySelector(selector);
const list = $('#task-list');
const editDialog = $('#edit-dialog');
const deleteDialog = $('#delete-dialog');
let tasks = [];
let filter = 'all';
let query = '';
let editingId = null;
let deletingId = null;

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  if (Array.isArray(saved)) tasks = saved.filter((task) => task && typeof task.id === 'string' && typeof task.title === 'string');
} catch (error) {
  console.error('无法读取本地任务', error);
  $('#announcement').textContent = '无法读取本地任务，请检查浏览器存储设置。';
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch (error) {
    console.error('无法保存本地任务', error);
    alert('任务无法保存到浏览器，请检查存储空间或浏览器设置。');
    return false;
  }
}

function announce(message) { $('#announcement').textContent = message; }
function icon(type) {
  const paths = {
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
    delete: '<path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[type]}</svg>`;
}
function taskButton(type, title) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `icon-button ${type}-task`;
  button.setAttribute('aria-label', `${type === 'edit' ? '编辑' : '删除'}任务：${title}`);
  button.title = type === 'edit' ? '编辑任务' : '删除任务';
  button.innerHTML = icon(type);
  return button;
}
function localDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function render() {
  const completed = tasks.filter((task) => task.completed).length;
  const percent = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
  $('#total-count').textContent = tasks.length;
  $('#done-count').textContent = completed;
  $('#side-count').textContent = tasks.length;
  $('#heading-count').textContent = tasks.length;
  $('#filter-all-count').textContent = tasks.length;
  $('#progress-text').textContent = `${percent}%`;
  $('#progress-ring').style.background = `conic-gradient(#759c7d ${percent}%, #d5e3d5 ${percent}%)`;
  $('#progress-ring').setAttribute('aria-label', `完成进度 ${percent}%`);
  document.querySelectorAll('.filter').forEach((button) => {
    const active = button.dataset.filter === filter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const visible = tasks.filter((task) => {
    const matchesStatus = filter === 'all' || (filter === 'completed' ? task.completed : !task.completed);
    return matchesStatus && task.title.toLocaleLowerCase().includes(query.toLocaleLowerCase());
  });
  $('#list-label').textContent = { all: '全部任务', active: '未完成任务', completed: '已完成任务' }[filter];
  $('#list-count').textContent = `${visible.length} 项任务`;
  list.replaceChildren();
  for (const task of visible) {
    const item = document.createElement('li');
    item.className = `task-row${task.completed ? ' completed' : ''}`;
    item.dataset.id = task.id;
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'task-check';
    check.checked = Boolean(task.completed);
    check.setAttribute('aria-label', `${task.completed ? '标记为未完成' : '标记为已完成'}：${task.title}`);
    check.addEventListener('change', () => {
      task.completed = check.checked;
      save(); render(); announce(task.completed ? '任务已完成' : '任务已标记为未完成');
      const replacement = [...list.querySelectorAll('.task-check')].find((el) => el.dataset.id === task.id);
      if (replacement) replacement.focus();
      else document.querySelector(`.filter[data-filter="${filter}"]`).focus();
    });
    check.dataset.id = task.id;
    const body = document.createElement('div');
    body.className = 'task-body';
    const title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = task.title;
    const details = document.createElement('div');
    details.className = 'task-details';
    const priority = ['high', 'normal', 'low'].includes(task.priority) ? task.priority : 'normal';
    const badge = document.createElement('span');
    badge.className = `badge priority-${priority}`;
    badge.textContent = { high: '高优先级', normal: '普通优先级', low: '低优先级' }[priority];
    details.append(badge);
    if (task.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)) {
      const date = document.createElement('span');
      date.className = `due-date${!task.completed && task.dueDate < localDate(new Date()) ? ' overdue' : ''}`;
      date.textContent = `${!task.completed && task.dueDate < localDate(new Date()) ? '已逾期 · ' : '截止 · '}${task.dueDate.replaceAll('-', '/')}`;
      details.append(date);
    }
    body.append(title, details);
    const actions = document.createElement('div');
    actions.className = 'row-actions';
    const edit = taskButton('edit', task.title);
    edit.addEventListener('click', () => openEdit(task));
    const remove = taskButton('delete', task.title);
    remove.addEventListener('click', () => openDelete(task));
    actions.append(edit, remove);
    item.append(check, body, actions);
    list.append(item);
  }
  const empty = $('#empty-state');
  empty.hidden = visible.length > 0;
  if (!visible.length) {
    if (query) {
      $('#empty-title').textContent = '没有找到相关任务';
      $('#empty-description').textContent = '试试其他关键词，或者切换任务筛选。';
    } else if (filter === 'completed' && tasks.length) {
      $('#empty-title').textContent = '还没有已完成的任务';
      $('#empty-description').textContent = '完成一件小事，就从这里开始积累。';
    } else if (filter === 'active' && tasks.length) {
      $('#empty-title').textContent = '所有任务都完成了';
      $('#empty-description').textContent = '做得不错，给自己一点休息时间吧。';
    } else {
      $('#empty-title').textContent = '从一件小事开始';
      $('#empty-description').textContent = '把想做的事写下来，给今天一个清晰的开始。';
    }
  }
}
function openEdit(task) {
  editingId = task.id;
  $('#edit-title').value = task.title;
  $('#edit-priority').value = task.priority || 'normal';
  $('#edit-date').value = task.dueDate || '';
  editDialog.showModal();
  $('#edit-title').focus();
  $('#edit-title').select();
}
function openDelete(task) {
  deletingId = task.id;
  $('#delete-task-name').textContent = task.title;
  deleteDialog.showModal();
  deleteDialog.querySelector('.close-delete').focus();
}
$('#quick-add').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = $('#new-task');
  const title = input.value.trim();
  if (!title) { input.value = ''; input.focus(); return; }
  tasks.unshift({ id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`, title, priority: 'normal', dueDate: '', completed: false });
  save();
  input.value = '';
  filter = 'all';
  query = '';
  $('#search').value = '';
  render();
  announce('任务已添加');
  input.focus();
});
$('#edit-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const task = tasks.find((item) => item.id === editingId);
  const title = $('#edit-title').value.trim();
  if (!title) { $('#edit-title').value = ''; $('#edit-title').focus(); return; }
  if (task) {
    task.title = title;
    task.priority = $('#edit-priority').value;
    task.dueDate = $('#edit-date').value;
    save(); render(); announce('任务已更新');
  }
  editDialog.close();
  const row = [...list.children].find((item) => item.dataset.id === editingId);
  (row?.querySelector('.edit-task') || $('#new-task')).focus();
});
document.querySelectorAll('.close-dialog').forEach((button) => button.addEventListener('click', () => editDialog.close()));
document.querySelectorAll('.close-delete').forEach((button) => button.addEventListener('click', () => deleteDialog.close()));
$('#confirm-delete').addEventListener('click', () => {
  tasks = tasks.filter((task) => task.id !== deletingId);
  save(); render(); deleteDialog.close(); announce('任务已删除');
  document.querySelector(`.filter[data-filter="${filter}"]`).focus();
});
document.querySelectorAll('.filter').forEach((button) => button.addEventListener('click', () => { filter = button.dataset.filter; render(); }));
$('#search').addEventListener('input', (event) => { query = event.target.value.trim(); render(); });
const now = new Date();
$('#top-date').textContent = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(now);
$('#date-weekday').textContent = new Intl.DateTimeFormat('zh-CN', { weekday: 'long' }).format(now);
$('#date-day').textContent = String(now.getDate()).padStart(2, '0');
$('#date-month').textContent = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long' }).format(now);
render();
