(function () {
  const form = document.querySelector('#contact-form');
  if (!form) return;
  form.addEventListener('submit', event => { event.preventDefault(); const message = document.querySelector('.form-message'); const email = form.querySelector('[type=email]'); const text = form.querySelector('textarea'); if (!form.checkValidity() || !email.value.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/) || text.value.trim().length < 20) { message.textContent = 'Please complete all required fields and write at least 20 characters in your message.'; message.setAttribute('role', 'alert'); return; } message.textContent = 'Thanks. Your message passed validation. Connect this form to Formspree, EmailJS, or your backend before publishing.'; form.reset(); });
  // No email is sent from this static frontend. Add the chosen provider endpoint here later.
})();