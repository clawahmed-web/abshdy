/* p193 (item 34): invite code at checkout.
   Shown only to a signed-in account that has no referrer yet and no confirmed order.
   The server validates the code and binds referred_by at that moment; the inviter's
   points are computed when the order is confirmed. Signup-time binding is unchanged. */
(function () {
  'use strict';
  var DIALOGS = ['checkoutDialog', 'checkoutDigitalDialog', 'checkoutMixedDialog'];
  var busy = false;
  function signedIn() { try { return !!localStorage.getItem('el3rab-v2-customer-session') } catch (_) { return false } }
  function status(box, text, ok) {
    var s = box.querySelector('[data-invite-status]');
    s.textContent = (ok ? '✓ ' : '✕ ') + text; s.style.fontWeight = '700';
  }
  function build() {
    var box = document.createElement('div');
    box.className = 'raf-checkout-invite full-span';
    box.setAttribute('data-raf-invite', '1');
    box.style.cssText = 'margin:10px 0;padding:10px 12px;border:1px dashed currentColor;border-radius:12px;display:grid;gap:6px';
    box.innerHTML = '<label style="display:grid;gap:6px">كود دعوة (اختياري)' +
      '<span style="display:flex;gap:8px"><input data-invite-input autocomplete="off" maxlength="24" placeholder="مثال: RAFXXXXXXX" style="flex:1;min-width:0">' +
      '<button type="button" data-invite-apply class="button button-soft">تطبيق</button></span></label>' +
      '<small data-invite-status aria-live="polite">لو صاحبك دعاك، اكتب كوده هنا. بيتقبل مرة واحدة قبل أول طلب مؤكد.</small>';
    var input = box.querySelector('[data-invite-input]');
    function apply() {
      if (busy) return;
      var code = input.value.trim();
      if (!code) { status(box, 'اكتب كود الدعوة الأول.', false); return }
      busy = true; status(box, 'بنراجع الكود…', true);
      fetch('/api/b/referral/bind', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: code }) })
        .then(function (r) { return r.json().catch(function () { return {} }) })
        .then(function (j) {
          busy = false;
          if (j && j.ok) { status(box, j.message || 'تم ربط كود الدعوة.', true); input.disabled = true; box.querySelector('[data-invite-apply]').disabled = true }
          else status(box, (j && j.message) || 'مقدرناش نراجع الكود دلوقتي. جرب تاني.', false);
        }).catch(function () { busy = false; status(box, 'مقدرناش نراجع الكود دلوقتي. جرب تاني.', false) });
    }
    box.querySelector('[data-invite-apply]').addEventListener('click', apply);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); apply() } });
    return box;
  }
  function place(dialog) {
    if (!dialog || !dialog.open || dialog.querySelector('[data-raf-invite]')) return;
    var form = dialog.querySelector('form'); if (!form || !signedIn()) return;
    fetch('/api/b/referral', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null })
      .then(function (j) {
        if (!j || !j.ok || !j.canBind || dialog.querySelector('[data-raf-invite]')) return;
        var submit = form.querySelector('button[type=submit]');
        var box = build();
        if (submit && submit.parentNode) submit.parentNode.insertBefore(box, submit); else form.appendChild(box);
      }).catch(function () {});
  }
  function scan() { DIALOGS.forEach(function (id) { place(document.getElementById(id)) }) }
  function boot() {
    DIALOGS.forEach(function (id) {
      var d = document.getElementById(id); if (!d) return;
      new MutationObserver(function () { place(d) }).observe(d, { attributes: true, attributeFilter: ['open'] });
      d.addEventListener('toggle', function () { place(d) });
    });
    setInterval(scan, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
