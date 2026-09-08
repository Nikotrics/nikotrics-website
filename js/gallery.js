// Gallery lightbox: opens a larger local or remote placeholder image without a framework.
(function () {
  const lightbox = document.querySelector('.lightbox');
  const image = lightbox && lightbox.querySelector('img');
  const closeButton = lightbox && lightbox.querySelector('.lightbox-close');
  if (!lightbox || !image) return;
  function close() { lightbox.classList.remove('open'); lightbox.setAttribute('aria-hidden', 'true'); image.removeAttribute('src'); }
  document.querySelectorAll('[data-lightbox]').forEach(item => item.addEventListener('click', () => { image.src = item.dataset.lightbox; image.alt = item.querySelector('img')?.alt || 'Expanded gallery image'; lightbox.classList.add('open'); lightbox.setAttribute('aria-hidden', 'false'); }));
  closeButton.addEventListener('click', close);
  lightbox.addEventListener('click', event => { if (event.target === lightbox) close(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
})();
