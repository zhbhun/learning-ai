const menuButton = document.querySelector('.menu-toggle');
const mobileMenu = document.querySelector('#mobile-menu');
function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
  mobileMenu.hidden = !open;
}
menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
mobileMenu.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !mobileMenu.hidden) { setMenu(false); menuButton.focus(); } });
document.querySelector('#review-action').addEventListener('click', (event) => { event.currentTarget.textContent = '已查看 · 演示'; event.currentTarget.disabled = true; });
document.querySelector('#trial-form').addEventListener('submit', (event) => { event.preventDefault(); document.querySelector('#form-result').textContent = '演示完成：信息未发送，也未保存。'; });
