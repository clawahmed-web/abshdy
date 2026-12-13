/* p190: admin screen for every swap offer — offered book, wanted book, the sections the
   owner accepts swapping from, both parties, state, and the offer's own conversation for
   reading and supervision.
   p191: conversations are grouped by the request they belong to (order / service request),
   with search by order number, request number or username to reach the conversation. */
(() => {
  'use strict';
  const host = document.getElementById('rafAdminSwaps');
  if (!host) return;
  const STATE = { open: 'العرض مفتوح', accepted: 'مقبول', rejected: 'مرفوض', cancelled: 'ملغي' };
  let offers = [];
  let threads = [];
  let activeKey = '';
  let query = '';
  let timer = 0;

  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const when = v => (v ? new Date(v).toLocaleString('ar-EG-u-nu-latn') : '—');
  const read = key => { try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : [] } catch (_) { return [] } };
  async function json(url, options) {
    try {
      const r = await fetch(url, Object.assign({ credentials: 'include', headers: { accept: 'application/json' } }, options || {}));
      if (!r.ok) return null;
      return await r.json();
    } catch (_) { return null }
  }
  // Which request a thread belongs to, so every conversation is tied to its order or service request.
  function requestOf(key) {
    const info = requestOf0(key);
    const t = threads.find(x => x && x.key === key);
    if (t && t.ownerUsername && (!info.username || info.kind === 'order' || /^reader-/.test(info.username))) info.username = t.ownerUsername;
    return info;
  }
  function requestOf0(key) {
    const requests = read('el3rab-v2-service-requests');
    const orders = read('el3rab-v2-orders');
    const raw = String(key || '');
    const id = raw.replace(/^service-/, '').replace(/^request:/, '');
    const request = requests.find(r => r && (String(r.id) === id || String(r.id) === raw || String(r.trackingCode || '') === id));
    if (request) {
      return {
        kind: 'service',
        number: request.trackingCode || request.id,
        label: request.type || request.serviceName || request.serviceKey || 'طلب خدمة',
        status: request.status || 'جديد',
        party: request.customer || request.name || request.username || '',
        username: request.username || request.accountUsername || (request.details && request.details.ownerUsername) || '',
        record: request
      };
    }
    const orderId = raw.replace(/^order[:|-]/, '');
    const order = orders.find(o => o && (String(o.number) === orderId || String(o.id) === orderId));
    if (order) {
      return {
        kind: 'order',
        number: order.number || order.id,
        label: order.kind === 'borrow' ? 'استعارة' : 'طلب',
        status: order.status || '',
        party: order.customer || order.name || '',
        username: order.accountUsername || order.accountId || '',
        record: order
      };
    }
    return { kind: 'other', number: id || raw, label: 'محادثة', status: '', party: '', username: '', record: null };
  }
  function haystack(key, info, thread) {
    return [key, info.number, info.label, info.status, info.party, info.username, thread && thread.subject, thread && thread.kind]
      .filter(Boolean).join(' ').toLowerCase();
  }
  function matches(text) { return !query || String(text || '').toLowerCase().includes(query) }

  async function load() {
    const [offersRes, threadsRes] = await Promise.all([json('/api/b/chat/offers'), json('/api/b/chat/threads')]);
    offers = (offersRes && offersRes.ok && Array.isArray(offersRes.offers)) ? offersRes.offers : [];
    threads = (threadsRes && threadsRes.ok && Array.isArray(threadsRes.threads)) ? threadsRes.threads : [];
    render();
  }
  function offerCard(offer) {
    const sections = Array.isArray(offer.sections) ? offer.sections : [];
    const info = requestOf(offer.threadKey);
    return '<article class="admin-card" style="margin:0 0 12px">' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">' +
      '<strong style="font-size:15px">' + esc(offer.bookTitle || 'كتاب معروض') + '</strong>' +
      '<span style="opacity:.75">مقابل: ' + esc(offer.wantedTitle || 'مفتوح للاقتراح') + '</span>' +
      '<span style="background:' + (offer.status === 'open' ? '#275b78' : offer.status === 'accepted' ? '#1f6b45' : '#8a3b2f') + ';color:#fff;border-radius:8px;padding:3px 10px;font-size:12px">' + esc(STATE[offer.status] || offer.status) + '</span>' +
      '</div>' +
      '<p style="margin:8px 0 4px">الأقسام المقبولة: <b>' + esc(sections.length ? sections.join('، ') : 'أي قسم') + '</b></p>' +
      '<p style="margin:4px 0;opacity:.8">الطرفان: ' + esc(offer.owner || '—') + ' ↔ ' + esc(offer.counterpart || '—') + '</p>' +
      '<p style="margin:4px 0;opacity:.7;font-size:12.5px">الطلب المرتبط: ' + esc(info.label) + ' · ' + esc(info.number) + (info.status ? ' · ' + esc(info.status) : '') + '</p>' +
      '<p style="margin:4px 0;opacity:.55;font-size:12px">آخر تحديث: ' + esc(when(offer.updatedAt)) + '</p>' +
      '<button type="button" class="button button-soft" data-open-swap="' + esc(offer.threadKey || '') + '">افتح المحادثة</button>' +
      '</article>';
  }
  function threadRow(thread) {
    const info = requestOf(thread.key);
    return '<article class="admin-card" style="margin:0 0 10px">' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<strong>' + esc(info.label) + ' · ' + esc(info.number) + '</strong>' +
      (info.status ? '<span style="opacity:.75;font-size:12.5px">' + esc(info.status) + '</span>' : '') +
      (info.username ? '<span style="opacity:.6;font-size:12.5px">@' + esc(info.username) + '</span>' : '') +
      '</div>' +
      '<p style="margin:4px 0;opacity:.65;font-size:12px">' + esc(thread.subject || 'محادثة') + ' · آخر تحديث ' + esc(when(thread.updatedAt)) + '</p>' +
      '<button type="button" class="button button-soft" data-open-swap="' + esc(thread.key) + '">افتح المحادثة</button>' +
      '</article>';
  }
  function render() {
    const offerRows = offers.slice()
      .filter(o => { const info = requestOf(o.threadKey); return matches(haystack(o.threadKey, info, null) + ' ' + (o.bookTitle || '') + ' ' + (o.wantedTitle || '') + ' ' + (o.owner || '') + ' ' + (o.counterpart || '')) })
      .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    const threadRows = threads.slice()
      .filter(t => { const info = requestOf(t.key); return matches(haystack(t.key, info, t)) })
      .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    host.innerHTML = '<div class="admin-card"><div class="admin-card-title"><div><span class="eyebrow"><i></i> المقايضة</span>' +
      '<h2>عروض المقايضة والمحادثات</h2><p>' + offers.length + ' عرض · ' + threads.length + ' محادثة على السيرفر. كل محادثة مربوطة بطلبها (رقم الأوردر أو طلب الخدمة).</p></div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<input id="rafSwapsSearch" type="search" value="' + esc(query) + '" placeholder="ابحث برقم الأوردر أو رقم الطلب أو اسم المستخدم" style="flex:1 1 260px;padding:9px 11px;border-radius:9px;border:1px solid #cbb894">' +
      '<button type="button" class="button button-soft" id="rafSwapsRefresh">تحديث</button></div>' +
      '<h3 style="margin:16px 0 8px">عروض المقايضة</h3>' +
      '<div id="rafSwapsList">' + (offerRows.length ? offerRows.map(offerCard).join('') : '<p class="manage-empty">لا توجد عروض مطابقة.</p>') + '</div>' +
      '<h3 style="margin:16px 0 8px">المحادثات حسب الطلب</h3>' +
      '<div id="rafSwapsThreads">' + (threadRows.length ? threadRows.map(threadRow).join('') : '<p class="manage-empty">لا توجد محادثات مطابقة.</p>') + '</div>' +
      '<div id="rafSwapsThread" hidden style="margin-top:16px"></div></div>';
    const refresh = host.querySelector('#rafSwapsRefresh');
    if (refresh) refresh.addEventListener('click', load);
    const search = host.querySelector('#rafSwapsSearch');
    if (search) search.addEventListener('input', event => {
      query = String(event.target.value || '').trim().toLowerCase();
      const caret = event.target.selectionStart;
      render();
      const next = host.querySelector('#rafSwapsSearch');
      if (next) { next.focus(); try { next.setSelectionRange(caret, caret) } catch (_) {} }
    });
    if (activeKey) openThread(activeKey);
  }
  async function openThread(key) {
    activeKey = key;
    const box = host.querySelector('#rafSwapsThread');
    if (!box || !key) return;
    const info = requestOf(key);
    box.hidden = false;
    box.innerHTML = '<p>جاري تحميل المحادثة…</p>';
    const j = await json('/api/b/chat/thread?key=' + encodeURIComponent(key));
    if (!j || !j.ok) { box.innerHTML = '<p class="manage-empty">تعذر تحميل المحادثة.</p>'; return }
    const messages = Array.isArray(j.messages) ? j.messages : [];
    box.innerHTML = '<div style="border:1px solid #d9c9ae;border-radius:12px;padding:12px;background:#fbf5e9">' +
      '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<strong>' + esc(info.label) + ' · ' + esc(info.number) + (info.username ? ' · @' + esc(info.username) : '') + '</strong>' +
      '<button type="button" class="button button-soft" data-close-swap>إغلاق</button></div>' +
      '<div style="max-height:280px;overflow:auto;margin:10px 0;display:grid;gap:8px">' +
      (messages.length ? messages.map(m => '<div style="background:' + (m.role === 'admin' ? '#e8f0f5' : '#fff') + ';border-radius:10px;padding:8px 10px">' +
        '<b>' + esc(m.senderName || (m.role === 'admin' ? 'الإدارة' : 'قارئ')) + '</b> <small style="opacity:.6">' + esc(when(m.createdAt)) + '</small>' +
        '<p style="margin:4px 0;white-space:pre-wrap" dir="auto">' + esc(m.body) + '</p></div>').join('') : '<p class="manage-empty">لا توجد رسائل في المحادثة.</p>') +
      '</div>' +
      '<form id="rafSwapsReply" style="display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap">' +
      '<textarea name="body" rows="2" maxlength="1000" required placeholder="رسالة إشراف للطرفين" style="flex:1 1 240px"></textarea>' +
      '<button type="submit" class="button">إرسال</button>' +
      '<p id="rafSwapsReplyNote" role="status" style="flex:1 1 100%;margin:0;font-size:12px;opacity:.75"></p></form></div>';
    const close = box.querySelector('[data-close-swap]');
    if (close) close.addEventListener('click', () => { activeKey = ''; box.hidden = true; box.innerHTML = '' });
    const form = box.querySelector('#rafSwapsReply');
    if (form) form.addEventListener('submit', async event => {
      event.preventDefault();
      const body = String(new FormData(form).get('body') || '').trim();
      const note = box.querySelector('#rafSwapsReplyNote');
      if (!body) return;
      const r = await json('/api/b/chat/send', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ threadKey: key, body, kind: info.kind === 'order' ? 'borrow' : 'swap', subject: info.label })
      });
      if (r && r.ok) { form.reset(); note.textContent = 'اترسلت الرسالة للطرفين.'; openThread(key); load(); }
      else note.textContent = 'تعذر إرسال الرسالة.';
    });
  }
  host.addEventListener('click', event => {
    const open = event.target.closest('[data-open-swap]');
    if (!open) return;
    const key = open.dataset.openSwap;
    const box = host.querySelector('#rafSwapsThread');
    if (!key) { box.hidden = false; box.innerHTML = '<p class="manage-empty">المحادثة مش موجودة على السيرفر.</p>'; return }
    openThread(key);
  });
  function boot() {
    load();
    clearInterval(timer);
    timer = setInterval(() => { if (host.offsetParent && !activeKey) load(); }, 25000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.RAF_ADMIN_SWAPS = { reload: load };
})();
