(function (NAB) {
  'use strict';
/**
 * Navigation: sticky header (hide on scroll down, show on scroll up, dark over dark sections)
 * and the full-screen mobile menu.
 */

function initHeader() {
  const header = document.querySelector('[data-header]');
  if (!header) return;

  const darkSections = [...document.querySelectorAll('main [data-theme="dark"]:is(section), .site-footer')];
  const THRESHOLD = 8;          // px of scroll before we react
  let lastY = window.scrollY;
  let ticking = false;

  const update = () => {
    const y = window.scrollY;
    const menuOpen = document.documentElement.classList.contains('menu-open');
    const focusInHeader = header.contains(document.activeElement);

    if (!menuOpen && !focusInHeader) {
      if (y > lastY + THRESHOLD && y > header.offsetHeight * 2) header.classList.add('is-hidden');
      else if (y < lastY - THRESHOLD || y <= header.offsetHeight) header.classList.remove('is-hidden');
    }
    if (Math.abs(y - lastY) > THRESHOLD) lastY = y;

    // Dark state: a dark section sits under the middle of the header line
    const probe = header.offsetHeight / 2;
    const overDark = darkSections.some((el) => {
      const r = el.getBoundingClientRect();
      return r.top <= probe && r.bottom >= probe;
    });
    header.classList.toggle('is-dark', overDark);
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });

  // Never leave the header hidden while a keyboard user tabs into it
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  update();
}

function initMobileMenu() {
  const menu = document.querySelector('[data-menu]');
  const openBtn = document.querySelector('[data-menu-open]');
  const closeBtn = menu?.querySelector('[data-menu-close]');
  if (!menu || !openBtn || !closeBtn) return;

  const root = document.documentElement;
  const focusables = () => [...menu.querySelectorAll('a[href], button:not([disabled])')];

  const open = () => {
    menu.hidden = false;
    root.classList.add('menu-open');
    openBtn.setAttribute('aria-expanded', 'true');
    closeBtn.focus();
    document.addEventListener('keydown', onKey);
  };

  const close = ({ restoreFocus = true } = {}) => {
    menu.hidden = true;
    root.classList.remove('menu-open');
    openBtn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('keydown', onKey);
    if (restoreFocus) openBtn.focus();
  };

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const items = focusables();
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', () => close());
  // Following a link closes the menu; the browser then scrolls to the anchor
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a[href^="#"]')) close({ restoreFocus: false });
  });
  // Close if the viewport grows to desktop while open
  window.matchMedia('(min-width: 64rem)').addEventListener('change', (mq) => { if (mq.matches && !menu.hidden) close({ restoreFocus: false }); });
}

  Object.assign(NAB, { initHeader, initMobileMenu });
})(window.NAB = window.NAB || {});
