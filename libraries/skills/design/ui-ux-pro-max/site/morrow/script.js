const form = document.querySelector('.ride-form');
const status = document.querySelector('.form-status');
const summary = document.querySelector('.error-summary');
const requiredFields = [document.querySelector('#name'), document.querySelector('#contact')];

function validate(field) {
  const error = document.querySelector(`#${field.id}-error`);
  const missing = !field.value.trim();
  field.setAttribute('aria-invalid', String(missing));
  error.textContent = missing ? (field.id === 'name' ? '请填写称呼。' : '请填写演示用联系方式。') : '';
  if (field.id === 'name') field.setAttribute('aria-describedby', 'name-error');
  return !missing;
}
requiredFields.forEach(field => field.addEventListener('blur', () => {
  if (field.dataset.touched) validate(field);
}));
form.addEventListener('submit', event => {
  event.preventDefault();
  status.textContent = '';
  const results = requiredFields.map(field => { field.dataset.touched = 'true'; return validate(field); });
  if (results.includes(false)) {
    const list = summary.querySelector('ul');
    list.replaceChildren();
    requiredFields.forEach((field, index) => {
      if (!results[index]) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = `#${field.id}`;
        link.textContent = document.querySelector(`#${field.id}-error`).textContent;
        item.append(link);
        list.append(item);
      }
    });
    summary.hidden = false;
    summary.focus();
    return;
  }
  summary.hidden = true;
  status.textContent = '演示完成：信息未发送或保存，也未创建真实预约。';
});
