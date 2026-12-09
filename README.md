# Nikotrics Business Website — Vanilla HTML, CSS & JavaScript

A complete conversion of the Nikotrics web application into a standalone, pure **HTML5**, **Vanilla CSS**, and **Vanilla JavaScript** project with **zero dependencies** and **no build step required**.

---

## 📁 Project Structure

```
nikotrics-vanilla/
├── index.html        # Semantic HTML5 markup, accessible landmarks, and SVG icons
├── style.css         # Pure CSS styling, CSS variables, dark/light themes, and responsive design
├── app.js            # Pure Vanilla JavaScript handling all interactive behavior and animations
└── README.md         # Documentation and setup instructions
```

---

## 🚀 How to Run

Because this project requires no build step, compilers, or `node_modules`, you can run it immediately with any of the following methods:

### Method 1: Direct File Opening
Double-click `index.html` or drag and drop it into any modern web browser (Chrome, Edge, Firefox, Safari).

### Method 2: Python Local Server
```bash
cd nikotrics-vanilla
python -m http.server 8000
```
Then visit `http://localhost:8000`.

### Method 3: VS Code Live Server / npx serve
If using VS Code, right-click `index.html` and select **"Open with Live Server"**, or run:
```bash
npx serve nikotrics-vanilla
```

---

## ✨ Features & Architecture

### 1. 🎨 Theme System (Dark & Light Mode)
- Configured via CSS variables with tailored HSL/Hex values and color schemes.
- **Toggle Switch**: Animated pill switch in the top navigation bar with Moon and Sun icons.
- **Persistence**: Automatically preserves user choice in `localStorage`.
- **Side-by-side Theme Cards**: A showcase section demonstrating both dark and light styling simultaneously.

### 2. ⚡ Cinematic Splash Screen
- Radiant blurred color blobs with frosted backdrop filter.
- Dynamic glowing text entrance and loading ring.
- Underline reveal bar and smooth fade-out into the hero section.

### 3. 📱 Responsive Navigation & Collapsible Sidebar
- **Collapsible Sidebar**: Toggle between 256px expanded mode and 72px compact icon-only mode with chevron icon rotation.
- **Auto-collapsing**: Intelligently collapses on viewports under 1100px.
- **Mobile Drawer**: Slide-in mobile drawer with frosted backdrop scrim and hamburger toggle for mobile devices.
- **ScrollSpy**: Automatically updates the active navigation state as you scroll through sections.

### 4. 💳 Dynamic Pricing Calculator
- **Monthly / Yearly Billing Toggle**: Switches pricing tiers seamlessly.
- **Real-time Recalculation**: Calculates 20% discount on yearly plans ($19 → $15, $49 → $39, $129 → $103).
- Smooth translateY & opacity number transitions on price change.

### 5. 📊 Feature Comparison Matrix
- Side-by-side comparison table featuring 9 core enterprise features.
- Highlighted column for the **Growth** tier.
- Responsive horizontal scroll wrapper.

### 6. ❓ Interactive FAQ Accordion
- Smooth height transitions powered by `scrollHeight`.
- Rotating plus icon that morphs to a close state (45° rotation).
- Accessible ARIA attributes (`aria-expanded`).

### 7. 💼 Company & Founder Bento Grids
- 13 bento-style cards across 3 categories:
  - **Company**: Blogs, Projects, Careers, Ongoing Projects, Gallery, Contact.
  - **Founder - Professional**: Profile, Researches, Innovation / Ideas, Working.
  - **Founder - Personal**: Trips, Hobbies / Skills, Currently Focusing On.
- Elevated hover effects with neon purple glows and smooth translateY motion.

### 8. 📝 Lead Generation & Trial Modal
- Accessible modal dialog with backdrop blur.
- Opens from any "Start Trial" or "Get in touch" CTA button.
- Clean form inputs with focus glow states.
- Interactive submission state switching to a confirmation screen ("You are in. Check your inbox...").
- Dismissible via Close button, Backdrop click, "Done" button, or the `Escape` key.

### 9. 🔝 Floating "Back to Top" Action
- Smooth fade and scale-in when scrolling past 600px.
- Smooth scrolling animation back to the top of the page.

### 10. 🎬 Scroll Reveal Animations
- High-performance `IntersectionObserver` triggering smooth staggered fade-in animations on scroll.
- Works offline with zero third-party animation libraries.

## Nikolink authentication setup

The Nikolink form uses Supabase Auth for password handling and stores profile details in a private `user_profiles` table. Passwords are never written to that table or a spreadsheet; Supabase Auth manages password storage.

1. Create a Supabase project and run [`supabase.sql`](./supabase.sql) in the Supabase SQL Editor. The script creates the profile table, signup trigger, and row-level security policies so signed-in users can read or update only their own profile.
2. In `nikolink.html`, replace `YOUR_PROJECT_ID` in `SUPABASE_URL` and `YOUR_SUPABASE_PUBLIC_ANON_KEY` in `SUPABASE_ANON_KEY` with your project URL and public anon/publishable key. Never put a service-role key in browser code.
3. Configure Supabase Auth email confirmation and add the deployed Nikolink URL to the project's allowed redirect URLs.
4. Serve the site over HTTP(S) (for example with VS Code Live Server). The registration form loads its worldwide university/institute choices from the Hipolabs university directory and requires network access.

Registration requires a name, university/institute, department/program, date of birth, contact number, EDU-domain email, and a password meeting the on-page rules. Password confirmation is checked as the user types. Login errors, including incorrect credentials, are displayed in the status banner.
