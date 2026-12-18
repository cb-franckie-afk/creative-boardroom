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
