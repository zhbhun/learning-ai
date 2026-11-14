const form = document.querySelector('#trial-form');
const email = document.querySelector('#email');
const message = document.querySelector('#form-message');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  message.textContent = '演示完成：你的信息没有发送或保存。';
});

email.addEventListener('input', () => {
  message.textContent = '';
});
