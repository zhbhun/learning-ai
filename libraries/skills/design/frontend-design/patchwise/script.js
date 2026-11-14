const trialForm = document.querySelector('#trial-form');
const feedback = document.querySelector('#form-feedback');

trialForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!trialForm.reportValidity()) return;
  feedback.textContent = '演示完成：你的信息没有发送或保存。';
});

trialForm.addEventListener('input', () => {
  feedback.textContent = '';
});
