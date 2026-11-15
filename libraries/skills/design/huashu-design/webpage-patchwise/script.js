const trialForm = document.querySelector('#trial-form');
const formStatus = document.querySelector('#form-status');

trialForm.addEventListener('submit', (event) => {
  event.preventDefault();
  formStatus.textContent = '演示完成：信息没有发送或保存。';
  trialForm.reset();
});

trialForm.addEventListener('input', () => {
  formStatus.textContent = '仅供演示，不会提交数据。';
});
