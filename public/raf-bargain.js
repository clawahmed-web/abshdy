/* الفصال (bargaining) — customer side.
   A service card opens this panel: pick a book, name a price, and staff answer
   with accept / reject / counter. When both sides agree the deal is added to the
   cart at the agreed price through the normal checkout code path. */
(() => {
  'use strict';
  const dataKey = 'el3rab-v2-site-data';
  const tokenKey = 'raf-bargain-client-v1';
  const whoKey = 'raf-bargain-who-v1';
  const appliedKey = 'raf-bargain-applied-v1';
  const STATUS = {
    pending: { label: 'مستني رد الإدارة', tone: 'wait' },
    countered: { label: 'الإدارة بعتتلك عرض تاني', tone: 'offer' },
    agreed: { label: 'اتفقنا', tone: 'done' },
    rejected: { label: 'مرفوض', tone: 'off' },
    withdrawn: { label: 'اتلغى', tone: 'off' },
  };
  let dialog, form, results, picked, mine, noteBox, state = { productId: '', offers: [], loaded: false };

  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const money = value => new Intl.NumberFormat('ar-EG-u-nu-latn', { maximumFractionDigits: 2 }).format(Number(value) || 0) + ' ج.م';

  function clientToken() {
    let token = '';
    try { token = localStorage.getItem(tokenKey) || ''; } catch (_) { }
    if (!/^[A-Za-z0-9-]{12,120}$/.test(token)) {
      token = (crypto.randomUUID ? crypto.randomUUID() : 'raf-' + Date.now() + '-' + Math.random().toString(36).slice(2)) + '';
      try { localStorage.setItem(tokenKey, token); } catch (_) { }
    }
    return token;
  }

  function products() {
    try {
      const data = JSON.parse(localStorage.getItem(dataKey) || '{}');
      const list = Array.isArray(data.products) ? data.products : [];
      return list.filter(product => product && !product.cartOnly && !product.archivedAt && Number(product.price) > 0);
    } catch (_) { return []; }
  }

  function priceOf(product) {
    const bridge = window.RAF_BARGAIN_BRIDGE;
    if (bridge && bridge.price) { try { return Number(bridge.price(product)) || 0; } catch (_) { } }
    return Math.max(0, Math.round(Number(product.price) || 0));
  }

  function who() {
    try { return JSON.parse(localStorage.getItem(whoKey) || '{}') || {}; } catch (_) { return {}; }
  }
  function remember(name, phone) {
    try { localStorage.setItem(whoKey, JSON.stringify({ name, phone })); } catch (_) { }
  }

  async function api(path, options) {
    const response = await fetch('/api/bargain' + path, {
      method: options && options.method ? options.method : 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: options && options.body ? { 'content-type': 'application/json', accept: 'application/json' } : { accept: 'application/json' },
      ...(options && options.body ? { body: JSON.stringify(options.body) } : {}),
    });
    let data = null;
    try { data = await response.json(); } catch (_) { }
    if (!response.ok || !data || data.ok === false) {
      const error = new Error((data && data.message) || 'مقدرناش نكمل العملية. حاول تاني.');
      error.payload = data || null;
      throw error;
    }
    return data;
  }

  function note(message) { if (noteBox) noteBox.textContent = message || ''; }

  function build() {
    if (document.getElementById('rafBargainDialog')) { dialog = document.getElementById('rafBargainDialog'); return; }
    const style = document.createElement('style');
    style.textContent = `
      .raf-bargain-dialog{width:min(620px,calc(100vw - 24px))}
      .raf-bargain-results{display:grid;gap:6px;max-height:230px;overflow:auto;margin:4px 0 2px}
      .raf-bargain-result{display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:right;border:1px solid var(--line);border-radius:10px;background:var(--card);padding:8px 10px;font-size:13px;color:var(--ink);cursor:pointer}
      .raf-bargain-result:hover{border-color:var(--accent)}
      .raf-bargain-result small{display:block;color:var(--muted);font-size:11px}
      .raf-bargain-result b{white-space:nowrap;color:var(--accent);font-size:12px}
      .raf-bargain-picked{display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px dashed var(--accent);border-radius:10px;padding:9px 11px;font-size:13px;background:var(--sky-a,transparent)}
      .raf-bargain-picked button{border:0;background:none;color:var(--muted);font-size:12px;cursor:pointer}
      .raf-bargain-mine{display:grid;gap:9px;margin-top:16px}
      .raf-bargain-card{border:1px solid var(--line);border-radius:12px;padding:11px 12px;background:var(--card);display:grid;gap:6px}
      .raf-bargain-card h4{margin:0;font:700 15px var(--serif)}
      .raf-bargain-card p{margin:0;font-size:12px;color:var(--muted);line-height:1.7}
      .raf-bargain-card .raf-bargain-tag{justify-self:start;font-size:11px;border-radius:999px;padding:2px 10px;border:1px solid var(--line)}
      .raf-bargain-tag.wait{color:#8a6d1f;background:#fdf3d7;border-color:#efdca4}
      .raf-bargain-tag.offer{color:#1d5b8a;background:#e3f0fb;border-color:#b9d8f2}
      .raf-bargain-tag.done{color:#1d6b3d;background:#e4f6ea;border-color:#b4e0c3}
      .raf-bargain-tag.off{color:#8a2d2d;background:#fbe7e7;border-color:#f0c2c2}
      .raf-bargain-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:2px}
      .raf-bargain-actions button{border:1px solid var(--line);border-radius:9px;background:var(--card);color:var(--ink);font-size:12px;padding:6px 12px;cursor:pointer}
      .raf-bargain-actions button.primary{background:var(--accent);border-color:var(--accent);color:#fff}
      .raf-bargain-actions button.ghost{color:var(--muted)}
      .raf-bargain-empty{font-size:12px;color:var(--muted)}
    `;
    document.head.appendChild(style);
    const holder = document.createElement('div');
    holder.innerHTML = `
      <dialog class="service-dialog raf-bargain-dialog" id="rafBargainDialog" aria-labelledby="rafBargainTitle">
        <div class="dialog-content">
          <div class="panel-head">
            <div><span class="eyebrow">خدمات المكتبة</span><h2 id="rafBargainTitle">الفصال</h2></div>
            <button class="icon-button" type="button" data-bargain-close aria-label="إغلاق الفصال">×</button>
          </div>
          <p>اختار الكتاب واكتب السعر اللي يناسبك، والإدارة ترد عليك: موافقة، أو رفض، أو عرض تاني بمبلغ مختلف أو نقاط أقل أو كتاب زيادة بخصم. لما الطرفين يوافقوا، الكتاب يدخل السلة بالسعر والشروط المتفق عليها.</p>
          <form id="rafBargainForm" autocomplete="off">
            <label>الكتاب<input id="rafBargainSearch" type="search" placeholder="اكتب اسم الكتاب أو المؤلف، أو افتح القائمة" autocomplete="off"></label>
            <label>أو الصق لينك الكتاب من الموقع<input id="rafBargainLink" type="text" inputmode="url" placeholder="https://…/?page=bookDetail&amp;book=…" autocomplete="off"></label>
            <div id="rafBargainResults" class="raf-bargain-results" role="listbox" aria-label="نتائج البحث"></div>
            <div id="rafBargainPicked" class="raf-bargain-picked" hidden></div>
            <label>السعر اللي عايز تدفعه (ج.م)<input id="rafBargainPrice" type="number" min="1" step="1" inputmode="decimal" required></label>
            <label id="rafBargainPointsWrap" hidden>نقاط تحب تستخدمها (اختياري)<input id="rafBargainPoints" type="number" min="0" step="1" value="0" inputmode="numeric"></label>
            <label>كلامك للإدارة (اختياري)<textarea id="rafBargainNote" rows="2" maxlength="400" placeholder="مثال: معايا 150 دلوقتي، أو عايز آخد نسختين"></textarea></label>
            <label>اسمك<input id="rafBargainName" required maxlength="80"></label>
            <label>رقم الموبايل<input id="rafBargainPhone" type="tel" inputmode="numeric" pattern="01[0-9]{9}" maxlength="11" required placeholder="01XXXXXXXXX"></label>
            <button class="button button-primary" type="submit">ابعت طلب الفصال <span>←</span></button>
            <p class="form-note" id="rafBargainFormNote" role="status" aria-live="polite"></p>
          </form>
          <section class="raf-bargain-mine" id="rafBargainMine" aria-live="polite"></section>
        </div>
      </dialog>`;
    const node = holder.firstElementChild;
    document.body.appendChild(node);
    dialog = node;
    form = dialog.querySelector('#rafBargainForm');
    results = dialog.querySelector('#rafBargainResults');
    picked = dialog.querySelector('#rafBargainPicked');
    mine = dialog.querySelector('#rafBargainMine');
    noteBox = dialog.querySelector('#rafBargainFormNote');

    dialog.querySelector('[data-bargain-close]').addEventListener('click', close);
    dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
    dialog.querySelector('#rafBargainSearch').addEventListener('input', renderResults);
    dialog.querySelector('#rafBargainSearch').addEventListener('focus', renderResults);
    const linkField = dialog.querySelector('#rafBargainLink');
    linkField.addEventListener('input', () => { if (linkProductId(linkField.value)) useLink(); });
    linkField.addEventListener('change', useLink);
    results.addEventListener('click', event => {
      const button = event.target.closest('[data-bargain-product]');
      if (!button) return;
      pick(button.dataset.bargainProduct);
    });
    picked.addEventListener('click', event => {
      if (!event.target.closest('[data-bargain-clear]')) return;
      state.productId = '';
      picked.hidden = true;
      renderResults();
    });
    mine.addEventListener('click', onMineClick);
    form.addEventListener('submit', onSubmit);
    const account = window.RAF_BARGAIN_BRIDGE && window.RAF_BARGAIN_BRIDGE.customer ? window.RAF_BARGAIN_BRIDGE.customer() : null;
    const pointsWrap = dialog.querySelector('#rafBargainPointsWrap');
    if (pointsWrap && account) pointsWrap.hidden = false;
    const saved = who();
    dialog.querySelector('#rafBargainName').value = saved.name || (account && account.displayName) || '';
    dialog.querySelector('#rafBargainPhone').value = saved.phone || (account && account.phone) || '';
  }

  const resultRow = product => `
      <button type="button" class="raf-bargain-result" data-bargain-product="${esc(product.id)}" role="option">
        <span>${esc(product.title || 'كتاب')}<small>${esc(product.author || product.category || '')}</small></span>
        <b>${esc(money(priceOf(product)))}</b>
      </button>`;

  function renderResults() {
    if (!results) return;
    const query = dialog.querySelector('#rafBargainSearch').value.trim().toLowerCase();
    const list = products();
    if (query.length < 2) {
      results.innerHTML = list.length
        ? list.slice(0, 8).map(resultRow).join('')
        : '<p class="raf-bargain-empty">الكتالوج لسه بيحمّل، حاول بعد لحظة.</p>';
      return;
    }
    const matches = list.filter(product => (String(product.title || '') + ' ' + String(product.author || '') + ' ' + String(product.category || '')).toLowerCase().includes(query)).slice(0, 8);
    if (!matches.length) {
      results.innerHTML = '<p class="raf-bargain-empty">مفيش كتاب بالاسم ده. جرّب كلمة تانية أو الصق لينك الكتاب.</p>';
      return;
    }
    results.innerHTML = matches.map(resultRow).join('');
  }

  function linkProductId(text) {
    const value = String(text || '').trim();
    if (!value) return '';
    try {
      const url = new URL(value, location.origin);
      const direct = url.searchParams.get('book') || url.searchParams.get('product') || '';
      if (direct) return direct;
      const match = url.pathname.match(/\/book\/([^/]+)/);
      if (match) return decodeURIComponent(match[1]);
    } catch (_) { }
    const bare = value.match(/[?&](?:book|product)=([^&\s]+)/);
    return bare ? decodeURIComponent(bare[1]) : '';
  }

  function useLink() {
    const field = dialog.querySelector('#rafBargainLink');
    if (!field) return;
    const id = linkProductId(field.value);
    if (!id) { note('اللينك مش واضح. الصق لينك الكتاب من الموقع.'); return; }
    const product = products().find(item => String(item.id) === String(id));
    if (!product) { note('الكتاب ده مش موجود في الكتالوج.'); return; }
    pick(product.id);
    field.value = '';
  }

  function pick(id) {
    const product = products().find(item => String(item.id) === String(id));
    if (!product) return;
    state.productId = String(product.id);
    const price = priceOf(product);
    picked.hidden = false;
    picked.innerHTML = `<span><strong>${esc(product.title || 'كتاب')}</strong><br><small>سعر المكتبة ${esc(money(price))}</small></span><button type="button" data-bargain-clear>تغيير</button>`;
    results.innerHTML = '';
    dialog.querySelector('#rafBargainSearch').value = '';
    const priceInput = dialog.querySelector('#rafBargainPrice');
    priceInput.max = String(Math.max(1, price - 1));
    if (!Number(priceInput.value)) priceInput.value = String(Math.max(1, Math.floor(price * 0.8)));
    note('');
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (!state.productId) { note('اختار الكتاب الأول.'); return; }
    const payload = {
      clientToken: clientToken(),
      productId: state.productId,
      offerPrice: Number(dialog.querySelector('#rafBargainPrice').value),
      points: Number(dialog.querySelector('#rafBargainPoints').value) || 0,
      note: dialog.querySelector('#rafBargainNote').value.trim(),
      name: dialog.querySelector('#rafBargainName').value.trim(),
      phone: dialog.querySelector('#rafBargainPhone').value.replace(/\D/g, ''),
    };
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    note('بنبعت طلبك...');
    try {
      const data = await api('/offers', { method: 'POST', body: payload });
      remember(payload.name, payload.phone);
      state.offers = [data.offer, ...state.offers.filter(item => item.id !== data.offer.id)];
      renderMine();
      form.reset();
      dialog.querySelector('#rafBargainPoints').value = '0';
      dialog.querySelector('#rafBargainName').value = payload.name;
      dialog.querySelector('#rafBargainPhone').value = payload.phone;
      state.productId = '';
      picked.hidden = true;
      note('طلبك وصل للإدارة. الرد هيظهر هنا وفي صفحة الطلبات.');
    } catch (error) {
      note(error.message);
      if (error.payload && error.payload.offer) { await load(); }
    } finally {
      submit.disabled = false;
    }
  }

  function statusTag(status) {
    const info = STATUS[status] || { label: status, tone: 'wait' };
    return `<span class="raf-bargain-tag ${info.tone}">${esc(info.label)}</span>`;
  }

  function itemsLine(items) {
    if (!Array.isArray(items) || !items.length) return '';
    return items.map(item => esc(item.title || item.id)).join(' + ');
  }

  function card(offer) {
    const rows = [`<h4>${esc(offer.productTitle || 'كتاب')}</h4>`, statusTag(offer.status)];
    rows.push(`<p>سعر المكتبة ${esc(money(offer.listPrice))} · عرضك ${esc(money(offer.offerPrice))}${offer.points ? ' · ' + esc(offer.points) + ' نقطة' : ''}${offer.note ? '<br>' + esc(offer.note) : ''}</p>`);
    if (offer.counter) {
      const afterDiscount = money(Math.max(1, Number(offer.counter.price) - (Number(offer.counter.discount) || 0)));
      const discountLine = Number(offer.counter.discount) > 0 ? ` · بعد خصم ${esc(money(offer.counter.discount))} = ${esc(afterDiscount)}` : '';
      rows.push(`<p><strong>عرض الإدارة:</strong> ${esc(money(offer.counter.price))}${discountLine}${offer.counter.points ? ' · ' + esc(offer.counter.points) + ' نقطة' : ''}${itemsLine(offer.counter.items) ? '<br>مع: ' + itemsLine(offer.counter.items) : ''}${offer.counter.extraMode === 'customer' ? '<br>وتختار كتاب إضافي بنفسك' : ''}${offer.counter.note ? '<br>' + esc(offer.counter.note) : ''}</p>`);
    }
    if (offer.agreed) {
      const remaining = offer.voucherRemaining;
      const used = offer.agreed.voucherCode && remaining === 0;
      rows.push(`<p><strong>الاتفاق:</strong> ${esc(money(offer.agreed.price))}${offer.agreed.points ? ' · ' + esc(offer.agreed.points) + ' نقطة' : ''}${itemsLine(offer.agreed.items) ? '<br>الكتب: ' + itemsLine(offer.agreed.items) : ''}${offer.agreed.voucherCode ? '<br>كود الفصال: <b>' + esc(offer.agreed.voucherCode) + '</b>' : ''}${used ? '<br>الكود ده استُخدم في طلب.' : ''}</p>`);
      rows.push(`<div class="raf-bargain-actions">${used ? '' : `<button type="button" class="primary" data-bargain-cart="${esc(offer.id)}">أضف للسلة بالسعر المتفق</button>`}<button type="button" class="ghost" data-bargain-open-cart="${esc(offer.id)}">افتح السلة</button></div>`);
    }
    if (offer.status === 'countered') {
      if (offer.counter && offer.counter.extraMode === 'customer') {
        const options = products().filter(product => String(product.id) !== String(offer.productId)).slice(0, 60)
          .map(product => `<option value="${esc(product.id)}">${esc(product.title || product.id)}</option>`).join('');
        rows.push(`<label>الكتاب الإضافي اللي تختاره<select data-bargain-extra-pick="${esc(offer.id)}">${options}</select></label>`);
      }
      rows.push(`<div class="raf-bargain-actions"><button type="button" class="primary" data-bargain-accept="${esc(offer.id)}">أوافق على العرض</button><button type="button" data-bargain-reject="${esc(offer.id)}">أرفض</button></div>`);
    }
    if (offer.status === 'pending') {
      rows.push(`<div class="raf-bargain-actions"><button type="button" class="ghost" data-bargain-withdraw="${esc(offer.id)}">ألغي طلبي</button></div>`);
    }
    return `<article class="raf-bargain-card">${rows.join('')}</article>`;
  }

  function renderMine() {
    if (!mine) return;
    const open = state.offers.filter(offer => offer.status !== 'rejected' && offer.status !== 'withdrawn');
    const rest = state.offers.filter(offer => offer.status === 'rejected' || offer.status === 'withdrawn');
    const list = [...open, ...rest].slice(0, 12);
    mine.innerHTML = list.length
      ? '<h3 style="margin:0;font:700 16px var(--serif)">طلبات الفصال بتاعتك</h3>' + list.map(card).join('')
      : (state.loaded ? '<p class="raf-bargain-empty">مفيش طلبات فصال لسه. اختار كتاب واكتب سعرك.</p>' : '');
  }

  async function load() {
    try {
      const data = await api('/offers?token=' + encodeURIComponent(clientToken()));
      state.offers = Array.isArray(data.offers) ? data.offers : [];
    } catch (_) {
      state.offers = state.offers || [];
    }
    state.loaded = true;
    renderMine();
  }

  async function act(id, action, extra) {
    try {
      const data = await api('/offers/' + encodeURIComponent(id) + '/customer', { method: 'POST', body: { action, clientToken: clientToken(), ...(extra || {}) } });
      state.offers = state.offers.map(item => item.id === data.offer.id ? data.offer : item);
      renderMine();
      if (action === 'accept') note('اتفقنا. اضغط «أضف للسلة بالسعر المتفق».');
      if (action === 'reject') note('اترفض العرض.');
      if (action === 'withdraw') note('اتلغى طلبك.');
    } catch (error) {
      note(error.message);
      await load();
    }
  }

  function addToCart(offer) {
    const bridge = window.RAF_BARGAIN_BRIDGE;
    if (!bridge) { note('الصفحة لسه بتحمل، حاول تاني بعد لحظة.'); return; }
    const items = (offer.agreed && Array.isArray(offer.agreed.items) && offer.agreed.items.length) ? offer.agreed.items : [{ id: offer.productId }];
    let cart = [];
    try { cart = JSON.parse(localStorage.getItem('el3rab-v2-cart') || '[]'); } catch (_) { }
    const inCart = id => Array.isArray(cart) && cart.some(row => String(row.id) === String(id));
    let added = 0;
    items.forEach(item => { if (inCart(item.id)) added += 1; else if (bridge.addProduct(item.id)) added += 1; });
    if (!added) { note('مقدرناش نضيف الكتاب للسلة. افتح السلة وجرب تاني.'); return; }
    if (offer.agreed && offer.agreed.points > 0) bridge.setPoints(offer.agreed.points);
    if (offer.voucher) bridge.applyVoucher(offer.voucher);
    try { localStorage.setItem(appliedKey, JSON.stringify({ code: offer.agreed && offer.agreed.voucherCode || '', offerId: offer.id })); } catch (_) { }
    close();
    bridge.openCart();
  }

  function onMineClick(event) {
    const accept = event.target.closest('[data-bargain-accept]');
    if (accept) {
      const picker = mine.querySelector('[data-bargain-extra-pick="' + CSS.escape(accept.dataset.bargainAccept) + '"]');
      const extraProductId = picker ? picker.value : '';
      act(accept.dataset.bargainAccept, 'accept', extraProductId ? { extraProductId } : null);
      return;
    }
    const reject = event.target.closest('[data-bargain-reject]');
    if (reject) { act(reject.dataset.bargainReject, 'reject'); return; }
    const withdraw = event.target.closest('[data-bargain-withdraw]');
    if (withdraw) { act(withdraw.dataset.bargainWithdraw, 'withdraw'); return; }
    const cart = event.target.closest('[data-bargain-cart]');
    if (cart) {
      const offer = state.offers.find(item => item.id === cart.dataset.bargainCart);
      if (offer) addToCart(offer);
      return;
    }
    const openCart = event.target.closest('[data-bargain-open-cart]');
    if (openCart && window.RAF_BARGAIN_BRIDGE) { close(); window.RAF_BARGAIN_BRIDGE.openCart(); }
  }

  function open(productId) {
    build();
    if (productId) pick(productId);
    if (!dialog.open) dialog.showModal();
    if (!state.loaded) load();
    else renderMine();
    renderResults();
  }
  function close() { pendingBargain = false; if (dialog && dialog.open) dialog.close(); }

  // A reloaded page loses the applied code (it lives in app memory), so put it
  // back when the agreed book is still in the cart.
  async function restoreApplied() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(appliedKey) || 'null'); } catch (_) { }
    if (!saved || !saved.code) return;
    const wait = (tries) => new Promise(resolve => {
      if (window.RAF_BARGAIN_BRIDGE || tries <= 0) return resolve(!!window.RAF_BARGAIN_BRIDGE);
      setTimeout(() => resolve(wait(tries - 1)), 400);
    });
    if (!await wait(12)) return;
    let cart = [];
    try { cart = JSON.parse(localStorage.getItem('el3rab-v2-cart') || '[]'); } catch (_) { }
    if (!Array.isArray(cart) || !cart.length) return;
    try {
      const data = await api('/offers?token=' + encodeURIComponent(clientToken()));
      const offer = (data.offers || []).find(item => item.agreed && item.agreed.voucherCode === saved.code);
      if (!offer || !offer.voucher || Number(offer.voucherRemaining) === 0) return;
      const ids = (offer.voucher.productIds || []).map(String);
      if (!cart.some(row => ids.includes(String(row.id)))) return;
      window.RAF_BARGAIN_BRIDGE.applyVoucher(offer.voucher);
    } catch (_) { }
  }

  // The site rewrites the address bar to "/" during hydration, so the request
  // that opened this page is read from the navigation entry, not location.
  let pendingBargain = false;
  function entryWantsBargain() {
    try {
      const entry = performance.getEntriesByType('navigation')[0];
      const name = entry && entry.name;
      if (!name) return false;
      const url = new URL(name);
      return url.searchParams.get('page') === 'bargain' || url.hash === '#bargain';
    } catch (_) { return false; }
  }
  function wantsBargain() {
    if (pendingBargain) return true;
    return new URLSearchParams(location.search).get('page') === 'bargain' || location.hash === '#bargain';
  }
  // The site hydrates and re-renders its own markup after load, which can drop a
  // dialog appended at DOMContentLoaded. Keep the panel present while the page
  // still asks for bargaining.
  function ensure() {
    if (!wantsBargain()) return;
    if (!dialog || !dialog.isConnected) build();
    if (dialog && dialog.isConnected && !dialog.open) open();
  }
  function boot() {
    pendingBargain = entryWantsBargain();
    build();
    ensure();
    restoreApplied();
    window.addEventListener('popstate', ensure);
    try { new MutationObserver(() => { if (wantsBargain()) ensure(); }).observe(document.body, { childList: true }); } catch (_) { }
  }

  window.RAF_BARGAIN = { open, close, refresh: load };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
