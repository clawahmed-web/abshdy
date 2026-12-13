/* ==========================================================================
   raf-54fix-p211.js — review pass, preview fixes (10 Dec 2026)
   Hides internal test SKUs (كود TEST-…) from the customer view. The cards are
   re-rendered by the site bundle (paging, filters, sorting), so this checks
   again on a light timer, and a MutationObserver catches the re-render the
   moment it happens so a code never flashes on screen. Nothing else is touched.
   ========================================================================== */
(function () {
  'use strict';

  function hideTestSkus() {
    var nodes = document.querySelectorAll('.book-sku, [data-raf-orig-text^="كود TEST-"]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.dataset.raf54Hidden === '1') continue;
      var text = (el.textContent || '') + ' ' + (el.getAttribute('data-raf-orig-text') || '');
      if (text.indexOf('TEST-') !== -1) {
        el.style.display = 'none';
        el.dataset.raf54Hidden = '1';
      }
    }
  }


  // Book detail and the formats list print the internal code inside a sentence
  // ("كتابة فريق على الرف · كود الكتاب TEST-01-1"). Strip that tail from the
  // text only; the rest of the sentence stays.
  var CODE_TAIL = /\s*·?\s*كود(\s+الكتاب)?\s+TEST-[^\s·]+\s*/g;
  function stripTestCode() {
    var nodes = document.querySelectorAll('p, small, span, div, li');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.children.length) continue;
      var t = el.textContent || '';
      if (t.indexOf('TEST-') === -1) continue;
      var next = t.replace(CODE_TAIL, ' ').replace(/\s{2,}/g, ' ').trim();
      if (next !== t) el.textContent = next;
    }
  }


  // The floating docks (music, podcast, quote, scroll rail) overlap the Rafawy
  // panel's composer. While the panel is open they step aside; the CSS keys off
  // this body class.
  function syncAssistantDock() {
    var panel = document.querySelector('#assistantPanel');
    var open = false;
    if (panel) {
      var cs = window.getComputedStyle(panel);
      open = cs.display !== 'none' && cs.visibility !== 'hidden' && panel.getBoundingClientRect().width > 120;
    }
    if (document.body.classList.contains('raf-assistant-open') !== open) {
      document.body.classList.toggle('raf-assistant-open', open);
    }
    // Same for the cart drawer: the notes dock sat on its bottom-left corner.
    var drawer = document.querySelector('#cartDrawer');
    var cartOpen = false;
    if (drawer) {
      var ds = window.getComputedStyle(drawer);
      var dr = drawer.getBoundingClientRect();
      cartOpen = ds.display !== 'none' && ds.visibility !== 'hidden' && dr.width > 120 && dr.height > 200;
    }
    if (document.body.classList.contains('raf-cart-open') !== cartOpen) {
      document.body.classList.toggle('raf-cart-open', cartOpen);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { hideTestSkus(); stripTestCode(); syncAssistantDock(); }, { once: true });
  } else {
    hideTestSkus();
    stripTestCode();
    syncAssistantDock();
  }
  setInterval(function () { hideTestSkus(); stripTestCode(); syncAssistantDock(); }, 1200);
  document.addEventListener('click', function () { setTimeout(function () { hideTestSkus(); stripTestCode(); }, 400); }, true);
  if (window.MutationObserver) {
    new MutationObserver(function () { hideTestSkus(); stripTestCode(); syncAssistantDock(); }).observe(document.body, { childList: true, subtree: true });
  }
})();
