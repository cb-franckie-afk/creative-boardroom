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
