/* p179: service requests reach the server, so admin replies land in the customer's inbox.
   - Runs only for a signed-in customer (local customer session + server cookie).
   - Mirrors each unmirrored request once into a chat thread (kind=service, key service-<id>).
   - Never deletes the local request: if the server refuses, it stays local and retries later. */
(() => {
  'use strict';
  const REQUESTS = 'el3rab-v2-service-requests';
  const SESSION = 'el3rab-v2-customer-session';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d } catch (_) { return d } };
  const digits = v => String(v || '').replace(/\D/g, '');
  let busy = false;

  // The site stores the customer session as a plain account id, older builds as an object.
  function account() {
    const raw = localStorage.getItem(SESSION);
    if (!raw) return null;
    let s = null;
    try { s = JSON.parse(raw) } catch (_) { s = raw }
    let id = '', username = '', phone = '';
    if (typeof s === 'string') id = s;
    else if (s && typeof s === 'object') {
      id = s.id || s.accountId || s.customerId || '';
      username = s.username || ''; phone = s.phone || '';
    }
    if (!id && !username && !phone) return null;
    if ((!username || !phone) && id) {
      const list = read('el3rab-v2-customer-accounts', []);
      const acc = Array.isArray(list) ? list.find(a => a && (a.id === id || a.username === id)) : null;
      if (acc) { username = username || acc.username || ''; phone = phone || acc.phone || '' }
    }
    return { id: String(id || ''), username: String(username || ''), phone: digits(phone) };
  }
  function mine(req, acc) {
    if (!acc) return false;
    const ids = [req.accountId, req.customerId, req.username, req.details && req.details.ownerUsername, req.details && req.details.sellerUsername]
      .filter(Boolean).map(String);
    if (acc.id && ids.includes(acc.id)) return true;
    if (acc.username && ids.includes(acc.username)) return true;
    if (acc.phone && digits(req.phone) && digits(req.phone) === acc.phone) return true;
    return false;
  }
  // Other readers on this request (swap between two customers): their usernames become thread members.
  function counterparts(req, acc) {
    const out = new Set();
    const d = req.details || {};
    for (const [k, v] of Object.entries(d)) {
      if (/username$/i.test(k) && typeof v === 'string' && v.trim()) out.add(v.trim());
    }
    for (const k of ['ownerUsername', 'sellerUsername', 'buyerUsername']) {
      if (typeof req[k] === 'string' && req[k].trim()) out.add(req[k].trim());
    }
    out.delete(acc.username);
    return [...out].slice(0, 3);
  }
  // The sections the offer owner accepts: on the listing itself, or on the listing this
  // swap request points at when the reader is asking for someone else's book.
  function offerSections(req) {
    const own = req.details && req.details.swapSections;
    if (Array.isArray(own) && own.length) return own;
    const list = read(REQUESTS, []);
    const target = Array.isArray(list) ? list.find(row => row && String(row.id) === String(req.listingId || '')) : null;
    const fromListing = target && target.details && target.details.swapSections;
    return Array.isArray(fromListing) ? fromListing : [];
  }
  function summary(req) {
    const lines = [];
    const title = req.serviceName || req.serviceKey || 'طلب خدمة';
    lines.push('الخدمة: ' + title);
    if (req.status) lines.push('الحالة وقت الإرسال: ' + req.status);
    const d = req.details || {};
    for (const [k, v] of Object.entries(d)) {
      if (v == null || v === '' || typeof v === 'object') continue;
      lines.push(k + ': ' + String(v).slice(0, 160));
      if (lines.length > 12) break;
    }
    if (req.note) lines.push('ملاحظة: ' + String(req.note).slice(0, 200));
    return lines.join('\n').slice(0, 900);
  }
  async function mirror() {
    if (busy) return 0;
    const acc = account();
    if (!acc) return 0;
    const list = read(REQUESTS, []);
    if (!Array.isArray(list) || !list.length) return 0;
    const pending = list.filter(r => r && r.id && !r.serverThreadKey && r.serviceKey !== 'discount-bundle' && mine(r, acc));
    if (!pending.length) return 0;
    busy = true;
    let done = 0;
    try {
      for (const req of pending) {
        const key = 'service-' + String(req.id);
        const mates = counterparts(req, acc);
        // A swap offer is recorded on the server first: that is what lets the other reader join the thread.
        if (mates.length) {
          try {
            await fetch('/api/b/chat/offer', {
              method: 'POST', credentials: 'include',
              headers: { 'content-type': 'application/json', accept: 'application/json' },
              body: JSON.stringify({
                offerId: 'offer-' + String(req.id), counterpart: mates[0], threadKey: key,
                bookTitle: (req.details && (req.details.book || req.details.title || req.details.offered)) || '',
                wantedTitle: (req.details && (req.details.wanted || req.details.wantedBook || req.details.wantedTitle)) || '',
                note: (req.details && req.details.note) || req.note || '',
                sections: offerSections(req)
              })
            });
          } catch (_) {}
        }
        try {
          const r = await fetch('/api/b/chat/send', {
            method: 'POST', credentials: 'include',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({
              threadKey: key, kind: 'service',
              subject: (req.serviceName || req.serviceKey || 'طلب خدمة').slice(0, 120),
              ownerUsername: acc.username || '',
              members: counterparts(req, acc),
              senderName: acc.username || 'قارئ',
              body: summary(req)
            })
          });
          if (!r.ok) continue;
          const j = await r.json().catch(() => null);
          if (!j || !j.ok) continue;
          const det = req.details || {};
          if (det.saleMode === 'library' && Number(det.points) > 0) {
            try {
              await fetch('/api/b/chat/sale-offer', {
                method: 'POST', credentials: 'include',
                headers: { 'content-type': 'application/json', accept: 'application/json' },
                body: JSON.stringify({ threadKey: key, points: Number(det.points), note: det.title || '' })
              });
            } catch (_) {}
          }
          const fresh = read(REQUESTS, []);
          const i = fresh.findIndex(x => x && x.id === req.id);
          if (i >= 0) {
            fresh[i].serverThreadKey = key;
            fresh[i].serverMirroredAt = new Date().toISOString();
            try { localStorage.setItem(REQUESTS, JSON.stringify(fresh)) } catch (_) {}
          }
          done++;
        } catch (_) {}
      }
    } finally { busy = false }
    if (done) document.dispatchEvent(new CustomEvent('raf:service-requests-mirrored', { detail: { count: done } }));
    return done;
  }

  function boot() { mirror(); setInterval(mirror, 20000) }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.addEventListener('storage', e => { if (e.key === REQUESTS || e.key === SESSION) mirror() });
  window.RAF_SERVICE_THREADS = { mirror, pending: () => { const a = account(); return a ? read(REQUESTS, []).filter(r => r && r.id && !r.serverThreadKey && mine(r, a)).length : 0 } };
})();
