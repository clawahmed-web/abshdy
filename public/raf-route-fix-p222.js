/* p222: cart deep link + add-to-cart feedback + legacy route aliases + services grid duplicate fix.
   Additive only: no data, prices or content are touched. */
(function () {
  'use strict';
  var CART_KEYS = ['cart', 'basket', 'shoppingcart', 'shopping-cart', 'mycart', 'cartpage', 'السلة', 'سلة', 'سله'];
  var CHECKOUT_KEYS = ['checkout', 'payment', 'الدفع', 'إتمام-الطلب'];
  var ALIASES = {
    'audiobooks': 'audioBooks', 'audiobook': 'audioBooks', 'audio': 'audioBooks',
    'pdfbooks': 'pdfBooks', 'pdf': 'pdfBooks', 'ebooks': 'pdfBooks',
    'borrowbooks': 'borrowBooks', 'borrow': 'borrowBooks', 'rent': 'borrowBooks',
    'tradebooks': 'tradeBooks', 'usedbooks': 'usedBooks', 'giftcards': 'giftCards',
    'librarycardstock': 'libraryCardStock', 'rentalrecommendations': 'rentalRecommendations',
    'readerrequests': 'readerRequests', 'trackorder': 'trackOrder', 'weeklydeal': 'weekly-deal',
    'bookclub': 'bookClub', 'allbooksshelf': 'allBooksShelf', 'best': 'bestsellers'
  };
  function norm(value) { return String(value == null ? '' : value).trim().toLowerCase().replace(/\s+/g, ''); }
  function isCartKey(value) { return CART_KEYS.indexOf(norm(value)) >= 0; }
  function isCheckoutKey(value) { return CHECKOUT_KEYS.indexOf(norm(value)) >= 0; }
  function openCart() {
    var drawer = document.getElementById('cartDrawer'), scrim = document.getElementById('scrim');
    if (drawer) drawer.hidden = false;
    if (scrim) scrim.hidden = false;
  }
  function sectionIdFor(key) {
    var wanted = norm(key), hit = null, alias = ALIASES[wanted], target = alias ? norm(alias) : null;
    Array.prototype.forEach.call(document.querySelectorAll('main [data-section]'), function (section) {
      if (hit || !section.id) return;
      if (norm(section.id) === wanted || (target && norm(section.id) === target)) hit = section.id;
    });
    return hit;
  }
  function goToSection(id) {
    if (typeof window.RAF_NAVIGATE === 'function') { window.RAF_NAVIGATE(id, { scroll: false }); return true; }
    return false;
  }
  function setPageParam(id) {
    try { var url = new URL(location.href); url.searchParams.set('page', id); history.replaceState(null, '', url.pathname + url.search + url.hash); } catch (_) {}
  }
  function openCheckout() {
    var next = document.getElementById('cartNext');
    if (next && !next.disabled) next.click();
  }
  var initialPage = null;
  try { initialPage = new URLSearchParams(location.search).get('page'); } catch (_) {}
  var attempts = 0;
  function targetVisible(id) {
    var node = document.getElementById(id);
    return !!(node && !node.hidden && node.offsetParent !== null);
  }
  function applyRoute() {
    var page = initialPage;
    if (!page) {
      try { page = new URLSearchParams(location.search).get('page'); } catch (_) {}
    }
    if (!page) return;
    if (isCartKey(page)) { openCart(); return; }
    if (isCheckoutKey(page)) { openCart(); setTimeout(openCheckout, 200); return; }
    var id = sectionIdFor(page);
    if (!id || attempts >= 4) return;
    if (targetVisible(id)) { if (id !== page) setPageParam(id); return; }
    attempts += 1;
    if (goToSection(id)) setPageParam(id);
  }
  function boot() { [200, 800, 1600, 2600, 3800].forEach(function (delay) { setTimeout(applyRoute, delay); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
  window.addEventListener('load', function () { setTimeout(applyRoute, 40); });
  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
    if (!link) return;
    var url;
    try { url = new URL(link.getAttribute('href'), location.href); } catch (_) { return; }
    if (url.origin !== location.origin || url.pathname !== location.pathname) return;
    var page = url.searchParams.get('page');
    if (!page) return;
    if (isCartKey(page)) { event.preventDefault(); openCart(); return; }
    if (isCheckoutKey(page)) { event.preventDefault(); openCart(); setTimeout(openCheckout, 200); return; }
    var id = sectionIdFor(page);
    if (id && id !== page) { event.preventDefault(); if (goToSection(id)) setPageParam(id); }
  }, true);
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    if (!target.closest('[data-add],[data-bargain-cart],[data-raf-add],[data-add-to-cart]')) return;
    setTimeout(openCart, 120);
  }, true);
  var style = document.createElement('style');
  style.id = 'raf-p222-service-grid-fix';
  style.textContent = '#services .service-grid>[data-marquee-clone]{display:none!important}';
  if (document.head) document.head.appendChild(style);
})();
