/* p188: invite a friend (item 34).
   - captures ?ref=CODE on any page and keeps it for the signup form
   - shows the reader's own code, share link and invitees inside the account page
   Terms (percent / minimum order / max qualifying orders) come from admin settings only. */
(() => {
  'use strict';
  const CODE_KEY = 'el3rab-v2-referral-code';
  const AT_KEY = 'el3rab-v2-referral-at';
  const KEEP_MS = 60 * 24 * 3600 * 1000;
  let data = null, loading = false, lastTry = 0;

  // ---- 1. capture ?ref= (signup only; an existing account is never re-bound) ----
  try {
    const ref = new URLSearchParams(location.search).get('ref') || '';
    if (/^[A-Za-z0-9]{4,20}$/.test(ref)) {
      localStorage.setItem(CODE_KEY, ref.toUpperCase());
      localStorage.setItem(AT_KEY, String(Date.now()));
    } else {
      const at = Number(localStorage.getItem(AT_KEY) || 0);
      if (at && Date.now() - at > KEEP_MS) { localStorage.removeItem(CODE_KEY); localStorage.removeItem(AT_KEY); }
    }
  } catch (_) {}

  function loggedIn() {
    try { return Boolean(localStorage.getItem('el3rab-v2-customer-session')); } catch (_) { return false; }
  }
  function money(n) { return Number(n || 0).toLocaleString('en-US'); }

  async function load() {
    if (loading || Date.now() - lastTry < 4000) return;
    loading = true; lastTry = Date.now();
    try {
      const r = await fetch('/api/b/referral', { credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } });
      if (r.ok) { const j = await r.json(); if (j && j.ok) data = j; }
    } catch (_) {}
    loading = false;
    render();
  }

  function terms(s) {
    const parts = [];
    if (s && s.percent > 0) parts.push('نسبة ' + s.percent + '% من قيمة الطلب');
    if (s && s.minOrderTotal > 0) parts.push('الحد الأدنى للطلب المؤهل ' + money(s.minOrderTotal) + ' ج.م');
    if (s && s.maxOrders > 0) parts.push('أول ' + s.maxOrders + ' عملية لكل صديق');
    return parts;
  }

  function card() {
    const wrap = document.createElement('div');
    wrap.id = 'rafReferralSection';
    wrap.className = 'account-subsection';
    wrap.style.cssText = 'border:1px solid rgba(127,127,127,.38);border-radius:14px;padding:14px 16px;margin:14px 0;background:rgba(127,127,127,.12);color:inherit';
    const h = document.createElement('h3');
    h.textContent = 'ادعُ أصدقاءك';
    h.style.cssText = 'margin:0 0 6px';
    wrap.append(h);

    const s = data.settings || {};
    const p = document.createElement('p');
    p.style.cssText = 'margin:0 0 10px;font-size:.92em;opacity:.85';
    if (!s.enabled) {
      p.textContent = 'البرنامج متوقف حاليًا. تقدر تشارك كودك، والنقاط بتتحسب لما الإدارة تشغّله.';
    } else {
      const t = terms(s);
      p.textContent = t.length ? 'صاحبك يسجّل بكودك، وأول ما أول عملية مؤهلة له تتأكد بتاخد: ' + t.join(' · ') + ' — النقاط بتضاف لرصيدك تلقائيًا.' : 'البرنامج مفعّل، وشروط النقاط بتتحدد من الإدارة.';
    }
    wrap.append(p);

    const codeRow = document.createElement('div');
    codeRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px';
    const code = document.createElement('code');
    code.textContent = data.code || '—';
    code.style.cssText = 'background:rgba(127,127,127,.20);border:1px dashed rgba(127,127,127,.55);border-radius:10px;padding:8px 14px;font-size:1.15em;letter-spacing:.08em;direction:ltr;color:inherit';
    codeRow.append(code);
    const link = data.link || (location.origin + '/?ref=' + (data.code || ''));
    const mkBtn = (label, fn, bg) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      b.style.cssText = 'background:' + bg + ';color:#fff;border:0;border-radius:9px;padding:8px 14px;font:inherit;cursor:pointer;min-height:34px';
      b.onclick = fn;
      return b;
    };
    codeRow.append(
      mkBtn('انسخ اللينك', async () => {
        try { await navigator.clipboard.writeText(link); }
        catch (_) {
          const t = document.createElement('textarea'); t.value = link; document.body.append(t); t.select();
          try { document.execCommand('copy'); } catch (__) {} t.remove();
        }
        const old = codeRow.querySelector('.raf-ref-copied');
        if (old) old.remove();
        const ok = document.createElement('span');
        ok.className = 'raf-ref-copied'; ok.textContent = 'اتنسخ'; ok.style.cssText = 'font-size:.85em;color:#1f6b45';
        codeRow.append(ok);
      }, '#275b78'),
      mkBtn('شارك على واتساب', () => {
        const msg = 'اقرأ على الرف معايا 📚 سجّل من اللينك ده: ' + link;
        window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener');
      }, '#1f6b45')
    );
    wrap.append(codeRow);

    const linkLine = document.createElement('p');
    linkLine.style.cssText = 'margin:0 0 10px;font-size:.85em;opacity:.75;direction:ltr;text-align:left;word-break:break-all';
    linkLine.textContent = link;
    wrap.append(linkLine);

    const invites = data.invites || [];
    const listTitle = document.createElement('strong');
    listTitle.textContent = 'اللي سجّلوا بكودك (' + invites.length + ')';
    listTitle.style.cssText = 'display:block;margin:6px 0';
    wrap.append(listTitle);
    if (!invites.length) {
      const empty = document.createElement('p');
      empty.className = 'manage-empty';
      empty.textContent = 'لسه محدش سجّل بكودك. ابعت اللينك لحد بيحب القراءة.';
      wrap.append(empty);
    } else {
      const ul = document.createElement('ul');
      ul.style.cssText = 'list-style:none;padding:0;margin:0;display:grid;gap:6px';
      invites.forEach(inv => {
        const li = document.createElement('li');
        li.style.cssText = 'display:flex;justify-content:space-between;gap:10px;background:rgba(127,127,127,.10);border:1px solid rgba(127,127,127,.28);border-radius:10px;padding:8px 12px;font-size:.9em';
        const who = document.createElement('span');
        who.textContent = inv.name;
        const st = document.createElement('span');
        st.style.cssText = 'opacity:.85';
        st.textContent = inv.qualified > 0 ? (inv.points + ' نقطة من ' + inv.qualified + ' عملية') : 'مسجّل — لسه مفيش عملية مؤهلة';
        li.append(who, st);
        ul.append(li);
      });
      wrap.append(ul);
    }
    return wrap;
  }

  function render() {
    const host = document.getElementById('account');
    if (!host || host.hidden) return;
    if (!data) { if (loggedIn()) load(); return; }
    if (document.getElementById('rafReferralSection')) return;
    const anchor = document.getElementById('accountSummary') || document.getElementById('readerProfileSummary');
    const node = card();
    if (anchor) anchor.insertAdjacentElement('afterend', node);
    else host.append(node);
  }

  document.addEventListener('raf:customer-session-changed', () => { data = null; lastTry = 0; load(); });
  setInterval(() => { if (loggedIn() && !data) load(); else render(); }, 2000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(render, 800));
  else setTimeout(render, 800);
})();
