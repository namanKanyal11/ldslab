/* ==========================================================================
   Learning & Decisions Lab (LDL) — Shared Layout Engine
   Requires <body data-root="./" data-page="home"> (adjust data-root per depth:
   "./" at root, "../" in subpages, "../../" in people/pi/index.html).
   ========================================================================== */

(function () {
  "use strict";

  const NAV_ITEMS = [
    { id: "home", label: "Home", href: "" },
    { id: "research", label: "Research", href: "research/" },
    { id: "people", label: "People", href: "people/" },
    { id: "publications", label: "Publications", href: "publications/" },
    { id: "play", label: "RL Play", href: "play/" },
    { id: "gallery", label: "Gallery", href: "gallery/" },
    { id: "contact", label: "Contact", href: "contact/" }
  ];

  const MOBILE_BREAKPOINT = 980;

  // Ensure light mode and clear any previously saved dark-mode preference
  document.documentElement.removeAttribute("data-theme");
  try {
    localStorage.removeItem("ldl-theme");
  } catch (e) {
    /* ignore storage failures in private mode */
  }

  // Read global LAB_DATA safely (const in data.js creates a lexical binding, not window.LAB_DATA)
  const DATA = typeof LAB_DATA !== "undefined" ? LAB_DATA : {};
  if (typeof LAB_DATA === "undefined") {
    console.warn(
      "[LDL] LAB_DATA was not found. Make sure data.js is loaded before layout.js and has no syntax errors."
    );
  }

  const META = Object.assign(
    {
      labName: "Learning & Decisions Lab",
      shortName: "LDL",
      institute: "Indian Institute of Science Education and Research, Bhopal",
      instituteShort: "IISER Bhopal",
      email: "vivekdeulkar@iiserb.ac.in",
      locationLines: ["[Room XXX, Academic Building]", "IISER Bhopal, Bhauri, MP 462066"],
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=IISER+Bhopal+Bhauri+Madhya+Pradesh+462066",
      joinFormUrl: "#",
      githubUrl: "#",
      lastUpdated: "December 2026"
    },
    DATA.meta || {}
  );

  // Normalize data-root so relative URLs work everywhere (Live Server, GitHub project URL, custom domain)
  const rawRoot = (document.body.getAttribute("data-root") || "./").trim();
  const ROOT = rawRoot === "" ? "./" : rawRoot.endsWith("/") ? rawRoot : rawRoot + "/";
  const CURRENT_PAGE = (document.body.getAttribute("data-page") || "").trim().toLowerCase();

  function resolve(path) {
    if (!path) return ROOT;
    if (/^(https?:|mailto:|tel:|#)/i.test(path)) return path;
    return ROOT + path.replace(/^\.\//, "");
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isPlaceholderUrl(url) {
    if (!url) return true;
    const trimmed = String(url).trim();
    return trimmed === "" || trimmed === "#" || trimmed.startsWith("[");
  }

  function isExternalUrl(url) {
    return /^https?:\/\//i.test(String(url || "").trim());
  }

  // ---------- Toast Notification ----------
  let toastEl = null;
  let toastTimer = null;

  function showToast(message, durationMs) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, durationMs || 2600);
  }

  function copyText(text, successMsg) {
    const done = function () {
      showToast(successMsg || "Copied to clipboard.");
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }

    function fallbackCopy() {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        done();
      } catch (e) {
        showToast("Could not copy automatically — please copy manually.");
      }
      document.body.removeChild(area);
    }
  }

  // ---------- Inline Logo & Menu Icons ----------
  function logoSvg() {
    return (
      '<svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true">' +
      '<rect width="64" height="64" rx="14" style="fill: var(--accent);"/>' +
      '<path d="M32 11v42M11 32h42" stroke="rgba(255,255,255,0.22)" stroke-width="1.6"/>' +
      '<circle cx="20" cy="44" r="4.8" style="fill: var(--start);"/>' +
      '<path d="M20 39V26Q20 20 26 20H35" fill="none" style="stroke: var(--accent-contrast);" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M31 14L38 20L31 26" fill="none" style="stroke: var(--accent-contrast);" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="45" cy="20" r="6" style="fill: var(--reward);"/>' +
      "</svg>"
    );
  }

  const MENU_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4 7h16M4 12h16M4 17h16"/>' +
    "</svg>";

  const CLOSE_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M6 6l12 12M18 6L6 18"/>' +
    "</svg>";

  // ---------- Build Navbar ----------
  function renderHeader() {
    let header = document.getElementById("site-header");
    if (!header) {
      header = document.createElement("header");
      header.id = "site-header";
      document.body.prepend(header);
    }
    header.className = "site-header";

    const linksHtml = NAV_ITEMS.map(function (item) {
      const isActive = CURRENT_PAGE === item.id;
      return (
        "<li" +
        (isActive ? ' class="is-active"' : "") +
        '><a href="' +
        escapeHtml(resolve(item.href)) +
        '"' +
        (isActive ? ' class="is-active" aria-current="page"' : "") +
        ">" +
        escapeHtml(item.label) +
        "</a></li>"
      );
    }).join("");

    header.innerHTML =
      '<div class="container nav-inner">' +
      '  <a class="brand" href="' + escapeHtml(resolve("")) + '">' +
      logoSvg() +
      '    <span class="brand-text">' +
      '      <span class="brand-name">' + escapeHtml(META.labName) + "</span>" +
      "    </span>" +
      "  </a>" +
      '  <nav class="desktop-nav" aria-label="Primary navigation">' +
      '    <ul class="nav-links">' + linksHtml + "</ul>" +
      "  </nav>" +
      '  <button type="button" class="icon-btn menu-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-nav">' +
      MENU_ICON +
      "  </button>" +
      "</div>" +
      '<nav id="mobile-nav" class="mobile-nav" aria-label="Mobile navigation">' +
      "  <ul>" + linksHtml + "</ul>" +
      "</nav>";

    // Bind mobile menu drawer
    const menuBtn = header.querySelector(".menu-toggle");
    const mobileNav = header.querySelector("#mobile-nav");

    function closeMenu() {
      mobileNav.classList.remove("is-open");
      menuBtn.setAttribute("aria-expanded", "false");
      menuBtn.setAttribute("aria-label", "Open menu");
      menuBtn.innerHTML = MENU_ICON;
    }

    menuBtn.addEventListener("click", function () {
      const open = mobileNav.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menuBtn.innerHTML = open ? CLOSE_ICON : MENU_ICON;
    });

    mobileNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mobileNav.classList.contains("is-open")) {
        closeMenu();
        menuBtn.focus();
      }
    });

    document.addEventListener("click", function (e) {
      if (mobileNav.classList.contains("is-open") && !header.contains(e.target)) {
        closeMenu();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > MOBILE_BREAKPOINT) closeMenu();
    });
  }

  // ---------- Build Footer ----------
  function renderFooter() {
    let footer = document.getElementById("site-footer");
    if (!footer) {
      footer = document.createElement("footer");
      footer.id = "site-footer";
      document.body.appendChild(footer);
    }
    footer.className = "site-footer";

    const addressHtml = (META.locationLines || [])
      .map(function (line) {
        return escapeHtml(line);
      })
      .join("<br>");

    const quickLinksHtml = NAV_ITEMS.map(function (item) {
      return (
        '<li><a href="' +
        escapeHtml(resolve(item.href)) +
        '">' +
        escapeHtml(item.label) +
        "</a></li>"
      );
    }).join("");

    const githubLink = isPlaceholderUrl(META.githubUrl)
      ? '<li><a href="' + escapeHtml(resolve("contact/")) + '">GitHub Organization (coming soon)</a></li>'
      : '<li><a href="' + escapeHtml(META.githubUrl) + '" target="_blank" rel="noopener noreferrer">GitHub Organization ↗</a></li>';

    const joinLink = isPlaceholderUrl(META.joinFormUrl)
      ? '<li><a href="' + escapeHtml(resolve("contact/")) + '">Join the Lab</a></li>'
      : '<li><a href="' + escapeHtml(META.joinFormUrl) + '" target="_blank" rel="noopener noreferrer">Join the Lab (Form) ↗</a></li>';

    footer.innerHTML =
      '<div class="container">' +
      '  <div class="footer-grid">' +
      "    <div>" +
      '      <h3 class="footer-heading">' + escapeHtml(META.labName) + "</h3>" +
      '      <p style="margin-bottom:0.5rem;">' + escapeHtml(META.institute) + "</p>" +
      '      <p class="muted" style="font-size:0.86rem;">' + addressHtml + "</p>" +
      "    </div>" +
      "    <div>" +
      '      <h3 class="footer-heading">Explore</h3>' +
      '      <ul class="footer-links">' + quickLinksHtml + "</ul>" +
      "    </div>" +
      "    <div>" +
      '      <h3 class="footer-heading">Connect</h3>' +
      '      <ul class="footer-links">' +
      '        <li><a href="mailto:' + escapeHtml(META.email) + '">' + escapeHtml(META.email) + "</a></li>" +
      githubLink +
      joinLink +
      '        <li><a href="' + escapeHtml(META.mapsUrl) + '" target="_blank" rel="noopener noreferrer">Campus Map ↗</a></li>' +
      "      </ul>" +
      "    </div>" +
      "  </div>" +
      '  <div class="footer-bottom">' +
      "    <span>© " + new Date().getFullYear() + " " + escapeHtml(META.labName) + ", " + escapeHtml(META.instituteShort) + ".</span>" +
      '    <span class="mono">Last updated: ' + escapeHtml(META.lastUpdated) + "</span>" +
      "  </div>" +
      "</div>";
  }

  // ---------- Subtle Header Elevation on Scroll ----------
  function initHeaderScrollState() {
    const header = document.getElementById("site-header");
    if (!header) return;

    let ticking = false;
    function updateState() {
      header.classList.toggle("is-scrolled", window.scrollY > 4);
      ticking = false;
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          window.requestAnimationFrame(updateState);
          ticking = true;
        }
      },
      { passive: true }
    );
    updateState();
  }

  // ---------- Public Helpers for All Pages ----------
  window.LDL = {
    root: ROOT,
    resolve: resolve,
    escapeHtml: escapeHtml,
    isPlaceholderUrl: isPlaceholderUrl,
    isExternalUrl: isExternalUrl,
    getTheme: function () {
      return "light";
    },
    copyText: copyText,
    showToast: showToast
  };

  renderHeader();
  renderFooter();
  initHeaderScrollState();
})();