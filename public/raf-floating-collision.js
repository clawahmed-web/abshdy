/* P74 / Task 82 — local visual avoidance of open floating panels.
   Never persists automatic shifts; drag positions remain under app.js ownership.
   No polling, no listener on a changing style attribute. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) root.RAF_FLOATING_COLLISION = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  const GAP = 12;
  const PAIRS = [
    {control: '.music-dock', trigger: '#musicToggle', panel: '#musicPanel'},
    {control: '#podcastDock', trigger: '#podcastToggle', panel: '#podcastPlayerPanel'},
    {control: '.social-hub', trigger: '#socialHubToggle', panel: '#socialHubMenu'},
    {control: '#rafQuoteDock', trigger: '#rafQuoteToggle', panel: '#rafQuotePanel'}
  ];
  const overlapX = (a, b) => a.left < b.right + GAP && a.right > b.left - GAP;
  // Testable calculation. Shift only buttons ABOVE an opened panel that it would cover.
  function liftFor(button, openedPanels, viewportHeight = 768) {
    if (!button || !Number.isFinite(button.top)) return 0;
    let lift = 0;
    for (const panel of openedPanels) {
      if (!panel || !overlapX(button, panel)) continue;
      if (button.top < panel.bottom && button.bottom > panel.top - GAP && button.top <= panel.bottom) {
        lift = Math.max(lift, button.bottom - panel.top + GAP);
      }
    }
    return Math.max(0, Math.min(lift, Math.max(0, button.top - 6)));
  }
  function visible(node) {
    return node && !node.hidden && root.getComputedStyle(node).display !== 'none' &&
      root.getComputedStyle(node).visibility !== 'hidden';
  }
  function setup() {
    const doc = root.document;
    if (!doc || doc.documentElement.dataset.rafFloatingCollisionReady) return;
    doc.documentElement.dataset.rafFloatingCollisionReady = '1';
    const pairs = PAIRS.map(s => ({
      control: doc.querySelector(s.control), trigger: doc.querySelector(s.trigger), panel: doc.querySelector(s.panel)
    })).filter(x => x.control && x.trigger && x.panel);
    if (!pairs.length) return;
    let scheduled = false;
    const base = (node, lift = 0) => {
      const r = node.getBoundingClientRect();
      return {top: r.top + lift, bottom: r.bottom + lift, left: r.left, right: r.right};
    };
    function update() {
      scheduled = false;
      const opens = pairs.filter(p => visible(p.panel) && visible(p.control));
      pairs.forEach(p => {
        if (!visible(p.control)) return;
        const blockers = opens.filter(o => o !== p).map(o => o.panel.getBoundingClientRect());
        const lift = liftFor(base(p.trigger, Number(p.control.dataset.rafFloatingLift) || 0), blockers, root.innerHeight || 768);
        // Do not write to left/top or saved localStorage coordinates.
        const old = Number(p.control.dataset.rafFloatingLift) || 0;
        if (Math.abs(old - lift) > 1) {
          p.control.dataset.rafFloatingLift = String(lift);
          p.control.style.translate = lift ? '0 ' + -lift + 'px' : '';
        }
      });
    }
    function schedule() {
      if (scheduled) return;
      scheduled = true;
      root.requestAnimationFrame(update);
    }
    const observer = new MutationObserver(schedule);
    pairs.forEach(p => observer.observe(p.panel, {attributes: true, attributeFilter: ['hidden', 'class', 'aria-expanded']}));
    if (typeof root.ResizeObserver === 'function') {
      const resize = new root.ResizeObserver(schedule);
      pairs.forEach(p => resize.observe(p.panel));
    }
    doc.addEventListener('pointerup', schedule, {passive: true});
    doc.addEventListener('click', schedule, {passive: true});
    root.addEventListener('resize', schedule, {passive: true});
    schedule();
  }
  if (root && root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', setup, {once: true});
    else setup();
  }
  return {liftFor, setup};
});
