/* p186: library points offer on a used book — the reader asks, staff accepts / counters / rejects, the reader answers. */
(() => {
  'use strict';
  const LABEL = { open: 'عرض النقاط مفتوح', countered: 'المكتبة عرضت رقماً أقل', accepted: 'تم الاتفاق', rejected: 'مرفوض', cancelled: 'ملغي' };
  const COLOR = { open: '#275b78', countered: '#8a5a1f', accepted: '#1f6b45', rejected: '#8a3b2f', cancelled: '#6b5b4a' };
  let cache = {};

  function staff() {
    return !localStorage.getItem('el3rab-v2-customer-session') || /\/admin/.test(location.pathname);
  }
  async function get(threadKey, force) {
    if (!force && cache[threadKey]) return cache[threadKey];
    try {
      const r = await fetch('/api/b/chat/sale-offer?threadKey=' + encodeURIComponent(threadKey), { credentials: 'include', headers: { accept: 'application/json' } });
      if (!r.ok) return null;
      const j = await r.json();
      cache[threadKey] = (j && j.offer) || null;
      return cache[threadKey];
    } catch (_) { return null }
  }
  async function setStatus(threadKey, status, points) {
    try {
      await fetch('/api/b/chat/sale-offer-status', {
        method: 'POST', credentials: 'include',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ threadKey, status, points })
      });
    } catch (_) {}
    cache[threadKey] = null;
    const host = document.getElementById('rafTransactionInboxCustomer') || document.getElementById('rafTransactionInboxAdmin');
    const active = host && host.querySelector('[data-thread].is-active');
    if (host && active) window.RAF_SWAP_OFFER_BAR(host, active.dataset.thread);
  }
  function bar(offer, threadKey, isStaff) {
    const wrap = document.createElement('div');
    wrap.id = 'rafSaleOfferBar';
    wrap.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;border:1px solid #d9c9ae;border-radius:12px;padding:10px 12px;margin:0 0 10px;background:#f6f1e4;font:inherit';
    const t = document.createElement('strong');
    t.style.cssText = 'color:' + (COLOR[offer.status] || '#275b78') + ';font-size:14px';
    t.textContent = LABEL[offer.status] || 'عرض النقاط';
    wrap.append(t);
    const info = document.createElement('span');
    info.style.cssText = 'opacity:.85;font-size:13px';
    const asked = Number(offer.pointsAsked) || 0;
    const offered = Number(offer.pointsOffer) || 0;
    info.textContent = 'طلب القارئ: ' + asked + ' نقطة' + (offered ? ' · عرض المكتبة: ' + offered + ' نقطة' : '');
    wrap.append(info);
    const mk = (text, fn, bg) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = text;
      b.style.cssText = 'background:' + bg + ';color:#fff;border:0;border-radius:9px;padding:7px 14px;font:inherit;cursor:pointer;min-height:34px';
      b.onclick = fn;
      return b;
    };
    if (offer.status === 'open' && isStaff) {
      wrap.append(
        mk('قبول النقاط', () => setStatus(threadKey, 'accepted', asked), '#1f6b45'),
        mk('عرض أقل', () => {
          const v = window.prompt('اكتب عدد النقاط اللي المكتبة تعرضها', String(Math.max(1, Math.round(asked * 0.7))));
          const n = Number(v);
          if (n > 0) setStatus(threadKey, 'countered', n);
        }, '#8a5a1f'),
        mk('رفض', () => setStatus(threadKey, 'rejected', 0), '#8a3b2f')
      );
    }
    if (offer.status === 'open' && !isStaff) {
      wrap.append(mk('إلغاء الطلب', () => setStatus(threadKey, 'cancelled', 0), '#6b5b4a'));
    }
    if (offer.status === 'countered' && !isStaff) {
      wrap.append(
        mk('أوافق على ' + offered + ' نقطة', () => setStatus(threadKey, 'accepted', offered), '#1f6b45'),
        mk('أرفض', () => setStatus(threadKey, 'rejected', 0), '#8a3b2f')
      );
    }
    if (offer.status === 'countered' && isStaff) {
      wrap.append(mk('قبول طلب القارئ', () => setStatus(threadKey, 'accepted', asked), '#1f6b45'));
    }
    return wrap;
  }
  const prev = window.RAF_SWAP_OFFER_BAR;
  window.RAF_SWAP_OFFER_BAR = async function (host, threadKey) {
    if (prev) { try { await prev(host, threadKey) } catch (_) {} }
    if (!host || !threadKey) return;
    const old = document.getElementById('rafSaleOfferBar');
    const offer = await get(threadKey, false);
    if (!offer) { if (old) old.remove(); return }
    const next = bar(offer, threadKey, staff());
    if (old) old.replaceWith(next);
    else {
      const swap = document.getElementById('rafSwapOfferBar');
      const anchor = swap || host.querySelector('.raf-thread-chat header') || host.querySelector('.raf-thread-chat');
      if (anchor && anchor.after) anchor.after(next); else host.prepend(next);
    }
  };
})();
