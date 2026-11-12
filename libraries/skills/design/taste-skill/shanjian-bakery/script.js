const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
menu.addEventListener('click', () => {
  const expanded = menu.getAttribute('aria-expanded') === 'true';
  menu.setAttribute('aria-expanded', String(!expanded));
  navigation.classList.toggle('open', !expanded);
});
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    navigation.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
  }
});
document.querySelector('#reservation-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const result = document.querySelector('#result');
  result.replaceChildren();
  const heading = document.createElement('strong');
  heading.textContent = '演示内容（未提交订单）';
  const details = document.createElement('p');
  details.textContent = `${data.get('item')} × ${data.get('quantity')} · 取餐日期：${data.get('date')}`;
  result.append(heading, details);
  if (data.get('note').trim()) {
    const note = document.createElement('p');
    note.textContent = `备注：${data.get('note').trim()}`;
    result.append(note);
  }
  result.hidden = false;
});
