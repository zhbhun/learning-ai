(() => {
  const STORAGE_KEY = 'yike-tasks-v1';
  const $ = (selector) => document.querySelector(selector);
  const priorities = { none: '无优先级', high: '高优先级', medium: '中优先级', low: '低优先级' };
  const views = {
    all: { title: '全部', description: '所有任务都在这里' },
    open: { title: '未完成', description: '专注于还没完成的事' },
    done: { title: '已完成', description: '已经完成的任务' }
  };
  let tasks = [];
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) tasks = saved.filter((task) => task && typeof task.id === 'string' && typeof task.name === 'string');
  } catch (error) {
    console.error('无法读取任务数据', error);
  }
  let currentView = 'all';
  let editingId = null;
  let deletingId = null;
  const dialog = $('#task-dialog');
  const deleteDialog = $('#delete-dialog');
  const form = $('#task-form');
  const nameInput = $('#task-name');
  const search = $('#search');
  const list = $('#task-list');

  function announce(message) {
    $('#announcement').textContent = message;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      return true;
    } catch (error) {
      announce('无法保存任务，请检查浏览器的存储设置。');
      alert('无法保存任务，请检查浏览器的存储设置。');
      return false;
    }
  }

  function icon(path) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const element = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    element.setAttribute('d', path);
    svg.append(element);
    return svg;
  }

  function actionButton(label, action, task, path) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'icon-button ' + action;
    button.setAttribute('aria-label', label + '：' + task.name);
    button.title = label;
    button.dataset.action = action;
    button.dataset.id = task.id;
    button.append(icon(path));
    return button;
  }

  function render() {
    const doneCount = tasks.filter((task) => task.done).length;
    const counts = { all: tasks.length, open: tasks.length - doneCount, done: doneCount };
    for (const [key, count] of Object.entries(counts)) {
      $('#count-' + key).textContent = count;
      $('#mobile-count-' + key).textContent = count;
    }
    document.querySelectorAll('[data-view]').forEach((button) => {
      const selected = button.dataset.view === currentView;
      button.classList.toggle('active', selected);
      if (selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    $('#summary').textContent = $('#mobile-summary').textContent = '共 ' + tasks.length + ' 项 · 已完成 ' + doneCount + ' 项';
    $('#breadcrumb').textContent = $('#view-title').textContent = views[currentView].title;
    $('#view-description').textContent = views[currentView].description;
    $('#view-count').textContent = counts[currentView];

    const query = search.value.trim().toLocaleLowerCase();
    const inView = tasks.filter((task) => currentView === 'all' || (currentView === 'done' ? task.done : !task.done));
    const visible = inView.filter((task) => task.name.toLocaleLowerCase().includes(query));
    $('#list-count').textContent = visible.length + ' 项';
    list.replaceChildren();
    for (const task of visible) {
      const row = document.createElement('li');
      row.className = 'task-row' + (task.done ? ' completed' : '');
      const checkLabel = document.createElement('label');
      checkLabel.className = 'check-label';
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.className = 'check';
      check.checked = !!task.done;
      check.dataset.id = task.id;
      check.setAttribute('aria-label', (task.done ? '标记为未完成：' : '标记为已完成：') + task.name);
      checkLabel.append(check);
      const content = document.createElement('div');
      content.className = 'task-content';
      const name = document.createElement('div');
      name.className = 'task-name';
      name.textContent = task.name;
      const meta = document.createElement('div');
      meta.className = 'task-meta';
      const priority = document.createElement('span');
      priority.className = 'priority ' + (priorities[task.priority] ? task.priority : 'none');
      priority.textContent = priorities[task.priority] || priorities.none;
      meta.append(priority);
      if (task.date) {
        const separator = document.createElement('span');
        separator.className = 'meta-separator';
        separator.setAttribute('aria-hidden', 'true');
        separator.textContent = '·';
        const date = document.createElement('span');
        date.textContent = '截止 ' + task.date.replaceAll('-', '/');
        meta.append(separator, date);
      }
      content.append(name, meta);
      const actions = document.createElement('div');
      actions.className = 'task-actions';
      actions.append(
        actionButton('编辑', 'edit', task, 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z'),
        actionButton('删除', 'delete', task, 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3')
      );
      row.append(checkLabel, content, actions);
      list.append(row);
    }
    const empty = $('#empty-state');
    empty.hidden = visible.length > 0;
    if (!visible.length) {
      if (!tasks.length) {
        $('#empty-title').textContent = '还没有任务';
        $('#empty-description').textContent = '点击上方「添加任务」，从第一件事开始。';
      } else if (query && inView.length) {
        $('#empty-title').textContent = '没有找到相关任务';
        $('#empty-description').textContent = '试试其他关键词，或清除搜索内容。';
      } else {
        $('#empty-title').textContent = currentView === 'done' ? '还没有已完成的任务' : '这里暂时没有任务';
        $('#empty-description').textContent = currentView === 'done' ? '完成的任务会显示在这里。' : '切换视图查看其他任务，或添加一项新任务。';
      }
    }
  }

  function openTask(task) {
    editingId = task ? task.id : null;
    form.reset();
    $('#dialog-title').textContent = task ? '编辑任务' : '添加任务';
    $('#save-task').textContent = task ? '保存修改' : '添加任务';
    if (task) {
      nameInput.value = task.name;
      $('#task-priority').value = priorities[task.priority] ? task.priority : 'none';
      $('#task-date').value = task.date || '';
    }
    dialog.showModal();
    nameInput.focus();
  }

  document.querySelectorAll('[data-view]').forEach((button) => button.addEventListener('click', () => {
    currentView = button.dataset.view;
    render();
  }));
  search.addEventListener('input', render);
  $('#add-task').addEventListener('click', () => openTask(null));
  $('#close-dialog').addEventListener('click', () => dialog.close());
  $('#cancel-dialog').addEventListener('click', () => dialog.close());
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    if (!name) {
      nameInput.setCustomValidity('请输入任务名称');
      nameInput.reportValidity();
      return;
    }
    nameInput.setCustomValidity('');
    const values = { name, priority: $('#task-priority').value, date: $('#task-date').value };
    if (editingId) {
      tasks = tasks.map((task) => task.id === editingId ? { ...task, ...values } : task);
    } else {
      tasks.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2), ...values, done: false });
    }
    if (!save()) return;
    dialog.close();
    render();
    $('#add-task').focus();
    announce(editingId ? '任务已保存' : '任务已添加');
  });
  nameInput.addEventListener('input', () => nameInput.setCustomValidity(''));
  list.addEventListener('change', (event) => {
    if (!event.target.matches('.check')) return;
    const task = tasks.find((item) => item.id === event.target.dataset.id);
    if (!task) return;
    task.done = event.target.checked;
    save();
    render();
    const replacement = [...list.querySelectorAll('.check')].find((item) => item.dataset.id === task.id);
    (replacement || $('#add-task')).focus();
    announce(task.done ? '任务已完成' : '任务已标记为未完成');
  });
  list.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const task = tasks.find((item) => item.id === button.dataset.id);
    if (!task) return;
    if (button.dataset.action === 'edit') openTask(task);
    else {
      deletingId = task.id;
      $('#delete-description').textContent = '“' + task.name + '”删除后将无法恢复。';
      deleteDialog.showModal();
      $('#cancel-delete').focus();
    }
  });
  $('#close-delete').addEventListener('click', () => deleteDialog.close());
  $('#cancel-delete').addEventListener('click', () => deleteDialog.close());
  $('#confirm-delete').addEventListener('click', () => {
    tasks = tasks.filter((task) => task.id !== deletingId);
    if (!save()) return;
    deleteDialog.close();
    render();
    $('#add-task').focus();
    announce('任务已删除');
  });
  render();
})();
