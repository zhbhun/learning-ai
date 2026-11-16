(() => {
  const storageKey = 'day-order-tasks-v1';
  const $ = (selector) => document.querySelector(selector);
  const form = $('#task-form');
  const title = $('#task-title');
  const priority = $('#task-priority');
  const date = $('#task-date');
  const list = $('#task-list');
  const empty = $('#empty-state');
  const search = $('#search');
  const announcement = $('#announcement');
  let tasks = [];
  let filter = 'all';
  let editingId = null;

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(saved)) tasks = saved;
  } catch (_) {
    $('#storage-error').hidden = false;
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(tasks));
      $('#storage-error').hidden = true;
    } catch (_) {
      $('#storage-error').hidden = false;
    }
  }

  function resetForm() {
    editingId = null;
    form.reset();
    $('#form-label').textContent = '添加任务';
    $('#submit-button').innerHTML = '<span>＋</span> 添加任务';
    $('#cancel-edit').hidden = true;
  }

  function render() {
    const done = tasks.filter((task) => task.completed).length;
    $('#total-count').textContent = tasks.length;
    $('#done-count').textContent = done;
    $('#filter-count').textContent = tasks.length;
    $('#progress-bar').style.width = `${tasks.length ? done / tasks.length * 100 : 0}%`;
    $('#progress-copy').textContent = tasks.length ? `已完成 ${done} / ${tasks.length}，${done === tasks.length ? '做得很好。' : '继续保持。'}` : '记录第一件事，开启今天。';
    document.querySelectorAll('.filter').forEach((button) => {
      const active = button.dataset.filter === filter;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    const query = search.value.trim().toLocaleLowerCase();
    const visible = tasks.filter((task) => (filter === 'all' || (filter === 'completed' ? task.completed : !task.completed)) && task.title.toLocaleLowerCase().includes(query));
    list.replaceChildren();
    const priorityNames = { high: '高优先级', medium: '中优先级', low: '低优先级' };
    for (const task of visible) {
      const row = document.createElement('li');
      row.className = `task-row${task.completed ? ' completed' : ''}`;
      const check = document.createElement('button');
      check.type = 'button';
      check.dataset.taskId = task.id;
      check.className = `check${task.completed ? ' checked' : ''}`;
      check.textContent = task.completed ? '✓' : '';
      check.setAttribute('aria-label', `${task.completed ? '标记为未完成' : '标记为完成'}：${task.title}`);
      check.addEventListener('click', () => {
        task.completed = !task.completed;
        save(); render();
        const updated = [...list.querySelectorAll('.check')].find((button) => button.dataset.taskId === task.id);
        (updated || document.querySelector('.filter.active')).focus();
        announcement.textContent = `“${task.title}”已标记为${task.completed ? '完成' : '未完成'}。`;
      });
      const content = document.createElement('div');
      content.className = 'task-content';
      const name = document.createElement('strong');
      name.textContent = task.title;
      const details = document.createElement('span');
      const dot = document.createElement('i');
      dot.className = `priority ${task.priority}`;
      details.append(dot, document.createTextNode(priorityNames[task.priority] || '中优先级'));
      if (task.date) {
        const [year, month, day] = task.date.split('-');
        details.append(document.createTextNode(`  ·  ${year}年${Number(month)}月${Number(day)}日截止`));
      }
      content.append(name, details);
      const actions = document.createElement('div');
      actions.className = 'row-actions';
      const edit = document.createElement('button');
      edit.type = 'button'; edit.textContent = '编辑'; edit.setAttribute('aria-label', `编辑：${task.title}`);
      edit.addEventListener('click', () => {
        editingId = task.id;
        title.value = task.title; priority.value = task.priority; date.value = task.date || '';
        $('#form-label').textContent = '编辑任务';
        $('#submit-button').textContent = '保存修改';
        $('#cancel-edit').hidden = false;
        title.focus();
      });
      const remove = document.createElement('button');
      remove.type = 'button'; remove.textContent = '删除'; remove.setAttribute('aria-label', `删除：${task.title}`);
      remove.addEventListener('click', () => {
        if (!window.confirm(`确定删除“${task.title}”吗？`)) return;
        tasks = tasks.filter((item) => item.id !== task.id);
        if (editingId === task.id) resetForm();
        save(); render();
        document.querySelector('.filter.active').focus();
        announcement.textContent = `已删除“${task.title}”。`;
      });
      actions.append(edit, remove);
      row.append(check, content, actions);
      list.append(row);
    }
    empty.hidden = visible.length > 0;
    if (!visible.length) {
      const heading = document.createElement('strong');
      const text = document.createElement('span');
      if (query) { heading.textContent = '没有找到相关任务'; text.textContent = '换个关键词试试。'; }
      else if (filter === 'completed') { heading.textContent = '还没有完成的任务'; text.textContent = '每完成一件事，都会出现在这里。'; }
      else if (filter === 'active' && tasks.length) { heading.textContent = '待办都完成了'; text.textContent = '做得很好，给自己一点休息时间。'; }
      else { heading.textContent = '这里还是空的'; text.textContent = '写下第一件想做的事吧。'; }
      empty.replaceChildren(heading, text);
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = title.value.trim();
    if (!value) { title.setCustomValidity('请输入任务内容'); title.reportValidity(); return; }
    title.setCustomValidity('');
    if (editingId !== null) {
      const task = tasks.find((item) => item.id === editingId);
      if (task) Object.assign(task, { title: value, priority: priority.value, date: date.value });
      announcement.textContent = `已保存“${value}”。`;
    } else {
      tasks.unshift({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, title: value, priority: priority.value, date: date.value, completed: false });
      filter = 'all'; search.value = '';
      announcement.textContent = `已添加“${value}”。`;
    }
    save(); resetForm(); render(); title.focus();
  });
  title.addEventListener('input', () => title.setCustomValidity(''));
  $('#cancel-edit').addEventListener('click', () => { resetForm(); title.focus(); });
  document.querySelectorAll('.filter').forEach((button) => button.addEventListener('click', () => { filter = button.dataset.filter; render(); }));
  search.addEventListener('input', render);
  render();
})();
