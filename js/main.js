(function () {
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const menu = document.querySelector('.nav-links');
  const menuButton = document.querySelector('.menu-toggle');
  const themeButton = document.querySelector('.theme-toggle');
  const savedTheme = localStorage.getItem('nikotrics-theme');
  if (savedTheme) root.dataset.theme = savedTheme;
  function setTheme(theme) { root.dataset.theme = theme; localStorage.setItem('nikotrics-theme', theme); if (themeButton) themeButton.textContent = theme === 'dark' ? '☼' : '◐'; }
  if (themeButton) { setTheme(root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')); themeButton.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark')); }
  if (menuButton && menu) { menuButton.addEventListener('click', () => { const open = menu.classList.toggle('open'); document.body.classList.toggle('menu-open', open); menuButton.setAttribute('aria-expanded', open); }); document.addEventListener('click', (event) => { if (!menu.contains(event.target) && !menuButton.contains(event.target)) { menu.classList.remove('open'); document.body.classList.remove('menu-open'); } }); menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => { menu.classList.remove('open'); document.body.classList.remove('menu-open'); })); }
  window.addEventListener('scroll', () => { if (header) header.classList.toggle('scrolled', window.scrollY > 10); const back = document.querySelector('.back-top'); if (back) back.classList.toggle('visible', window.scrollY > 500); }, { passive: true });
  document.querySelectorAll('[data-scroll]').forEach(link => link.addEventListener('click', event => { const target = document.querySelector(link.dataset.scroll); if (target) { event.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); } }));
  document.querySelectorAll('.faq-question').forEach(button => button.addEventListener('click', () => button.closest('.faq-item').classList.toggle('open')));
  const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); } }), { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
  document.querySelectorAll('[data-counter]').forEach(counter => { const target = Number(counter.dataset.counter); const countObserver = new IntersectionObserver(entries => { if (entries[0].isIntersecting) { let value = 0; const step = Math.max(1, Math.ceil(target / 35)); const timer = setInterval(() => { value = Math.min(target, value + step); counter.textContent = value + (counter.dataset.suffix || ''); if (value >= target) clearInterval(timer); }, 30); countObserver.disconnect(); } }); countObserver.observe(counter); });
  const back = document.querySelector('.back-top'); if (back) back.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();