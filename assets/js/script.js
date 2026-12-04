'use strict';

/* ============================================================
   Jinil Prajapati — Portfolio script
   No dependencies. Works with JS disabled too (content still
   readable; only the niceties switch off).
   ============================================================ */

/* ---------- Helpers ---------- */
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. Sidebar toggle (mobile) ---------- */
const sidebar    = $('[data-sidebar]');
const sidebarBtn = $('[data-sidebar-btn]');

if (sidebar && sidebarBtn) {
  sidebarBtn.addEventListener('click', () => {
    const open = sidebar.classList.toggle('active');
    sidebarBtn.setAttribute('aria-expanded', String(open));
    const label = sidebarBtn.querySelector('span');
    if (label) label.textContent = open ? 'Hide Contacts' : 'Show Contacts';
  });
}

/* ---------- 2. Smooth scroll + scroll spy ---------- */
const navLinks = $$('[data-nav-link]');
const sections = $$('article[data-page]');

function scrollToSection(key) {
  const target = document.getElementById(key) ||
                 document.querySelector(`article[data-page="${key}"]`);
  if (!target) return;

  const navbarEl = $('.navbar');
  const navHeight = navbarEl && getComputedStyle(navbarEl).position === 'sticky'
    ? navbarEl.offsetHeight + 22
    : 12;

  const top = target.getBoundingClientRect().top + window.pageYOffset - navHeight;
  window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
}

const navbarPill = $('.navbar-pill');
const navbarListEl = $('.navbar-list');
const navButtons = $$('.navbar-link');

/* put the pill inside the list so its offset parent == the list */
if (navbarPill && navbarListEl && navbarPill.parentElement !== navbarListEl) {
  navbarListEl.appendChild(navbarPill);
}

function setActiveNav(key) {
  navLinks.forEach((link) => {
    if (link.classList.contains('navbar-link')) {
      link.classList.toggle('active', link.dataset.navLink === key);
    }
  });
  moveNavPill();
}

/* Slide the highlight pill behind whichever item is active */
function moveNavPill() {
  if (!navbarPill || !navbarListEl) return;
  const active = navButtons.find((btn) => btn.classList.contains('active'));
  if (!active) return;

  const listRect = navbarListEl.getBoundingClientRect();
  const btnRect = active.getBoundingClientRect();
  const x = btnRect.left - listRect.left;
  const w = btnRect.width;

  // mobile grid: use % so it survives resizes; desktop: exact px
  navbarPill.style.setProperty('--pill-x', x + 'px');
  navbarPill.style.setProperty('--pill-w', w + 'px');
  navbarPill.style.transform = `translateX(${x}px)`;
  navbarPill.style.width = w + 'px';
}

window.addEventListener('resize', () => {
  window.clearTimeout(moveNavPill.t);
  moveNavPill.t = window.setTimeout(moveNavPill, 120);
});

/* First paint: wait for fonts/layout so widths are right */
window.addEventListener('load', moveNavPill);
document.addEventListener('DOMContentLoaded', moveNavPill);

navLinks.forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    scrollToSection(link.dataset.navLink);
  });
});

/* Scroll spy: highlight the section currently in view */
let spyTimeout;
function updateActiveNav() {
  const pos = window.pageYOffset + 140;
  let current = 'about';

  sections.forEach((section) => {
    if (section.offsetTop <= pos) current = section.dataset.page;
  });

  /* At the very bottom of the page the last section can be shorter than the
     viewport, so its offsetTop is never reached — force it active. */
  const atBottom = window.innerHeight + window.pageYOffset >= document.body.scrollHeight - 4;
  if (atBottom && sections.length) {
    current = sections[sections.length - 1].dataset.page;
  }

  setActiveNav(current);
}

window.addEventListener('scroll', () => {
  window.clearTimeout(spyTimeout);
  spyTimeout = window.setTimeout(updateActiveNav, 80);
}, { passive: true });

/* ---------- 3. Copy-to-clipboard buttons ---------- */

function fallbackCopy(text, onSuccess) {
  const input = document.createElement('textarea');
  input.value = text;
  input.setAttribute('readonly', '');
  input.style.cssText = 'position:fixed;top:-999px;opacity:0;';
  document.body.appendChild(input);
  input.select();
  try {
    document.execCommand('copy');
    onSuccess();
  } catch (err) {
    window.prompt('Copy this:', text);
  }
  document.body.removeChild(input);
}

function showToast(message) {
  const toast = $('#toastNotice');
  if (!toast) return;
  const text = toast.querySelector('.toast-text');
  if (text) text.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 2400);
}

$$('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const value = btn.dataset.copy;
    const original = btn.textContent;
    const done = () => {
      btn.classList.add('copied');
      btn.textContent = 'Copied!';
      showToast('Copied: ' + value);
      window.setTimeout(() => {
        btn.classList.remove('copied');
        btn.textContent = original;
      }, 2000);
    };

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(value).then(done).catch(() => fallbackCopy(value, done));
    } else {
      fallbackCopy(value, done);
    }
  });
});

/* ---------- 4. Scroll reveal (progressive enhancement) ---------- */
if (!prefersReducedMotion && 'IntersectionObserver' in window) {
  const targets = $$('article > header, article > section, .timeline-item, .service-item, .skill-card, .direct-card');

  if ('requestAnimationFrame' in window) {
    targets.forEach((el, i) => {
      if (el.closest('.hero')) return;          // hero is visible immediately
      el.classList.add('reveal');
      el.style.transitionDelay = Math.min(i % 6, 4) * 45 + 'ms';
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.08 });

    targets.forEach((el) => {
      if (el.classList.contains('reveal')) observer.observe(el);
    });
  }
}

/* ---------- 5. Year in footer ---------- */
const yearEl = $('[data-year]');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

/* ---------- 6. Initial nav state ---------- */
updateActiveNav();

/* ---------- 7. Content protection on very narrow screens ---------- */
if (window.matchMedia('(max-width: 400px)').matches) {
  document.documentElement.style.setProperty('--fw-300', '400');
}
