const form = document.querySelector('#ride-form');
const message = document.querySelector('#form-message');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  message.textContent = '演示完成：信息未发送，也未创建真实预约。';
});
form.addEventListener('input', () => { message.textContent = ''; });
