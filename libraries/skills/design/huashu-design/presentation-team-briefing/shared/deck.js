(() => {
  const slides = [...document.querySelectorAll('.slide')];
  const previous = document.querySelector('#previous');
  const next = document.querySelector('#next');
  const counter = document.querySelector('#counter');
  const key = 'yuelin-briefing-slide';
  let stored = 0;
  try { stored = Number(localStorage.getItem(key)) || 0; } catch (_) {}
  const hash = /^#slide-(\d+)$/.exec(location.hash);
  let current = Math.max(0, Math.min(slides.length - 1, hash ? Number(hash[1]) - 1 : stored));
  function resize() {
    document.documentElement.style.setProperty('--scale', Math.min(innerWidth / 1600, innerHeight / 900));
  }
  function show(index) {
    current = Math.max(0, Math.min(slides.length - 1, index));
    slides.forEach((slide, i) => { slide.classList.toggle('is-active', i === current); slide.setAttribute('aria-hidden', String(i !== current)); });
    counter.textContent = `${current + 1} / ${slides.length}`;
    previous.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    try { localStorage.setItem(key, String(current)); } catch (_) {}
    history.replaceState(null, '', `#slide-${current + 1}`);
    if (matchMedia('(max-width:700px)').matches) window.scrollTo(0, 0);
  }
  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, textarea, select')) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { event.preventDefault(); show(current + 1); }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { event.preventDefault(); show(current - 1); }
  });
  addEventListener('resize', resize);
  resize();
  show(current);
})();
