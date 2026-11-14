(() => {
  const KEY = 'youxu.tasks.v1';
  const $ = (selector) => document.querySelector(selector);
  const list = $('#task-list');
  const dialog = $('#edit-dialog');
  const priorityNames = { high: '高优先级', medium: '中优先级', low: '低优先级' };
  let tasks = [];
  let filter = 'all';
  let editingId = null;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (Array.isArray(saved)) tasks = saved.filter(task => task && typeof task.id === 'string' && typeof task.title === 'string');
  } catch (error) { console.warn('无法读取本地任务', error); }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(tasks)); }
    catch (error) { alert('无法保存任务，请检查浏览器的存储设置。'); console.warn(error); }
  }
  function localDate(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
  function render() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const percentage = total ? Math.round(completed / total * 100) : 0;
    document.querySelectorAll('[data-total]').forEach(el => { el.textContent = total; });
    $('#heading-count').textContent = total;
    $('#completed-count').textContent = completed;
    $('#remaining').textContent = total - completed;
    $('#progress-percent').innerHTML = `${percentage}<span>%</span>`;
    $('#progress-ring').style.setProperty('--progress', `${percentage}%`);
    $('#progress-copy').innerHTML = total === 0 ? '从第一件小事开始，<br>今天也会很不错。' : completed === total ? '清单上的事都完成了，<br>好好享受此刻吧。' : '每完成一件小事，<br>都是向前的一步。';
    document.querySelectorAll('.filter').forEach(button => {
      const active = button.dataset.filter === filter;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    const query = $('#search').value.trim().toLocaleLowerCase();
    const visible = tasks.filter(task => (filter === 'all' || (filter === 'completed' ? task.completed : !task.completed)) && task.title.toLocaleLowerCase().includes(query));
    list.replaceChildren();
    visible.forEach(task => {
      const row = document.createElement('article');
      row.className = `task${task.completed ? ' completed' : ''}`; row.dataset.id = task.id;
      const check = document.createElement('input');
      check.type = 'checkbox'; check.className = 'task-check'; check.checked = !!task.completed;
      check.setAttribute('aria-label', `${task.completed ? '标记未完成' : '标记完成'}：${task.title}`);
      check.addEventListener('change', () => { task.completed = check.checked; save(); render(); const updated = [...list.children].find(item => item.dataset.id === task.id); (updated?.querySelector('.task-check') || document.querySelector('.filter.active')).focus(); });
      const body = document.createElement('div'); body.className = 'task-body';
      const title = document.createElement('div'); title.className = 'task-title'; title.textContent = task.title;
      const meta = document.createElement('div'); meta.className = 'task-meta';
      const priority = document.createElement('span'); priority.className = `priority ${task.priority}`; priority.textContent = priorityNames[task.priority] || priorityNames.medium; meta.append(priority);
      if (task.dueDate) {
        const due = document.createElement('span'); due.className = `due${!task.completed && task.dueDate < localDate(new Date()) ? ' overdue' : ''}`;
        due.textContent = `${!task.completed && task.dueDate < localDate(new Date()) ? '已逾期 · ' : '截止 '}${task.dueDate.replaceAll('-', '/')}`; meta.append(due);
      }
      body.append(title, meta);
      const actions = document.createElement('div'); actions.className = 'task-actions';
      const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'icon-button'; edit.setAttribute('aria-label', `编辑：${task.title}`); edit.title = '编辑任务';
      edit.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>';
      edit.addEventListener('click', () => { editingId = task.id; $('#edit-name').value = task.title; $('#edit-priority').value = task.priority || 'medium'; $('#edit-date').value = task.dueDate || ''; dialog.showModal(); $('#edit-name').focus(); });
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'icon-button'; remove.setAttribute('aria-label', `删除：${task.title}`); remove.title = '删除任务';
      remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
      remove.addEventListener('click', () => { if (confirm(`确定删除“${task.title}”吗？`)) { tasks = tasks.filter(item => item.id !== task.id); save(); render(); document.querySelector('.filter.active').focus(); } });
      actions.append(edit, remove); row.append(check, body, actions); list.append(row);
    });
    const empty = $('#empty-state'); empty.hidden = visible.length > 0;
    if (!visible.length) {
      $('#empty-title').textContent = query ? '没有找到相关任务' : filter === 'completed' ? '还没有完成的任务' : filter === 'active' && total ? '待办都完成了' : '清单还是空的';
      $('#empty-copy').textContent = query ? '试试其他关键词，或切换筛选条件。' : filter === 'completed' ? '完成一件事后，它会出现在这里。' : filter === 'active' && total ? '给自己一点时间，好好休息。' : '从上方添加一件小事，开始今天吧。';
    }
  }
  $('#add-form').addEventListener('submit', event => {
    event.preventDefault(); const input = $('#new-title'); const title = input.value.trim();
    if (!title) { input.value = ''; input.focus(); return; }
    tasks.unshift({ id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`, title, priority: $('#new-priority').value, dueDate: $('#new-date').value, completed: false });
    save(); input.value = ''; $('#new-date').value = ''; filter = 'all'; $('#search').value = ''; render(); input.focus();
  });
  document.querySelectorAll('.filter').forEach(button => button.addEventListener('click', () => { filter = button.dataset.filter; render(); }));
  $('#search').addEventListener('input', render);
  document.querySelectorAll('.close-dialog').forEach(button => button.addEventListener('click', () => dialog.close()));
  $('#edit-form').addEventListener('submit', event => {
    event.preventDefault(); const task = tasks.find(item => item.id === editingId); const name = $('#edit-name').value.trim();
    if (!name) { $('#edit-name').value = ''; $('#edit-name').focus(); return; }
    if (task) { task.title = name; task.priority = $('#edit-priority').value; task.dueDate = $('#edit-date').value; save(); }
    dialog.close(); render(); const updated = [...list.children].find(item => item.dataset.id === editingId); (updated?.querySelector('.task-actions button') || document.querySelector('.filter.active')).focus();
  });
  const now = new Date();
  $('#today').textContent = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(now);
  $('#date-month').textContent = `${now.getMonth() + 1}月`;
  $('#date-day').textContent = String(now.getDate()).padStart(2, '0');
  $('#date-weekday').textContent = new Intl.DateTimeFormat('zh-CN', { weekday: 'long' }).format(now);
  render();
})();
