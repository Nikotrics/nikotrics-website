# Nikotrics website

A production-ready static company website foundation for an engineering and technology practice. It uses only semantic HTML5, CSS3, and vanilla JavaScript and can be served directly from Cloudflare Pages or any static host.

## Features

- Responsive multi-page company site
- Sticky navigation with mobile menu
- Light/dark theme saved in `localStorage`
- Scroll reveal and animated counters with reduced-motion support
- Portfolio category filtering and project detail modal
- FAQ accordion and client-side contact validation
- SEO titles, descriptions, canonical placeholders, and accessible structure

## Run locally

No build step or Node.js is required. Open `index.html` directly, or serve the folder with any static server. For example, VS Code Live Server works well.

## Customize

Replace every `[ADD ...]`, `[YEAR]`, `[EMAIL]`, and bracketed social link in the HTML with verified company information. Update design tokens at the top of `style.css`. Add real images under `assets/images/` and replace the marked visual placeholders with local paths.

## Add projects

Copy a `.project-card` in `portfolio.html`, set its `data-category`, replace the content, and add a matching filter button if needed. Project modals are populated by `js/portfolio.js`; extend the project data there when detailed content is ready.

## Contact form

`js/contact.js` validates the form but intentionally does not pretend to send email. Connect the form to Formspree, EmailJS, a Cloudflare Worker, or a private backend endpoint before launch. Keep API keys and secrets server-side.

## Deploy

Upload the repository contents to Cloudflare Pages with no build command and the project root as the output directory. All links are relative, so the site is also compatible with GitHub Pages and ordinary static hosting.