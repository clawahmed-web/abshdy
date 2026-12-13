/* Patch 202: checkout addresses and library pickup branch.
 * 41) «عناويني»: save several addresses on this device and pick a saved one at checkout.
 * 42) «الاستلام من المكتبة»: choose the branch and see its address; the branch is written into the
 *     order's landmark line so the admin sees which branch the customer picked.
 * Branches come from site settings when the admin sets them (settings.branches = [{name, address}]).
 * Defaults are the two temporary test branches named in the test list; no real address is invented.
 */
(function () {
  'use strict';
  var ADDR_KEY = 'raf-saved-addresses-v1';
  var FIELDS = [
    ['checkoutGovernorate', 'المحافظة'],
    ['checkoutCity', 'المدينة'],
    ['checkoutArea', 'المنطقة'],
    ['checkoutStreet', 'الشارع'],
    ['checkoutBuilding', 'المبنى'],
    ['checkoutFloor', 'الدور'],
    ['checkoutApartment', 'الشقة'],
    ['checkoutLandmark', 'علامة مميزة']
  ];
  var DEFAULT_BRANCHES = [
    { name: 'طنطا', address: '' },
    { name: 'المحلة الكبرى', address: '' }
  ];

  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function read(key, fallback) { try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch (_) { return fallback; } }
  function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} }
  function customerKey() {
    var c = null;
    try { c = JSON.parse(localStorage.getItem('el3rab-v2-customer-session') || 'null'); } catch (_) {}
    if (!c) return 'guest';
    return String(c.id || c.phone || c.email || 'guest');
  }
  function siteSettings() {
    var d = read('el3rab-v2-site-data', null) || window.RAF_SITE_DATA || {};
    return d.settings || {};
  }
  function branches() {
    var list = siteSettings().branches;
    if (Array.isArray(list) && list.length) {
      return list.filter(function (b) { return b && b.name; }).map(function (b) { return { name: String(b.name), address: String(b.address || '') }; });
    }
    return DEFAULT_BRANCHES.slice();
  }

  function style() {
    if ($('rafP202Style')) return;
    var s = document.createElement('style');
    s.id = 'rafP202Style';
    s.textContent = [
      '.raf-addr-box{margin:10px 0 14px;padding:12px 14px;border:1px dashed #cfc9ba;border-radius:14px;background:#fffdf8}',
      '.raf-addr-box h4{margin:0 0 8px;font-size:.95em;color:#243b37}',
      '.raf-addr-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}',
      '.raf-addr-row select{flex:1 1 220px;min-width:0}',
      '.raf-addr-box button{border:1px solid #d9d6cc;background:#fffdf8;color:#243b37;border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}',
      '.raf-addr-box button:hover{background:#f4f1e8}',
      '.raf-addr-hint{margin:6px 0 0;font-size:12px;color:#6b6a63}',
      '.raf-branch-box{margin:10px 0 14px;padding:12px 14px;border:1px solid #d9d6cc;border-radius:14px;background:#f8f6ee}',
      '.raf-branch-box strong{display:block;font-size:.95em;color:#243b37;margin-bottom:6px}',
      '.raf-branch-address{margin:6px 0 0;font-size:13px;color:#4a5b52}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ---------- 41: saved addresses (server-side, one set per account) ---------- */
  var addrState = { server: false, list: [] };

  function localList() { return read(ADDR_KEY, {})[customerKey()] || []; }
  function localSave(record) {
    var all = read(ADDR_KEY, {});
    var list = all[customerKey()] || [];
    var same = list.findIndex(function (a) { return a.label === record.label; });
    if (same >= 0) list[same] = record; else list.push(record);
    all[customerKey()] = list.slice(-8);
    write(ADDR_KEY, all);
  }
  function localDelete(label) {
    var all = read(ADDR_KEY, {});
    all[customerKey()] = (all[customerKey()] || []).filter(function (a) { return a.label !== label; });
    write(ADDR_KEY, all);
  }
  function refreshAddresses() {
    return fetch('/api/p3/addresses', { credentials: 'same-origin', headers: { accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('off'); return r.json(); })
      .then(function (d) {
        if (!d || !d.ok) throw new Error('off');
        addrState.server = true;
        addrState.list = (d.addresses || []).map(function (a) { return { key: String(a.id), label: a.label, values: a.values || {} }; });
      })
      .catch(function () {
        addrState.server = false;
        addrState.list = localList().map(function (a) { return { key: a.label, label: a.label, values: a.values || {} }; });
      })
      .then(function () { renderAddresses(); });
  }

  function addressBox(form) {
    var box = $('rafAddressBox');
    if (box) return box;
    box = document.createElement('div');
    box.id = 'rafAddressBox';
    box.className = 'raf-addr-box';
    box.innerHTML = '<h4>عناويني</h4>' +
      '<div class="raf-addr-row">' +
      '<button type="button" id="rafSaveAddress">احفظ العنوان الحالي</button>' +
      '<button type="button" id="rafDeleteAddress">احذف المحفوظ</button></div>' +
      '<p class="raf-addr-hint" id="rafAddressHint">العناوين بتتحفظ في حسابك وتظهر على أي جهاز تدخل منه.</p>';
    var first = $('checkoutGovernorate') || $('checkoutStreet');
    var grid = first ? (first.closest('.address-grid, .checkout-address, div') || first) : null;
    if (grid && grid.parentElement) grid.parentElement.insertBefore(box, grid);
    else form.insertBefore(box, form.firstChild);

    $('rafSaveAddress').addEventListener('click', function () {
      var values = currentValues();
      if (!values.checkoutStreet && !values.checkoutArea) { hint('اكتب العنوان الأول وبعدين احفظه.'); return; }
      var label = [values.checkoutArea, values.checkoutStreet, values.checkoutBuilding].filter(Boolean).join(' · ').slice(0, 80) || 'عنوان';
      hint('بنحفظ…');
      fetch('/api/p3/addresses', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ label: label, values: values })
      }).then(function (r) { if (!r.ok) throw new Error('off'); return r.json(); })
        .then(function (d) {
          if (!d || !d.ok) throw new Error('off');
          hint('اتحفظ في حسابك: ' + label);
          return refreshAddresses();
        })
        .catch(function () {
          localSave({ label: label, values: values });
          hint('اتحفظ على الجهاز ده: ' + label + ' (سجّل الدخول ليظهر في حسابك)');
          return refreshAddresses();
        });
    });
    $('rafDeleteAddress').addEventListener('click', function () {
      var sel = picker();
      var key = sel.value;
      if (!key) { hint('اختار عنوان محفوظ الأول.'); return; }
      var record = addrState.list.filter(function (a) { return a.key === key; })[0];
      if (!record) return;
      var done = function () { hint('اتحذف.'); return refreshAddresses(); };
      if (addrState.server) {
        fetch('/api/p3/addresses', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'delete', id: Number(record.key) })
        }).then(function (r) { if (!r.ok) throw new Error('off'); return r.json(); })
          .then(done).catch(function () { localDelete(record.label); done(); });
      } else { localDelete(record.label); done(); }
    });
    picker().addEventListener('change', function () {
      var key = this.value;
      if (!key) return;
      var record = addrState.list.filter(function (a) { return a.key === key; })[0];
      if (!record) return;
      Object.keys(record.values).forEach(function (id) {
        var input = $(id);
        if (!input) return;
        input.value = record.values[id];
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
      hint('اتعبى العنوان: ' + record.label);
    });
    refreshAddresses();
    return box;
  }
  function hint(text) { var h = $('rafAddressHint'); if (h) h.textContent = text; }
  function picker() { return $('checkoutSavedAddress') || $('rafSavedAddress'); }
  function renderAddresses() {
    var sel = picker();
    if (!sel) return;
    var current = sel.value;
    sel.innerHTML = '<option value="">استخدم عنوانًا جديدًا</option>' + addrState.list.map(function (a) {
      return '<option value="' + esc(a.key) + '">' + esc(a.label) + '</option>';
    }).join('');
    if (current) sel.value = current;
    var wrap = $('checkoutSavedAddressWrap');
    if (wrap && addrState.list.length) wrap.hidden = false;
  }
  function currentValues() {
    var out = {};
    FIELDS.forEach(function (pair) { var el = $(pair[0]); out[pair[0]] = el ? String(el.value || '') : ''; });
    return out;
  }

  /* ---------- 42: pickup branch ---------- */
  function branchBox(form) {
    var box = $('rafBranchBox');
    if (box) return box;
    box = document.createElement('div');
    box.id = 'rafBranchBox';
    box.className = 'raf-branch-box';
    box.hidden = true;
    var list = branches();
    box.innerHTML = '<strong>استلام من فرع</strong>' +
      '<div class="raf-addr-row"><select id="rafPickupBranch">' + list.map(function (b, i) {
        return '<option value="' + i + '">' + esc(b.name) + '</option>';
      }).join('') + '</select></div>' +
      '<p class="raf-branch-address" id="rafPickupBranchAddress"></p>' +
      '<p class="raf-addr-hint">الفروع دي تجريبية مؤقتة، والعنوان بيتحدد من الإدارة.</p>';
    var delivery = $('checkoutDelivery');
    var host = delivery ? delivery.closest('label') : null;
    if (host && host.parentElement) host.parentElement.insertBefore(box, host.nextSibling);
    else form.insertBefore(box, form.firstChild);
    $('rafPickupBranch').addEventListener('change', function () { paintBranch(); stampBranch(); });
    paintBranch();
    return box;
  }
  function paintBranch() {
    var sel = $('rafPickupBranch');
    if (!sel) return;
    var b = branches()[Number(sel.value) || 0] || branches()[0];
    var out = $('rafPickupBranchAddress');
    if (out) out.textContent = 'عنوان الفرع: ' + (b && b.address ? b.address : 'بيتحدد من الإدارة');
  }
  function syncPickup() {
    var delivery = $('checkoutDelivery');
    var box = $('rafBranchBox');
    if (!delivery || !box) return;
    var pickup = delivery.value === 'استلام من المكتبة';
    box.hidden = !pickup;
    stampBranch();
    if (!pickup) {
      var landmark = $('checkoutLandmark');
      if (landmark && /استلام من فرع/.test(landmark.value)) {
        landmark.value = landmark.value.replace(/\s*·?\s*استلام من فرع[^·]*$/, '').trim();
        landmark.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  }

  /* The order builder writes the picked branch into the order address line. */
  function stampBranch() {
    var delivery = $('checkoutDelivery');
    if (!delivery || delivery.value !== 'استلام من المكتبة') { window.RAF_PICKUP_BRANCH = ''; return; }
    var sel = $('rafPickupBranch');
    var b = branches()[Number(sel && sel.value) || 0];
    window.RAF_PICKUP_BRANCH = b ? b.name : '';
  }

  /* Show the picked branch on the customer's own order cards. */
  function wireOrders() {
    var host = $('accountOrders');
    if (!host) return;
    var orders = read('el3rab-v2-orders', []);
    var cards = host.querySelectorAll('article.account-order');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.dataset.rafPickup === '1') continue;
      var head = card.querySelector('.account-order-head');
      var text = head ? head.textContent : card.textContent;
      var match = String(text).match(/ER-\d+/);
      if (!match) continue;
      var order = orders.filter(function (o) { return String(o.number) === match[0]; })[0];
      if (!order) continue;
      card.dataset.rafPickup = '1';
      var address = String(order.address || '');
      if (address.indexOf('استلام من المكتبة') !== 0) continue;
      var line = document.createElement('small');
      line.className = 'raf-order-pickup';
      line.textContent = address;
      line.style.display = 'block';
      line.style.margin = '4px 0 8px';
      line.style.color = '#2c6a4f';
      if (head && head.parentElement) head.parentElement.insertBefore(line, head.nextSibling);
      else card.insertBefore(line, card.firstChild);
    }
  }

  function start() {
    var form = $('checkoutForm');
    if (!form) return;
    if (form.dataset.rafP202 === '1') { syncPickup(); return; }
    form.dataset.rafP202 = '1';
    style();
    addressBox(form);
    wireOrders();
    branchBox(form);
    syncPickup();
    var delivery = $('checkoutDelivery');
    if (delivery) delivery.addEventListener('change', syncPickup);
    form.addEventListener('submit', stampBranch, true);
    stampBranch();
  }

  var queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    setTimeout(function () {
      queued = false;
      try { start(); wireOrders(); } catch (_) {}
      try {
        var form = $('checkoutForm');
        if (form && form.dataset.rafAddrLoaded !== '1' && (form.offsetWidth || form.offsetHeight)) {
          form.dataset.rafAddrLoaded = '1';
          if ($('rafAddressBox')) refreshAddresses();
        }
      } catch (_) {}
    }, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', queue, { once: true });
  else queue();
  new MutationObserver(queue).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
})();
