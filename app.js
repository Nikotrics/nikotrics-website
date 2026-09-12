(function () {
  "use strict";

  /* ---------- Loading sequence ---------- */
  var loaderMark = document.getElementById("loaderMark");
  var word = "NIKOTRICS";
  word.split("").forEach(function (ch, i) {
    var span = document.createElement("span");
    span.textContent = ch;
    span.style.animationDelay = (i * 0.045) + "s";
    loaderMark.appendChild(span);
  });

  var loadingScreen = document.getElementById("screen-loading");
  window.addEventListener("load", function () {
    setTimeout(function () {
      loadingScreen.classList.add("is-leaving");
      setTimeout(function () {
        loadingScreen.style.display = "none";
        showScreen("screen-hub", false);
      }, 700);
    }, 2300);
  });

  /* ---------- Top-level screen routing ---------- */
  var screens = Array.prototype.slice.call(document.querySelectorAll(".screen"));

  function showScreen(id, animate) {
    screens.forEach(function (s) {
      s.classList.remove("is-active", "fade-in");
    });
    var target = document.getElementById(id);
    if (!target) return;
    target.classList.add("is-active");
    if (animate !== false) target.classList.add("fade-in");

    requestAnimationFrame(function () {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  document.addEventListener("click", function (e) {
    var goto = e.target.closest("[data-goto]");
    if (!goto) return;

    var targetId = goto.getAttribute("data-goto");
    var currentScreen = document.querySelector(".screen.is-active");

    if (currentScreen && currentScreen.id === "screen-founder-hub" && (targetId === "screen-professional" || targetId === "screen-personal")) {
      e.preventDefault();
      document.querySelectorAll("#screen-founder-hub .hub-card").forEach(function (card) {
        card.classList.toggle("is-selected", card === goto);
      });
      return;
    }

    e.preventDefault();
    showScreen(targetId);
  });

  /* ---------- Per sub-site behavior (sidebar nav, theme, mobile, back-to-top) ---------- */
  var sites = Array.prototype.slice.call(document.querySelectorAll(".site"));

  sites.forEach(function (site) {
    var nav = site.querySelectorAll(".site-nav-item");
    var panels = site.querySelectorAll(".panel");
    var sidebar = site.querySelector(".site-sidebar");
    var overlay = site.querySelector(".site-overlay");
    var hamburger = site.querySelector("[data-open-sidebar]");
    var closeTargets = site.querySelectorAll("[data-close-sidebar]");
    var themeBtn = site.querySelector("[data-theme-toggle]");
    var backToTop = site.querySelector("[data-back-to-top]");
    var mainScroller = site.querySelector(".site-main");

    function activatePanel(panelId) {
      var nextPanel = null;

      panels.forEach(function (p) {
        var isActive = p.getAttribute("data-panel-id") === panelId;
        p.classList.toggle("is-active", isActive);
        if (isActive) nextPanel = p;
      });

      nav.forEach(function (n) {
        n.classList.toggle("is-active", n.getAttribute("data-panel") === panelId);
      });

      closeSidebar();

      if (nextPanel) {
        requestAnimationFrame(function () {
          nextPanel.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
    }

    nav.forEach(function (item) {
      item.addEventListener("click", function (e) {
        e.preventDefault();
        activatePanel(item.getAttribute("data-panel"));
      });
    });

    // in-page CTA buttons that jump to a specific panel (e.g. hero "View projects")
    site.querySelectorAll("[data-goto-panel]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        activatePanel(btn.getAttribute("data-goto-panel"));
      });
    });

    function openSidebar() {
      sidebar.classList.add("is-open");
      overlay.classList.add("is-open");
    }
    function closeSidebar() {
      sidebar.classList.remove("is-open");
      overlay.classList.remove("is-open");
    }
    if (hamburger) hamburger.addEventListener("click", openSidebar);
    closeTargets.forEach(function (el) { el.addEventListener("click", closeSidebar); });

    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        var isDark = site.getAttribute("data-theme") === "dark";
        var next = isDark ? "light" : "dark";
        site.setAttribute("data-theme", next);
        var moon = themeBtn.querySelector("[data-icon-moon]");
        var sun = themeBtn.querySelector("[data-icon-sun]");
        var label = themeBtn.querySelector("[data-theme-label]");
        moon.style.display = next === "dark" ? "block" : "none";
        sun.style.display = next === "light" ? "block" : "none";
        label.textContent = next === "dark" ? "Dark" : "Light";
      });
    }

    if (backToTop) {
      window.addEventListener("scroll", function () {
        if (!site.classList.contains("is-active") && !site.closest(".screen").classList.contains("is-active")) return;
        backToTop.classList.toggle("is-visible", window.scrollY > 420);
      });
      backToTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  });
})();
