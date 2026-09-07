(function () {
  const buttons = document.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('[data-category]');
  const modal = document.querySelector('.modal');
  const modalContent = document.querySelector('.modal-content');
  if (!buttons.length) return;
  buttons.forEach(button => button.addEventListener('click', () => { buttons.forEach(item => item.classList.remove('active')); button.classList.add('active'); const filter = button.dataset.filter; cards.forEach(card => { card.hidden = filter !== 'all' && card.dataset.category !== filter; }); }));
  document.querySelectorAll('[data-project]').forEach(button => button.addEventListener('click', () => { if (!modal) return; modalContent.innerHTML = '<span class="tag">Project brief</span><h2>' + button.dataset.project + '</h2><p>This project is a clearly marked placeholder. Replace this overview, problem statement, solution, results, gallery, and repository link with verified project information before publishing.</p><p><strong>Technologies:</strong> [ADD TECHNOLOGIES]</p><p><strong>Status:</strong> [ADD PROJECT STATUS]</p>'; modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); }));
  document.querySelectorAll('.modal-close').forEach(button => button.addEventListener('click', () => { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); }));
  if (modal) modal.addEventListener('click', event => { if (event.target === modal) modal.classList.remove('open'); });
})();