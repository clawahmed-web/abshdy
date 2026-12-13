/* p184: swap offer status bar inside the thread — accept / reject / cancel, state shown to both sides and staff. */
(() => {
  'use strict';
  const LABEL = { open: 'العرض مفتوح', accepted: 'العرض مقبول', rejected: 'العرض مرفوض', cancelled: 'العرض ملغي' };
  const COLOR = { open: '#275b78', accepted: '#1f6b45', rejected: '#8a3b2f', cancelled: '#6b5b4a' };
  let cache = { at: 0, list: [] };
  let busy = false;

  function me() {
    return localStorage.getItem('el3rab-v2-customer-session') || '';
  }
  async function offers(force) {
    if (!force && Date.now() - cache.at < 8000) return cache.list;
    try {
      const r = await fetch('/api/b/chat/offers', { credentials: 'include', headers: { accept: 'application/json' } });
      if (!r.ok) return cache.list;
      const j = await r.json();
      cache = { at: Date.now(), list: (j && j.offers) || [] };
      return cache.list;
    } catch (_) { return cache.list }
  }
  async function setStatus(id, status) {
    if (busy) return;
    busy = true;
    try {
      await fetch('/api/b/chat/offer-status', {
        method: 'POST', credentials: 'include',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ offerId: id, status })
      });
      await offers(true);
    } catch (_) {}
    busy = false;
    document.dispatchEvent(new CustomEvent('raf:swap-offer-changed'));
  }
  function bar(offer, who, staff) {
    const wrap = document.createElement('div');
    wrap.id = 'rafSwapOfferBar';
    wrap.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;border:1px solid #d9c9ae;border-radius:12px;padding:10px 12px;margin:0 0 10px;background:#fbf5e9;font:inherit';
    const title = document.createElement('strong');
    title.style.cssText = 'color:' + (COLOR[offer.status] || '#275b78') + ';font-size:14px';
    title.textContent = LABEL[offer.status] || 'العرض';
    wrap.append(title);
    const info = document.createElement('span');
    info.style.cssText = 'opacity:.8;font-size:13px';
    info.textContent = [offer.bookTitle, offer.wantedTitle ? 'مقابل: ' + offer.wantedTitle : ''].filter(Boolean).join(' · ');
    if (info.textContent) wrap.append(info);
    // p190: the sections the offer owner accepts swapping from, shown to both sides and staff.
    const sections = Array.isArray(offer.sections) ? offer.sections : [];
    const sectionsLine = document.createElement('span');
    sectionsLine.style.cssText = 'flex:1 1 100%;font-size:13px;color:#5a4632';
    sectionsLine.textContent = sections.length
      ? 'يقبل التبديل من أقسام: ' + sections.join('، ')
      : 'لم يحدد أقسامًا للتبديل — أي قسم مقبول.';
    wrap.append(sectionsLine);
    const canOther = staff || who === offer.counterpart;
    const canOwner = staff || who === offer.owner;
    const mk = (text, status, bg) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = text;
      b.style.cssText = 'background:' + bg + ';color:#fff;border:0;border-radius:9px;padding:7px 14px;font:inherit;cursor:pointer;min-height:34px';
      b.onclick = () => setStatus(offer.id, status);
      return b;
    };
    if (offer.status === 'open') {
      if (canOther) { wrap.append(mk('قبول العرض', 'accepted', '#1f6b45'), mk('رفض', 'rejected', '#8a3b2f')); }
      if (canOwner) wrap.append(mk('إلغاء العرض', 'cancelled', '#6b5b4a'));
    }
    return wrap;
  }
  window.RAF_SWAP_OFFER_BAR = async function (host, threadKey) {
    if (!host || !threadKey) return;
    const old = document.getElementById('rafSwapOfferBar');
    const list = await offers(false);
    const offer = list.find(o => o.threadKey === threadKey);
    if (!offer) { if (old) old.remove(); return }
    const who = me();
    const staff = !who;
    const next = bar(offer, who, staff);
    if (old) old.replaceWith(next);
    else {
      const head = host.querySelector('.raf-thread-chat header') || host.querySelector('.raf-thread-chat');
      if (head) head.after(next); else host.prepend(next);
    }
  };
  document.addEventListener('raf:swap-offer-changed', () => {
    const host = document.getElementById('rafTransactionInboxCustomer') || document.getElementById('rafTransactionInboxAdmin');
    const active = host && host.querySelector('[data-thread].is-active');
    if (host && active) window.RAF_SWAP_OFFER_BAR(host, active.dataset.thread);
  });
})();
