/* الفصال (bargaining) — admin side.
   Adds a card to the orders/services panel: every customer offer, with accept,
   reject and counter (different amount, fewer points, an extra book, a note).
   An accepted or customer-accepted deal becomes a one-use code for that
   customer and book, so checkout charges the agreed price. */
(() => {
  'use strict';
  const STATUS = {
    pending: { label: 'مستني رد', tone: 'wait' },
    countered: { label: 'عرض تاني للعميل', tone: 'offer' },
    agreed: { label: 'متفق عليه', tone: 'done' },
    rejected: { label: 'مرفوض', tone: 'off' },
    withdrawn: { label: 'العميل لغى', tone: 'off' },
  };
  let card, list, status, timer = null, loading = false, offers = [];

  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const money = value => new Intl.NumberFormat('ar-EG-u-nu-latn', { maximumFractionDigits: 2 }).format(Number(value) || 0) + ' ج.م';
  const when = value => { try { return new Date(value).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'short', timeStyle: 'short' }); } catch (_) { return ''; } };

  function products() {
    try {
      const data = JSON.parse(localStorage.getItem('el3rab-v2-site-data') || '{}');
      return (Array.isArray(data.products) ? data.products : []).filter(product => product && !product.cartOnly && !product.archivedAt && Number(product.price) > 0);
    } catch (_) { return []; }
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
    if (!response.ok || !data || data.ok === false) throw new Error((data && data.message) || 'العملية ما تمتش.');
    return data;
  }

  function build() {
    const panel = document.getElementById('ordersPanel');
    if (!panel || document.getElementById('rafBargainAdminCard')) return false;
    card = document.createElement('section');
    card.className = 'admin-card';
    card.id = 'rafBargainAdminCard';
    if (!document.getElementById('rafBargainAdminStyles')) {
      const style = document.createElement('style');
      style.id = 'rafBargainAdminStyles';
      style.textContent = `
        .raf-bargain-card{border:1px solid var(--line,#ddd);border-radius:12px;padding:11px 12px;background:var(--card,#fff);display:grid;gap:6px;margin-bottom:9px}
        .raf-bargain-card h4{margin:0;font-size:15px}
        .raf-bargain-card p{margin:0;font-size:12px;line-height:1.7}
        .raf-bargain-tag{justify-self:start;font-size:11px;border-radius:999px;padding:2px 10px;border:1px solid #ddd}
        .raf-bargain-tag.wait{color:#8a6d1f;background:#fdf3d7;border-color:#efdca4}
        .raf-bargain-tag.offer{color:#1d5b8a;background:#e3f0fb;border-color:#b9d8f2}
        .raf-bargain-tag.done{color:#1d6b3d;background:#e4f6ea;border-color:#b4e0c3}
        .raf-bargain-tag.off{color:#8a2d2d;background:#fbe7e7;border-color:#f0c2c2}
        .raf-bargain-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:4px}
        .raf-bargain-actions button{border:1px solid #ddd;border-radius:9px;background:#fff;font-size:12px;padding:6px 12px;cursor:pointer}
        .raf-bargain-actions button.primary{background:#31574b;border-color:#31574b;color:#fff}
        .raf-bargain-actions button.ghost{color:#666}
        .raf-bargain-respond{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;border-top:1px dashed #ddd;padding-top:9px;margin-top:4px}
        .raf-bargain-respond label{display:grid;gap:4px;font-size:12px}
        .raf-bargain-respond .full-span{grid-column:1/-1}
        .raf-bargain-respond input,.raf-bargain-respond select,.raf-bargain-respond textarea{width:100%;padding:6px 8px;border:1px solid #ddd;border-radius:8px;font-size:13px}
      `;
      document.head.appendChild(style);
    }
    card.innerHTML = `
      <div class="admin-card-title">
        <div><span class="eyebrow"><i></i> الفصال</span><h2>طلبات الفصال على الأسعار</h2>
        <p>العميل بيختار كتاب ويكتب السعر اللي عايزه. وافق أو ارفض أو ابعت عرض تاني (مبلغ مختلف، نقاط أقل، كتاب زيادة بخصم). لما الطرفين يوافقوا، بيتعمل كود خصم لمرة واحدة مربوط بالعميل والكتاب، والكتاب يدخل سلة العميل بالسعر المتفق.</p></div>
        <span class="scene-count"><b id="rafBargainOpenCount">0</b> مفتوح</span>
      </div>
      <div class="admin-card-title"><div><button type="button" class="button button-soft" id="rafBargainRefresh">تحديث القائمة</button></div><p class="full-span" id="rafBargainAdminStatus" role="status" aria-live="polite"></p></div>
      <div class="manage-list" id="rafBargainAdminList"></div>`;
    const anchor = panel.querySelector('.activity-summary');
    if (anchor) panel.insertBefore(card, anchor);
    else panel.appendChild(card);
    list = card.querySelector('#rafBargainAdminList');
    status = card.querySelector('#rafBargainAdminStatus');
    card.querySelector('#rafBargainRefresh').addEventListener('click', () => load(true));
    list.addEventListener('click', onClick);
    // Fill the extra-book choices once, when the owner first opens that list.
    list.addEventListener('focusin', event => {
      const select = event.target.closest('select[data-bargain-extra]');
      if (!select || select.dataset.filled === '1') return;
      select.dataset.filled = '1';
      const options = products().map(product => `<option value="${esc(product.id)}">${esc(product.title || product.id)} · ${esc(money(product.price))}</option>`).join('');
      select.insertAdjacentHTML('beforeend', options);
    });
    return true;
  }

  function setStatus(message) { if (status) status.textContent = message || ''; }

  async function load(force) {
    if (!card || loading) return;
    if (!force && card.closest('[hidden]')) return;
    loading = true;
    setStatus('بنحدّث...');
    try {
      const data = await api('/offers?scope=staff');
      offers = Array.isArray(data.offers) ? data.offers : [];
      render();
      setStatus('');
    } catch (error) {
      setStatus(error.message + ' (اتأكد إنك مسجل دخول الإدارة)');
    } finally {
      loading = false;
    }
  }

  function tag(statusKey) {
    const info = STATUS[statusKey] || { label: statusKey, tone: 'wait' };
    return `<span class="raf-bargain-tag ${info.tone}">${esc(info.label)}</span>`;
  }

  function itemsLine(items) {
    if (!Array.isArray(items) || !items.length) return '';
    return items.map(item => esc(item.title || item.id)).join(' + ');
  }

  function row(offer) {
    const open = offer.status === 'pending' || offer.status === 'countered';
    const voucher = offer.agreed && offer.agreed.voucherCode
      ? `<p><b>كود الفصال:</b> ${esc(offer.agreed.voucherCode)}${Number(offer.voucherRemaining) === 0 ? ' (استُخدم)' : ' (متاح)'} · ${esc(money(offer.agreed.price))}</p>`
      : '';
    const counter = offer.counter
      ? `<p><b>عرضك السابق:</b> ${esc(money(offer.counter.price))}${Number(offer.counter.discount) > 0 ? ' بعد خصم ' + esc(money(offer.counter.discount)) + ' = ' + esc(money(Math.max(1, Number(offer.counter.price) - Number(offer.counter.discount)))) : ''}${offer.counter.points ? ' · ' + esc(offer.counter.points) + ' نقطة' : ''}${offer.counter.extraMode === 'customer' ? ' · العميل يختار كتابًا' : ''}${itemsLine(offer.counter.items) ? ' · ' + itemsLine(offer.counter.items) : ''}${offer.counter.note ? ' · ' + esc(offer.counter.note) : ''}</p>`
      : '';
    const controls = open ? `
      <div class="raf-bargain-respond">
        <label>السعر الجديد (ج.م)<input type="number" min="1" step="1" data-bargain-price="${esc(offer.id)}" value="${esc(Math.max(1, Math.round(offer.offerPrice + (offer.listPrice - offer.offerPrice) / 2)))}"></label>
        <label>خصم إضافي على السعر (ج.م)<input type="number" min="0" step="1" data-bargain-discount="${esc(offer.id)}" value="0"></label>
        <label>نقاط للعميل<input type="number" min="0" step="1" data-bargain-points="${esc(offer.id)}" value="${esc(offer.points || 0)}"></label>
        <label>كتاب إضافي<select data-bargain-extra="${esc(offer.id)}"><option value="">من غير كتاب إضافي</option><option value="__customer">العميل يختار الكتاب</option></select></label>
        <label class="full-span">كلام للعميل<textarea rows="2" maxlength="400" data-bargain-note="${esc(offer.id)}" placeholder="مثال: خليها 180 ومعاها فاصل كتاب"></textarea></label>
        <div class="raf-bargain-actions">
          <button type="button" class="primary" data-bargain-accept="${esc(offer.id)}">موافقة على سعره</button>
          <button type="button" data-bargain-counter="${esc(offer.id)}">ابعت عرض تاني</button>
          <button type="button" class="ghost" data-bargain-reject="${esc(offer.id)}">رفض</button>
        </div>
      </div>` : '';
    return `<article class="raf-bargain-card">
      <h4>${esc(offer.productTitle || 'كتاب')}</h4>
      ${tag(offer.status)}
      <p><b>${esc(offer.customerName || 'عميل')}</b> · ${esc(offer.phone || '')} · ${esc(when(offer.createdAt))}</p>
      <p>سعر المكتبة ${esc(money(offer.listPrice))} · عرض العميل <b>${esc(money(offer.offerPrice))}</b>${offer.points ? ' · ' + esc(offer.points) + ' نقطة' : ''}${offer.note ? '<br>' + esc(offer.note) : ''}</p>
      ${counter}${voucher}${controls}
    </article>`;
  }

  function render() {
    if (!list) return;
    const openCount = offers.filter(offer => offer.status === 'pending' || offer.status === 'countered').length;
    const countNode = card.querySelector('#rafBargainOpenCount');
    if (countNode) countNode.textContent = String(openCount);
    list.innerHTML = offers.length
      ? offers.map(row).join('')
      : '<div class="manage-empty">مفيش طلبات فصال لسه. العميل يفتح كارت «الفصال» من قسم خدمات المكتبة.</div>';
  }

  async function onClick(event) {
    const accept = event.target.closest('[data-bargain-accept]');
    const counter = event.target.closest('[data-bargain-counter]');
    const reject = event.target.closest('[data-bargain-reject]');
    if (!accept && !counter && !reject) return;
    const id = (accept || counter || reject).dataset[accept ? 'bargainAccept' : counter ? 'bargainCounter' : 'bargainReject'];
    const offer = offers.find(item => item.id === id);
    if (!offer) return;
    try {
      if (accept) {
        if (!window.confirm('موافقة على سعر العميل ' + money(offer.offerPrice) + '؟ هيتعمل كود خصم لمرة واحدة.')) return;
        setStatus('بنحفظ الموافقة...');
        await api('/offers/' + encodeURIComponent(id) + '/staff', { method: 'POST', body: { action: 'accept' } });
        setStatus('اتوافق على السعر، والعميل يقدر يضيفه للسلة.');
      } else if (reject) {
        if (!window.confirm('رفض طلب الفصال ده؟')) return;
        setStatus('بنحفظ الرفض...');
        await api('/offers/' + encodeURIComponent(id) + '/staff', { method: 'POST', body: { action: 'reject' } });
        setStatus('اترفض الطلب.');
      } else {
        const price = Number(card.querySelector('[data-bargain-price="' + CSS.escape(id) + '"]').value);
        const discount = Number(card.querySelector('[data-bargain-discount="' + CSS.escape(id) + '"]').value) || 0;
        const points = Number(card.querySelector('[data-bargain-points="' + CSS.escape(id) + '"]').value) || 0;
        const extra = card.querySelector('[data-bargain-extra="' + CSS.escape(id) + '"]').value;
        const note = card.querySelector('[data-bargain-note="' + CSS.escape(id) + '"]').value.trim();
        if (!(price > 0)) { setStatus('اكتب السعر الجديد في العرض التاني.'); return; }
        if (discount >= price) { setStatus('الخصم لازم يكون أقل من السعر.'); return; }
        setStatus('بنبعت العرض التاني...');
        await api('/offers/' + encodeURIComponent(id) + '/staff', { method: 'POST', body: { action: 'counter', price, discount, points, extraProductId: extra === '__customer' ? '' : extra, extraMode: extra === '__customer' ? 'customer' : 'admin', note } });
        setStatus('اتبعت العرض التاني للعميل.');
      }
      await load(true);
    } catch (error) {
      setStatus(error.message);
    }
  }

  function start() {
    if (!build()) return;
    const panel = document.getElementById('ordersPanel');
    if (panel && !panel.hidden) load();
    // Refresh when the owner opens the orders panel, and once a minute while it stays open.
    const observer = new MutationObserver(() => {
      if (!panel || panel.hidden) { if (timer) { clearInterval(timer); timer = null; } return; }
      load();
      if (!timer) timer = setInterval(() => { if (panel && !panel.hidden) load(); }, 60000);
    });
    if (panel) observer.observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    document.addEventListener('click', event => {
      const nav = event.target.closest('[data-panel="ordersPanel"]');
      if (nav) setTimeout(() => load(true), 300);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
