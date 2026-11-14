/* 固定的 30 天虚构记录；所有汇总和图表都从这些逐日记录计算。 */
const branches = [
  { id: 'central', name: '中心馆', short: '中', base: 76, overdue: 18 },
  { id: 'riverside', name: '滨河馆', short: '滨', base: 55, overdue: 11 },
  { id: 'garden', name: '花园馆', short: '花', base: 39, overdue: 7 }
];
const tasks = [
  { branch: 'central', title: '跟进逾期较久的借阅记录', detail: '8 本图书已逾期超过 14 天', type: '逾期跟进' },
  { branch: 'riverside', title: '核对一批待上架还书', detail: '归还图书 12 本，等待入架', type: '馆藏整理' },
  { branch: 'central', title: '检查预约图书到馆情况', detail: '3 本预约图书等待通知读者', type: '预约处理' },
  { branch: 'riverside', title: '处理破损图书登记', detail: '2 本图书待确认修复方式', type: '馆藏维护' }
];
const data = Array.from({ length: 30 }, (_, day) => {
  const date = new Date(Date.UTC(2026, 9, 16 + day)).toISOString().slice(0, 10);
  return branches.map((branch, index) => {
    const variation = [0, 9, 4, -3, 12, 22, 14][day % 7];
    const loans = branch.base + variation + ((day * (index + 3) + index * 5) % 13) - 6;
    const returns = branch.base - 4 + [3, -2, 7, 4, 10, 13, 6][day % 7] + ((day * (index + 2)) % 9) - 4;
    return { date, branch: branch.id, loans, returns, overdue: branch.overdue };
  });
}).flat();

const state = { days: 7, branch: 'all', sort: 'desc' };
const byId = id => document.getElementById(id);
const format = value => new Intl.NumberFormat('zh-CN').format(value);
const shortDate = date => Number(date.slice(5, 7)) + '/' + Number(date.slice(8, 10));
const longDate = date => date.replaceAll('-', '.');
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

function drawChart(daily) {
  const width = Math.max(byId('chart').clientWidth, 280), height = 190, left = 40, right = 12, top = 10, bottom = 28;
  const plotWidth = width - left - right, plotHeight = height - top - bottom;
  const max = Math.ceil(Math.max(...daily.map(day => day.loans)) / 40) * 40;
  const x = index => left + (plotWidth * index / (daily.length - 1));
  const y = value => top + plotHeight - value / max * plotHeight;
  const points = daily.map((day, index) => x(index).toFixed(1) + ',' + y(day.loans).toFixed(1)).join(' ');
  let svg = '<svg viewBox="0 0 ' + width + ' 190" preserveAspectRatio="none" aria-hidden="true">';
  for (let tick = 0; tick <= 4; tick++) {
    const value = max * tick / 4;
    const position = y(value);
    svg += '<line x1="' + left + '" y1="' + position + '" x2="' + (width - right) + '" y2="' + position + '" stroke="#e9efea" stroke-width="1" vector-effect="non-scaling-stroke"/>';
    svg += '<text x="30" y="' + (position + 3) + '" text-anchor="end">' + value + '</text>';
  }
  const labelIndices = daily.length === 7 ? [0, 1, 2, 3, 4, 5, 6] : [0, 7, 14, 21, 29];
  labelIndices.forEach(index => {
    const anchor = index === 0 ? 'start' : index === daily.length - 1 ? 'end' : 'middle';
    svg += '<text x="' + x(index) + '" y="183" text-anchor="' + anchor + '">' + shortDate(daily[index].date) + '</text>';
  });
  svg += '<polygon points="' + left + ',' + y(0) + ' ' + points + ' ' + x(daily.length - 1) + ',' + y(0) + '" fill="#e9f3ec"/>';
  svg += '<polyline points="' + points + '" fill="none" stroke="#3c8469" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
  if (daily.length === 7) daily.forEach((day, index) => {
    svg += '<circle cx="' + x(index) + '" cy="' + y(day.loans) + '" r="3" fill="#fff" stroke="#3c8469" stroke-width="2" vector-effect="non-scaling-stroke"/>';
  });
  svg += '</svg>';
  byId('chart').innerHTML = svg;
  const peak = daily.reduce((best, day) => day.loans > best.loans ? day : best);
  byId('chart').setAttribute('aria-label', '每日借阅趋势，' + shortDate(daily[0].date) + '至' + shortDate(daily.at(-1).date) + '，最高 ' + format(peak.loans) + ' 次。下方可展开每日数据表。');
  byId('daily-rows').innerHTML = daily.map(day => '<tr><td>' + longDate(day.date) + '</td><td>' + format(day.loans) + ' 次</td></tr>').join('');
  byId('daily-average').innerHTML = format(Math.round(sum(daily, 'loans') / daily.length)) + ' <small>次 / 天</small>';
  byId('peak-date').textContent = shortDate(peak.date);
  byId('peak-value').textContent = format(peak.loans) + ' 次';
  byId('chart-caption').textContent = '横轴：日期　·　纵轴：每日借阅次数（次）';
}

function render() {
  const dates = [...new Set(data.map(row => row.date))].slice(-state.days);
  const rows = data.filter(row => dates.includes(row.date) && (state.branch === 'all' || row.branch === state.branch));
  const selectedBranches = branches.filter(branch => state.branch === 'all' || branch.id === state.branch);
  const daily = dates.map(date => ({ date, loans: sum(rows.filter(row => row.date === date), 'loans') }));
  const totalLoans = sum(rows, 'loans');
  const lastRows = rows.filter(row => row.date === dates.at(-1));
  byId('period').textContent = longDate(dates[0]) + ' — ' + longDate(dates.at(-1));
  byId('loans').textContent = format(totalLoans);
  byId('returns').textContent = format(sum(rows, 'returns'));
  byId('overdue').textContent = format(sum(lastRows, 'overdue'));
  byId('trend-subtitle').textContent = (state.branch === 'all' ? '全部分馆' : selectedBranches[0].name) + ' · ' + shortDate(dates[0]) + '—' + shortDate(dates.at(-1)) + ' 每日借阅次数';
  document.querySelectorAll('[data-days]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.days) === state.days)));
  drawChart(daily);

  const summaries = selectedBranches.map(branch => {
    const branchRows = rows.filter(row => row.branch === branch.id);
    return { ...branch, loans: sum(branchRows, 'loans'), returns: sum(branchRows, 'returns'), overdue: branchRows.at(-1).overdue };
  }).sort ( (a, b) => state.sort === 'desc' ? b.loans - a.loans : a.loans - b.loans );
  byId('branch-rows').innerHTML = summaries.map(branch => {
    const share = totalLoans ? Math.round(branch.loans / totalLoans * 100) : 0;
    return '<tr><td><span class="branch-name"><span class="branch-symbol" aria-hidden="true">' + branch.short + '</span>' + branch.name + '</span></td><td data-label="借阅（次）">' + format(branch.loans) + '</td><td data-label="归还（次）">' + format(branch.returns) + '</td><td data-label="逾期未还（本）">' + format(branch.overdue) + '</td><td data-label="借阅占比"><span class="share"><span class="share-track" aria-hidden="true"><i style="width:' + share + '%"></i></span>' + share + '%</span></td></tr>';
  }).join('');
  const visibleTasks = tasks.filter(task => state.branch === 'all' || task.branch === state.branch);
  byId('task-count').textContent = visibleTasks.length;
  byId('tasks').innerHTML = visibleTasks.length ? visibleTasks.map(task => {
    const branch = branches.find(item => item.id === task.branch);
    return '<article class="task"><span class="task-dot" aria-hidden="true"></span><div><strong>' + task.title + '</strong><p>' + branch.name + ' · ' + task.detail + '</p></div><span class="task-tag">' + task.type + '</span></article>';
  }).join('') : '<div class="empty-state"><strong>该分馆暂无待处理事项</strong><span>当前没有需要跟进的模拟记录。</span></div>';
}

document.querySelectorAll('[data-days]').forEach(button => button.addEventListener('click', () => { state.days = Number(button.dataset.days); render(); }));
byId('branch').addEventListener('change', event => { state.branch = event.target.value; render(); });
byId('sort').addEventListener('change', event => { state.sort = event.target.value; render(); });
window.addEventListener('resize', render);
render();
