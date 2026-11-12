const form = document.getElementById('demo-form');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  document.getElementById('form-result').textContent = '演示完成：信息没有发送或保存，尚未预约试骑。';
});
