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
