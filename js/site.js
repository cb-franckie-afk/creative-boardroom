/* NOT.A.BOARD — bundled by build.sh. Do not edit: edit js/<part>.js and rebuild. */

/* ---- js/navigation.js ---- */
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

/* ---- js/interactions.js ---- */
(function (NAB) {
  'use strict';
/**
 * Interactions: accordions, mobile sticky CTA, card-rail counter, lazy Cal.com embed.
 */

/* ---------- Accordions ----------
   <div data-accordion [data-accordion-until="768"]>
     <button class="acc-trigger" aria-expanded aria-controls="id">…</button>
     <div class="acc-panel" id="id">…</div>
   With data-accordion-until, the group is an accordion below that width and
   fully open ("static") at or above it. Several panels may be open at once. */
function initAccordions() {
  document.querySelectorAll('[data-accordion]').forEach((group) => {
    const triggers = [...group.querySelectorAll('.acc-trigger')];
    const pairs = triggers.map((btn) => ({ btn, panel: document.getElementById(btn.getAttribute('aria-controls')) }))
                          .filter((p) => p.panel);
    // remember the authored default (e.g. first item open)
    pairs.forEach((p) => { p.defaultOpen = p.btn.getAttribute('aria-expanded') === 'true'; });

    const setOpen = ({ btn, panel }, isOpen) => {
      btn.setAttribute('aria-expanded', String(isOpen));
      panel.toggleAttribute('data-collapsed', !isOpen);
    };

    const until = Number(group.dataset.accordionUntil || 0);
    const mq = until ? window.matchMedia(`(min-width: ${until / 16}rem)`) : null;

    const applyMode = () => {
      const isStatic = mq?.matches ?? false;
      group.classList.toggle('is-static', isStatic);
      pairs.forEach((p) => {
        if (isStatic) {
          setOpen(p, true);
          p.btn.setAttribute('aria-disabled', 'true');
          p.btn.tabIndex = -1;
        } else {
          p.btn.removeAttribute('aria-disabled');
          p.btn.removeAttribute('tabindex');
          setOpen(p, p.defaultOpen);
        }
      });
    };

    pairs.forEach((p) => {
      p.btn.addEventListener('click', () => {
        if (group.classList.contains('is-static')) return;
        const next = p.btn.getAttribute('aria-expanded') !== 'true';
        setOpen(p, next);
        p.defaultOpen = next; // keep the user's choice when the viewport changes back
      });
    });

    mq?.addEventListener('change', applyMode);
    applyMode();
  });
}

/* ---------- Sticky CTA (mobile only, CSS hides it from 768px) ----------
   Visible once the hero has scrolled away; hidden while pricing or the booking
   section is in view, so it never duplicates the CTAs there. */
function initStickyCta() {
  const bar = document.querySelector('[data-sticky-cta]');
  const hero = document.querySelector('.hero');
  if (!bar || !hero || !('IntersectionObserver' in window)) return;

  const link = bar.querySelector('a');
  const blockers = [...document.querySelectorAll('#pricing, #book, .site-footer')];
  const state = { pastHero: false, blocked: new Set() };

  const render = () => {
    const show = state.pastHero && state.blocked.size === 0;
    bar.classList.toggle('is-visible', show);
    bar.setAttribute('aria-hidden', String(!show));
    link.tabIndex = show ? 0 : -1;
  };

  new IntersectionObserver(([entry]) => {
    state.pastHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    render();
  }).observe(hero);

  const blockObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? state.blocked.add(e.target) : state.blocked.delete(e.target)));
    render();
  });
  blockers.forEach((el) => blockObserver.observe(el));
}

/* ---------- Card rail counter ("1 / 4") on mobile ---------- */
function initRailCounter() {
  const rail = document.querySelector('[data-rail]');
  const out = document.querySelector('[data-rail-count]');
  if (!rail || !out) return;
  const items = [...rail.children];
  let ticking = false;
  rail.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const left = rail.getBoundingClientRect().left;
      let index = 0;
      let best = Infinity;
      items.forEach((item, i) => {
        const d = Math.abs(item.getBoundingClientRect().left - left);
        if (d < best) { best = d; index = i; }
      });
      out.textContent = `${index + 1} / ${items.length}`;
      ticking = false;
    });
  }, { passive: true });
}

/* ---------- Cal.com inline embed, loaded lazily ----------
   The third-party script is only requested when the booking section approaches
   the viewport. Until then (and if it fails) a direct link to Cal.com is shown.
   TODO: if the Cal.com account sets cookies, gate loadCal() behind consent. */
function initCalEmbed() {
  const host = document.getElementById('cal-embed');
  if (!host) return;
  const calLink = host.dataset.calLink;
  let started = false;

  const loadCal = () => {
    if (started) return;
    started = true;

    const mount = document.createElement('div');
    mount.className = 'cal-embed__mount';
    mount.id = 'cal-embed-mount';
    host.append(mount);

    // Official Cal.com embed bootstrap (queues calls until embed.js has loaded)
    (function (C, A, L) {
      const p = (a, ar) => a.q.push(ar);
      const d = C.document;
      C.Cal = C.Cal || function () {
        const cal = C.Cal; const ar = arguments;
        if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement('script')).src = A; cal.loaded = true; }
        if (ar[0] === L) {
          const api = function () { p(api, arguments); };
          const namespace = ar[1]; api.q = api.q || [];
          if (typeof namespace === 'string') { cal.ns[namespace] = cal.ns[namespace] || api; p(cal.ns[namespace], ar); p(cal, ['initNamespace', namespace]); }
          else p(cal, ar);
          return;
        }
        p(cal, ar);
      };
    })(window, 'https://app.cal.com/embed/embed.js', 'init');

    const styles = getComputedStyle(document.documentElement);
    window.Cal('init', { origin: 'https://cal.com' });
    window.Cal('inline', { elementOrSelector: '#cal-embed-mount', calLink, layout: 'month_view' });
    window.Cal('ui', {
      theme: 'dark',
      styles: { branding: { brandColor: styles.getPropertyValue('--color-lime').trim() || '#D7E68A' } },
      hideEventTypeDetails: false,
      layout: 'month_view',
    });
    // Reveal the calendar once Cal.com reports it is ready; the fallback link stays otherwise
    window.Cal('on', { action: 'linkReady', callback: () => host.classList.add('is-loaded') });
  };

  if (!('IntersectionObserver' in window)) { loadCal(); return; }
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); loadCal(); }
  }, { rootMargin: '600px 0px' });
  io.observe(host);
}

  Object.assign(NAB, { initAccordions, initStickyCta, initRailCounter, initCalEmbed });
})(window.NAB = window.NAB || {});

/* ---- js/motion.js ---- */
/**
 * Motion: one shared IntersectionObserver reveals [data-reveal] elements once.
 *
 *   data-reveal="up | lines | image | image-left | draw | rise"
 *   data-delay="150"              extra delay in ms for this element
 *   data-reveal-group             on a parent: its [data-reveal] children get a
 *   data-stagger="80"               stagger (default --stagger), capped at --stagger-max
 *   data-threshold="0.3"          per-element threshold (default 0.15)
 *
 * html.motion-ok is set by a tiny inline script in <head> (before first paint, so
 * nothing flashes) only when motion is allowed and IntersectionObserver exists.
 * That script also removes it after 3 s if this file never ran, so content can
 * never stay hidden. Without JS or with reduced motion nothing is ever hidden.
 */
(function (NAB) {
  'use strict';

  function initMotion() {
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const items = [...document.querySelectorAll('[data-reveal]')];
    if (reduce.matches || !('IntersectionObserver' in window) || !items.length) {
      root.classList.remove('motion-ok'); // set early in <head>; undo it
      return;
    }

    const css = getComputedStyle(root);
    const ms = (name, fallback) => parseFloat(css.getPropertyValue(name)) || fallback;
    const staggerMax = ms('--stagger-max', 400);
    const staggerDefault = ms('--stagger', 80);

    // Delays: own data-delay + position inside a group (capped)
    document.querySelectorAll('[data-reveal-group]').forEach((group) => {
      const step = Number(group.dataset.stagger) || staggerDefault;
      [...group.querySelectorAll('[data-reveal]')].forEach((el, i) => {
        el.dataset.groupDelay = String(Math.min(i * step, staggerMax));
      });
    });
    items.forEach((el) => {
      const d = (Number(el.dataset.delay) || 0) + (Number(el.dataset.groupDelay) || 0);
      if (d) el.style.setProperty('--delay', `${d}ms`);
    });

    root.classList.add('motion-ok');

    const show = (el) => el.classList.add('is-visible');
    const observers = new Map();
    // A fully clip-path'ed element never "intersects", so clipped images are
    // watched through their parent; the map links each watched node to its items.
    const targets = new Map();
    let remaining = items.length;

    const observerFor = (threshold) => {
      if (!observers.has(threshold)) {
        observers.set(threshold, new IntersectionObserver((entries, obs) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            (targets.get(entry.target) || []).forEach((el) => { show(el); remaining -= 1; });
            obs.unobserve(entry.target);
            if (remaining <= 0) cleanup();
          });
        }, { threshold, rootMargin: '0px 0px -10% 0px' }));
      }
      return observers.get(threshold);
    };

    items.forEach((el) => {
      const watched = el.matches('[data-reveal^="image"]') ? el.parentElement : el;
      if (!targets.has(watched)) {
        targets.set(watched, []);
        observerFor(Number(el.dataset.threshold) || 0.15).observe(watched);
      }
      targets.get(watched).push(el);
    });

    // Anything the reader jumps past (anchor links, fast scroll) or that is above
    // the viewport gets revealed instantly, so nothing is ever left hidden.
    const revealPassed = () => {
      items.forEach((el) => {
        if (!el.classList.contains('is-visible') && el.getBoundingClientRect().bottom < 0) {
          el.style.setProperty('--delay', '0ms');
          show(el);
        }
      });
    };
    window.addEventListener('hashchange', () => requestAnimationFrame(revealPassed));
    let t = 0;
    const onScroll = () => { clearTimeout(t); t = setTimeout(revealPassed, 150); };
    window.addEventListener('scroll', onScroll, { passive: true });

    // Safety net: if the observer never fires (old engines, print, prerender)
    const safety = setTimeout(() => {
      if (document.querySelectorAll('[data-reveal].is-visible').length === 0) items.forEach(show);
    }, 3000);

    // If the visitor switches reduced motion on mid-visit: show everything, stop.
    const onReduce = (e) => { if (e.matches) { items.forEach(show); root.classList.remove('motion-ok'); cleanup(); } };
    reduce.addEventListener('change', onReduce);

    window.addEventListener('beforeprint', () => items.forEach(show));

    function cleanup() {
      observers.forEach((o) => o.disconnect());
      observers.clear();
      window.removeEventListener('scroll', onScroll);
      clearTimeout(safety);
    }
    window.addEventListener('pagehide', cleanup, { once: true });
  }

  NAB.initMotion = initMotion;
})(window.NAB = window.NAB || {});

/* ---- js/main.js ---- */
/**
 * NOT.A.BOARD — entry point.
 * Load order: navigation.js, interactions.js, motion.js, main.js (all with defer).
 * Each module is independent and fails safely: if one throws, the others still run
 * and the page remains fully usable (all content is in the HTML).
 */
(function (NAB) {
  'use strict';
  // Classic deferred scripts (not ES modules) so the site also works when opened from file://
  const modules = ['initMotion', 'initHeader', 'initMobileMenu', 'initAccordions', 'initStickyCta', 'initRailCounter', 'initCalEmbed'];
  for (const name of modules) {
    try { NAB[name]?.(); } catch (err) { console.error(`[NOT.A.BOARD] ${name} failed`, err); }
  }
})(window.NAB || {});
