/**
 * Nikotrics Business Website — Pure Vanilla JavaScript
 * Zero dependencies, ultra lightweight, and performant.
 */

(function () {
  'use strict';

  // --- Constants & Data ---
  const SECTION_IDS = [
    'home', 'themes', 'pricing', 'compare', 'support',
    'blogs', 'projects', 'careers', 'ongoing', 'gallery', 'contact',
    'profile', 'researches', 'ideas', 'working',
    'trips', 'hobbies', 'focus'
  ];

  const PRICING_DATA = [
    { id: 'starter', m: 19 },
    { id: 'growth', m: 49 },
    { id: 'scale', m: 129 },
  ];

  // --- State Variables ---
  let isYearly = false;
  let isSidebarCollapsed = window.innerWidth < 1100;
  let isDrawerOpen = false;
  let currentTheme = localStorage.getItem('nikotrics-theme') || 'dark';

  // --- DOM Elements ---
  const html = document.documentElement;
  const splash = document.getElementById('splash');
  const splashInner = document.getElementById('splash-inner');
  const themeToggle = document.getElementById('theme-toggle');
  const themeKnob = document.getElementById('theme-knob');
  const iconMoon = themeKnob?.querySelector('.icon-moon');
  const iconSun = themeKnob?.querySelector('.icon-sun');
  const sidebar = document.getElementById('sidebar');
  const mainContent = document.getElementById('main-content');
  const collapseBtn = document.getElementById('collapse-btn');
  const collapseIconLeft = document.getElementById('collapse-icon-left');
  const collapseIconRight = document.getElementById('collapse-icon-right');
  const hamburgerBtn = document.getElementById('hamburger-btn');
  const hamburgerIconMenu = document.getElementById('hamburger-icon-menu');
  const hamburgerIconClose = document.getElementById('hamburger-icon-close');
  const drawerScrim = document.getElementById('drawer-scrim');
  const billingToggle = document.getElementById('billing-toggle');
  const lblMonthly = document.getElementById('lbl-monthly');
  const lblYearly = document.getElementById('lbl-yearly');
  const toTopBtn = document.getElementById('to-top');
  const modalOverlay = document.getElementById('modal-overlay');
  const modalBox = document.getElementById('modal-box');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const trialForm = document.getElementById('trial-form');
  const modalSuccess = document.getElementById('modal-success');
  const modalDoneBtn = document.getElementById('modal-done-btn');
  const fieldName = document.getElementById('field-name');

  // ==========================================
  // 1. Splash Screen & Hero Animation
  // ==========================================
  function initSplash() {
    if (!splash) {
      animateHero();
      return;
    }

    // Sequence timing matching GSAP context
    setTimeout(() => {
      splashInner?.classList.add('fade-up');
    }, 1450);

    setTimeout(() => {
      splash.classList.add('fade-out');
    }, 1800);

    setTimeout(() => {
      splash.style.display = 'none';
      animateHero();
    }, 2400);
  }

  function animateHero() {
    const heroElements = document.querySelectorAll('.hero-anim');
    heroElements.forEach((el, index) => {
      setTimeout(() => {
        el.classList.add('visible');
      }, index * 120 + 80);
    });
  }

  // ==========================================
  // 2. Theme Management (Dark / Light)
  // ==========================================
  function applyTheme(theme) {
    currentTheme = theme;
    html.setAttribute('data-theme', theme);
    localStorage.setItem('nikotrics-theme', theme);

    if (theme === 'light') {
      themeToggle?.classList.add('on');
      themeToggle?.setAttribute('aria-checked', 'true');
      if (iconMoon) iconMoon.style.display = 'none';
      if (iconSun) iconSun.style.display = 'block';
    } else {
      themeToggle?.classList.remove('on');
      themeToggle?.setAttribute('aria-checked', 'false');
      if (iconMoon) iconMoon.style.display = 'block';
      if (iconSun) iconSun.style.display = 'none';
    }
  }

  themeToggle?.addEventListener('click', () => {
    applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
  });

  // Apply initial theme
  applyTheme(currentTheme);

  // ==========================================
  // 3. Sidebar Collapse & Mobile Drawer
  // ==========================================
  function updateSidebarState() {
    if (isSidebarCollapsed) {
      sidebar?.classList.add('collapsed');
      mainContent?.classList.add('collapsed');
      if (collapseIconLeft) collapseIconLeft.style.display = 'none';
      if (collapseIconRight) collapseIconRight.style.display = 'block';
    } else {
      sidebar?.classList.remove('collapsed');
      mainContent?.classList.remove('collapsed');
      if (collapseIconLeft) collapseIconLeft.style.display = 'block';
      if (collapseIconRight) collapseIconRight.style.display = 'none';
    }
  }

  collapseBtn?.addEventListener('click', () => {
    isSidebarCollapsed = !isSidebarCollapsed;
    updateSidebarState();
  });

  function toggleDrawer(open) {
    isDrawerOpen = typeof open === 'boolean' ? open : !isDrawerOpen;
    if (isDrawerOpen) {
      sidebar?.classList.add('open');
      drawerScrim?.classList.add('show');
      hamburgerBtn?.setAttribute('aria-expanded', 'true');
      if (hamburgerIconMenu) hamburgerIconMenu.style.display = 'none';
      if (hamburgerIconClose) hamburgerIconClose.style.display = 'block';
    } else {
      sidebar?.classList.remove('open');
      drawerScrim?.classList.remove('show');
      hamburgerBtn?.setAttribute('aria-expanded', 'false');
      if (hamburgerIconMenu) hamburgerIconMenu.style.display = 'block';
      if (hamburgerIconClose) hamburgerIconClose.style.display = 'none';
    }
  }

  hamburgerBtn?.addEventListener('click', () => toggleDrawer());
  drawerScrim?.addEventListener('click', () => toggleDrawer(false));

  // Handle window resizing
  window.addEventListener('resize', () => {
    const shouldCollapse = window.innerWidth < 1100;
    if (shouldCollapse !== isSidebarCollapsed && window.innerWidth >= 768) {
      isSidebarCollapsed = shouldCollapse;
      updateSidebarState();
    }
    if (window.innerWidth >= 768 && isDrawerOpen) {
      toggleDrawer(false);
    }
  });

  // Initial sidebar setup
  updateSidebarState();

  // ==========================================
  // 4. Smooth Scrolling & Navigation
  // ==========================================
  function scrollToSection(id) {
    toggleDrawer(false);
    if (id === 'home' || id === '') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      e.preventDefault();
      const id = href.replace('#', '');
      scrollToSection(id);
    });
  });

  // ==========================================
  // 5. ScrollSpy & Back to Top
  // ==========================================
  const navLinks = document.querySelectorAll('.nav-links a');
  const sideLinks = document.querySelectorAll('.sidebar .side-item');

  function updateActiveNavigation() {
    let current = 'home';
    const scrollPos = window.scrollY;

    for (const id of SECTION_IDS) {
      const el = document.getElementById(id);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= 160) {
          current = id;
        }
      }
    }

    // Top navbar active status
    navLinks.forEach((a) => {
      const navTarget = a.getAttribute('data-nav');
      if (navTarget === current) {
        a.classList.add('active');
      } else {
        a.classList.remove('active');
      }
    });

    // Sidebar active status
    sideLinks.forEach((a) => {
      const sideTarget = a.getAttribute('data-side');
      if (sideTarget === current) {
        a.classList.add('active');
      } else {
        a.classList.remove('active');
      }
    });

    // Back to top button visibility
    if (scrollPos > 600) {
      toTopBtn?.classList.add('visible');
    } else {
      toTopBtn?.classList.remove('visible');
    }
  }

  window.addEventListener('scroll', updateActiveNavigation, { passive: true });
  toTopBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ==========================================
  // 6. Pricing Toggle (Monthly / Yearly)
  // ==========================================
  function updatePricing() {
    PRICING_DATA.forEach((plan) => {
      const amtEl = document.getElementById(`amt-${plan.id}`);
      const billedEl = document.getElementById(`billed-${plan.id}`);
      const finalMonthlyPrice = isYearly ? Math.round(plan.m * 0.8) : plan.m;
      const yearlyTotal = finalMonthlyPrice * 12;

      if (amtEl) {
        amtEl.style.opacity = '0';
        amtEl.style.transform = 'translateY(8px)';
        setTimeout(() => {
          amtEl.textContent = `$${finalMonthlyPrice}`;
          amtEl.style.opacity = '1';
          amtEl.style.transform = 'translateY(0)';
        }, 120);
      }

      if (billedEl) {
        billedEl.textContent = isYearly
          ? `Billed $${yearlyTotal} yearly`
          : 'Billed monthly';
      }
    });

    if (isYearly) {
      billingToggle?.classList.add('on');
      billingToggle?.setAttribute('aria-checked', 'true');
      lblMonthly?.classList.remove('on-label');
      lblYearly?.classList.add('on-label');
    } else {
      billingToggle?.classList.remove('on');
      billingToggle?.setAttribute('aria-checked', 'false');
      lblMonthly?.classList.add('on-label');
      lblYearly?.classList.remove('on-label');
    }
  }

  billingToggle?.addEventListener('click', () => {
    isYearly = !isYearly;
    updatePricing();
  });

  // ==========================================
  // 7. FAQ Accordion
  // ==========================================
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach((item) => {
    const btn = item.querySelector('.faq-q');
    const answer = item.querySelector('.faq-a');

    // Initialize initial state (e.g. item 1 open)
    if (item.classList.contains('open') && answer) {
      answer.style.height = `${answer.scrollHeight}px`;
    }

    btn?.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');

      // Close all other items
      faqItems.forEach((other) => {
        if (other !== item && other.classList.contains('open')) {
          other.classList.remove('open');
          const otherBtn = other.querySelector('.faq-q');
          const otherAnswer = other.querySelector('.faq-a');
          if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          if (otherAnswer) otherAnswer.style.height = '0px';
        }
      });

      // Toggle current
      if (isOpen) {
        item.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        if (answer) answer.style.height = '0px';
      } else {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        if (answer) answer.style.height = `${answer.scrollHeight}px`;
      }
    });
  });

  // ==========================================
  // 8. Start Trial Modal
  // ==========================================
  function openModal() {
    toggleDrawer(false);
    modalOverlay?.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
      fieldName?.focus();
    }, 100);
  }

  function closeModal() {
    modalOverlay?.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(() => {
      if (trialForm) trialForm.style.display = 'block';
      if (modalSuccess) modalSuccess.style.display = 'none';
      trialForm?.reset();
    }, 300);
  }

  document.querySelectorAll('.open-modal-btn').forEach((btn) => {
    btn.addEventListener('click', openModal);
  });

  modalCloseBtn?.addEventListener('click', closeModal);
  modalDoneBtn?.addEventListener('click', closeModal);

  modalOverlay?.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
      closeModal();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay?.classList.contains('open')) {
      closeModal();
    }
  });

  trialForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (trialForm) trialForm.style.display = 'none';
    if (modalSuccess) modalSuccess.style.display = 'block';
  });

  // ==========================================
  // 9. Scroll Reveal Animations (IntersectionObserver)
  // ==========================================
  function initScrollReveal() {
    const reveals = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    reveals.forEach((el) => observer.observe(el));
  }

  // --- Initialize App on DOMContentLoaded ---
  document.addEventListener('DOMContentLoaded', () => {
    initSplash();
    initScrollReveal();
    updateActiveNavigation();
  });
})();
