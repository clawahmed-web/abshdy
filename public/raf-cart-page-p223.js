/* p223: ?page=cart shows the cart as a page (not the home page with a drawer).
   Presentation only: same cart element, same cart logic, no data/content changes. */
(function () {
  'use strict';
  var CART_KEYS = ['cart', 'basket', 'shoppingcart', 'shopping-cart', 'mycart', 'cartpage', 'السلة', 'سلة', 'سله'];
  function norm(value) { return String(value == null ? '' : value).trim().toLowerCase().replace(/\s+/g, ''); }
  function isCart(value) { return CART_KEYS.indexOf(norm(value)) >= 0; }
  var initial = null;
  try { initial = new URLSearchParams(location.search).get('page'); } catch (_) {}
  function drawer() { return document.getElementById('cartDrawer'); }
  function enter() {
    var node = drawer();
    if (!node) return;
    document.documentElement.classList.add('raf-cart-page');
    node.hidden = false;
    var scrim = document.getElementById('scrim');
    if (scrim) scrim.hidden = true;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function leave() {
    document.documentElement.classList.remove('raf-cart-page');
    var node = drawer();
    if (node) node.hidden = true;
    var scrim = document.getElementById('scrim');
    if (scrim) scrim.hidden = true;
    try {
      var url = new URL(location.href);
      url.searchParams.delete('page');
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (_) {}
  }
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    if (target.closest('#cartClose') && document.documentElement.classList.contains('raf-cart-page')) {
      event.preventDefault();
      leave();
      return;
    }
    var link = target.closest('a[href]');
    if (!link) return;
    var url;
    try { url = new URL(link.getAttribute('href'), location.href); } catch (_) { return; }
    if (url.origin !== location.origin) return;
    if (isCart(url.searchParams.get('page'))) { event.preventDefault(); enter(); }
  }, true);
  if (isCart(initial)) [150, 600, 1400, 2400].forEach(function (delay) { setTimeout(enter, delay); });
  var style = document.createElement('style');
  style.id = 'raf-cart-page-p223';
  style.textContent = [
    'html.raf-cart-page main{display:none!important}',
    'html.raf-cart-page #cartDrawer{position:static!important;inset:auto!important;top:auto!important;right:auto!important;bottom:auto!important;left:auto!important;width:100%!important;max-width:none!important;height:auto!important;max-height:none!important;transform:none!important;border-radius:0!important;box-shadow:none!important;overflow:visible!important;display:block!important;padding:20px clamp(12px,3vw,40px) 56px!important}',
    'html.raf-cart-page #scrim{display:none!important}',
    'html.raf-cart-page #siteMap,html.raf-cart-page #rafDayB11{display:none!important}',
    'html.raf-cart-page body{overflow:auto!important;height:auto!important}',
    'html.raf-cart-page #cartDrawer>.panel-head{padding-top:6px}',
    'html.raf-cart-page .weather-fx,html.raf-cart-page #rafTreasureSprites,html.raf-cart-page #rafMotionLayer,html.raf-cart-page .raf-twinkle-layer{display:none!important}',
    'html.raf-cart-page .cart-benefits>.code-row{width:100%;max-width:620px;justify-self:start}',
    'html.raf-cart-page .raf-index-tab{display:none!important}'
  ].join('\n');
  document.head.appendChild(style);
})();
