/* Item 46: generated order receipt (إيصال الطلب).
   Separate from the payment-proof upload. Appears only after the payment is
   confirmed, and carries the order number, date, customer, products,
   quantities, prices, discounts, points, insurance, shipping, total, and the
   payment method and status. Uses the site's own logo and colours. */
(function () {
  'use strict';
  var KEY = 'el3rab-v2-orders';
  var money = function (v) { return Number(v || 0).toLocaleString('en-US') + ' ج.م'; };
  var esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var when = function (v) {
    try { return v ? new Date(v).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; }
    catch (_) { return '—'; }
  };
  function logo() {
    var img = document.querySelector('header img#brandLogoImage, header .brand img, header img');
    var src = img && img.getAttribute('src');
    if (!src) {
      try {
        var seed = window.__RAF_SEED__ && window.__RAF_SEED__['el3rab-v2-site-data'];
        src = (seed && (seed.logoImage || (seed.brandIdentity && seed.brandIdentity.ar && seed.brandIdentity.ar.cover))) || '/assets/rafawy-mascot.png';
      } catch (_) { src = '/assets/rafawy-mascot.png'; }
    }
    return src;
  }
  function cache() {
    try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; }
    catch (_) { return []; }
  }
  function fromCache(number) {
    var n = String(number || '').trim().toUpperCase();
    return cache().filter(function (o) { return String(o.number || '').toUpperCase() === n; })[0] || null;
  }
  function confirmed(order) {
    var R = window.RAF_PAYMENT_REVIEW;
    if (!order || !R) return false;
    try { return Boolean(R.verified(order)); } catch (_) { return false; }
  }
  function style() {
    if (document.getElementById('rafReceiptStyle')) return;
    var s = document.createElement('style');
    s.id = 'rafReceiptStyle';
    s.textContent = [
      '#rafReceiptDialog .raf-receipt{background:#fffdf6;color:#243a31;border:1px solid rgba(36,58,49,.2);border-radius:18px;padding:0;overflow:hidden}',
      '#rafReceiptDialog .raf-receipt-top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;background:#243a31;color:#fffdf6}',
      '#rafReceiptDialog .raf-receipt-brand{display:flex;align-items:center;gap:10px}',
      '#rafReceiptDialog .raf-receipt-brand img{width:42px;height:42px;object-fit:contain;border-radius:50%;background:#fffdf6}',
      '#rafReceiptDialog .raf-receipt-brand strong{display:block;font-size:1.05em}',
      '#rafReceiptDialog .raf-receipt-brand small{opacity:.8;font-size:.78em}',
      '#rafReceiptDialog .raf-receipt-kind{text-align:left;font-weight:700;letter-spacing:.5px}',
      '#rafReceiptDialog .raf-receipt-kind small{display:block;font-weight:400;opacity:.75;font-size:.72em}',
      '#rafReceiptDialog .raf-receipt-hero{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px dashed rgba(36,58,49,.3);flex-wrap:wrap}',
      '#rafReceiptDialog .raf-receipt-hero small{display:block;opacity:.7;font-size:.75em;margin-bottom:2px}',
      '#rafReceiptDialog .raf-receipt-code{font-size:1.2em;letter-spacing:1px}',
      '#rafReceiptDialog .raf-receipt-amount{text-align:left}',
      '#rafReceiptDialog .raf-receipt-amount strong{font-size:1.45em}',
      '#rafReceiptDialog .raf-receipt-details{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px 14px;padding:12px 16px}',
      '#rafReceiptDialog .raf-receipt-details small{display:block;opacity:.65;font-size:.74em}',
      '#rafReceiptDialog .raf-receipt-details span{font-size:.92em}',
      '#rafReceiptDialog table.raf-receipt-items{width:100%;border-collapse:collapse;font-size:.9em}',
      '#rafReceiptDialog table.raf-receipt-items th{background:rgba(36,58,49,.08);font-weight:600;font-size:.85em}',
      '#rafReceiptDialog table.raf-receipt-items th,#rafReceiptDialog table.raf-receipt-items td{padding:7px 10px;text-align:right;border-bottom:1px solid rgba(36,58,49,.12)}',
      '#rafReceiptDialog dl.raf-receipt-totals{display:grid;grid-template-columns:1fr auto;gap:5px 12px;margin:0;padding:12px 16px;font-size:.92em}',
      '#rafReceiptDialog dl.raf-receipt-totals dt{opacity:.8}',
      '#rafReceiptDialog dl.raf-receipt-totals dd{margin:0;font-variant-numeric:tabular-nums}',
      '#rafReceiptDialog .raf-receipt-final{grid-column:1/-1;border-top:2px solid rgba(36,58,49,.4);margin-top:6px;padding-top:8px;font-weight:700;font-size:1.05em}',
      '#rafReceiptDialog .raf-receipt-foot{padding:10px 16px 14px;font-size:.78em;opacity:.75;border-top:1px dashed rgba(36,58,49,.3)}',
      '#rafReceiptDialog .raf-receipt-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}',
      'body.raf-receipt-printing > *:not(#rafReceiptDialog){display:none!important}',
      'body.raf-receipt-printing #rafReceiptDialog{position:static;inset:auto;margin:0;padding:0;max-width:none;width:auto;border:0;box-shadow:none;background:#fff}',
      'body.raf-receipt-printing #rafReceiptDialog .dialog-content{max-width:none;width:auto;box-shadow:none;border:0;background:#fff}',
      'body.raf-receipt-printing #rafReceiptDialog .raf-receipt-actions,body.raf-receipt-printing #rafReceiptDialog .panel-head .icon-button{display:none!important}',
      '@media print{body.raf-receipt-printing #rafReceiptDialog .raf-receipt{border:0}}'
    ].join('\n');
    document.head.appendChild(s);
  }
  function totals(order) {
    var items = Array.isArray(order.items) ? order.items : [];
    var out = [];
    var add = function (label, value, negative) {
      if (!Number(value)) return;
      out.push('<dt>' + esc(label) + '</dt><dd>' + (negative ? '− ' : '') + money(value) + '</dd>');
    };
    add('إجمالي المنتجات قبل الخصم', order.subtotal != null ? order.subtotal : items.reduce(function (s, it) { return s + Number(it.price || 0) * Number(it.quantity || 1); }, 0));
    add('خصم القسيمة' + (order.voucherCode ? ' (' + order.voucherCode + ')' : ''), order.voucherDiscount, true);
    add('بطاقة الهدية' + (order.giftCardCode ? ' (' + order.giftCardCode + ')' : ''), order.giftDiscount, true);
    add('خصم العروض', order.offerDiscount, true);
    add('الخصم بالنقاط', order.pointDiscount, true);
    add('خصم تأمين كارت المكتبة', order.libraryCardDepositDiscount, true);
    add('خصم أقرب محطة مترو', order.metroDiscount, true);
    if (order.giftWrap && Number(order.giftWrap.fee)) add('تغليف الهدية', order.giftWrap.fee);
    add('مصاريف التوصيل', order.shipping);
    var deposit = Number(order.deposit || 0);
    if (!deposit && String(order.kind || '') === 'borrow') {
      deposit = items.filter(function (it) { return it.type === 'استعارة'; }).reduce(function (s, it) { return s + Number(it.price || 0) * Number(it.quantity || 1); }, 0) - Number(order.libraryCardDepositDiscount || 0);
    }
    add('التأمين', deposit);
    out.push('<dt class="raf-receipt-final">الإجمالي النهائي</dt><dd class="raf-receipt-final">' + money(order.total) + '</dd>');
    if (Number(order.usedPoints)) out.push('<dt>النقاط المستخدمة</dt><dd>' + Number(order.usedPoints).toLocaleString('en-US') + ' نقطة</dd>');
    if (Number(order.earnedPoints)) out.push('<dt>نقاط مكتسبة</dt><dd>' + Number(order.earnedPoints).toLocaleString('en-US') + ' نقطة</dd>');
    return '<dl class="raf-receipt-totals">' + out.join('') + '</dl>';
  }
  function itemsTable(order) {
    var items = Array.isArray(order.items) ? order.items : [];
    var body = items.map(function (it) {
      var qty = Number(it.quantity || 1), price = Number(it.price || 0);
      return '<tr><td>' + esc(it.title || 'كتاب') + '</td><td>' + esc(it.type || 'ورقي') + '</td><td>' + qty + '</td><td>' + money(price) + '</td><td>' + money(price * qty) + '</td></tr>';
    }).join('');
    return '<table class="raf-receipt-items"><thead><tr><th>الكتاب</th><th>النوع</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr></thead><tbody>' + body + '</tbody></table>';
  }
  function markup(order) {
    return '<div class="raf-receipt" dir="rtl">' +
      '<div class="raf-receipt-top">' +
        '<div class="raf-receipt-brand"><img src="' + esc(logo()) + '" alt="على الرف"><div><strong>على الرف</strong><small>مكتبتك أونلاين</small></div></div>' +
        '<div class="raf-receipt-kind">إيصال طلب<small>Order receipt</small></div>' +
      '</div>' +
      '<div class="raf-receipt-hero">' +
        '<div><small>كود الطلب</small><strong class="raf-receipt-code">' + esc(order.number || '—') + '</strong></div>' +
        '<div class="raf-receipt-amount"><small>الإجمالي</small><strong>' + money(order.total) + '</strong></div>' +
      '</div>' +
      '<div class="raf-receipt-details">' +
        '<div><small>التاريخ</small><span>' + esc(when(order.createdAt)) + '</span></div>' +
        '<div><small>العميل</small><span>' + esc(order.customer || '—') + '</span></div>' +
        '<div><small>الهاتف</small><span>' + esc(order.phone || '—') + '</span></div>' +
        '<div><small>طريقة الدفع</small><span>' + esc(order.payment || '—') + '</span></div>' +
        '<div><small>حالة الدفع</small><span>' + esc(order.paymentStatus || '—') + '</span></div>' +
        '<div><small>حالة الطلب</small><span>' + esc(order.status || '—') + '</span></div>' +
      '</div>' +
      itemsTable(order) +
      totals(order) +
      '<div class="raf-receipt-foot">صادر بعد تأكيد الدفع · على الرف — كل قارئ له رفّه الخاص.</div>' +
      '</div>';
  }
  function dialog() {
    style();
    var d = document.getElementById('rafReceiptDialog');
    if (d) return d;
    d = document.createElement('dialog');
    d.id = 'rafReceiptDialog';
    d.className = 'service-dialog';
    d.innerHTML = '<div class="dialog-content"><div class="panel-head"><div><span class="eyebrow">الإيصال</span><h2>إيصال الطلب</h2></div><button class="icon-button" type="button" data-receipt-close aria-label="إغلاق">×</button></div><div data-receipt-body></div><div class="raf-receipt-actions"><button type="button" class="button button-primary" data-receipt-print>طباعة الإيصال</button><button type="button" class="button button-soft" data-receipt-close>إغلاق</button></div></div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-receipt-close]')) d.close();
      if (ev.target.closest('[data-receipt-print]')) {
        document.body.classList.add('raf-receipt-printing');
        var done = function () { document.body.classList.remove('raf-receipt-printing'); window.removeEventListener('afterprint', done); };
        window.addEventListener('afterprint', done);
        try { window.print(); } catch (_) { done(); }
        setTimeout(done, 4000);
      }
    });
    return d;
  }
  async function open(number) {
    var order = fromCache(number);
    if (!order && window.RAF_HOSTED_ORDERS && window.RAF_HOSTED_ORDERS.tracking) {
      try { order = await window.RAF_HOSTED_ORDERS.tracking(number); } catch (_) { order = null; }
    }
    if (!order || !confirmed(order)) return;
    var d = dialog();
    d.querySelector('[data-receipt-body]').innerHTML = markup(order);
    if (!d.open) d.showModal();
  }
  function button(number) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'text-link raf-receipt-open';
    b.setAttribute('data-raf-receipt', number);
    b.textContent = 'الإيصال';
    b.addEventListener('click', function () { open(number); });
    return b;
  }
  function decorateAccount() {
    var host = document.getElementById('accountOrders');
    if (!host) return;
    Array.prototype.forEach.call(host.querySelectorAll('.account-order'), function (card) {
      if (card.querySelector('[data-raf-receipt]')) return;
      var head = card.querySelector('.account-order-head strong');
      var number = head ? head.textContent.trim() : '';
      if (!number) return;
      var order = fromCache(number);
      if (!confirmed(order)) return;
      var anchor = card.querySelector('a.text-link[href*="trackOrder"]');
      if (anchor && anchor.parentElement === card) anchor.after(button(number));
      else card.appendChild(button(number));
    });
  }
  async function decorateTrack() {
    var host = document.getElementById('trackOrderResult');
    if (!host || host.hidden) return;
    if (host.querySelector('[data-raf-receipt]')) return;
    var number = host.dataset.orderNumber || '';
    if (!number) return;
    var order = fromCache(number);
    if (!order && window.RAF_HOSTED_ORDERS && window.RAF_HOSTED_ORDERS.tracking) {
      try { order = await window.RAF_HOSTED_ORDERS.tracking(number); } catch (_) { order = null; }
    }
    if (!order || !confirmed(order)) return;
    if (host.querySelector('[data-raf-receipt]')) return;
    var wrap = document.createElement('div');
    wrap.className = 'raf-receipt-actions';
    wrap.appendChild(button(number));
    host.appendChild(wrap);
  }
  var timer = null;
  function sweep() {
    if (timer) return;
    timer = setTimeout(function () {
      timer = null;
      try { decorateAccount(); } catch (_) {}
      try { decorateTrack(); } catch (_) {}
    }, 250);
  }
  function start() {
    if (!window.__RAF_CTX__ || !window.__RAF_CTX__.hostedOrders) return;
    style();
    var obs = new MutationObserver(sweep);
    ['accountOrders', 'trackOrderResult'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) obs.observe(el, { childList: true, subtree: true });
    });
    document.addEventListener('raf:customer-updated', sweep);
    document.addEventListener('raf:hosted-orders-updated', sweep);
    window.addEventListener('pageshow', sweep);
    window.addEventListener('load', sweep);
    sweep();
  }
  window.RAF_RECEIPT = { open: open, markup: markup };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
