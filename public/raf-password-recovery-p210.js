/* 8.4 password recovery — server-side flow (preview build, p210).
   The old form only changed a password kept in this browser. This script intercepts the
   send-code button and the submit in the capture phase, so the legacy handler never runs,
   and talks to /api/auth/recover/request and /api/auth/recover/verify instead.
   The code is generated, stored and checked on the server, expires after 10 minutes and is
   limited to 5 wrong attempts. Nothing here writes a password anywhere on the device. */
(function () {
  'use strict';
  var SEND = '/api/auth/recover/request';
  var VERIFY = '/api/auth/recover/verify';
  var INTRO = 'أدخل اسم المستخدم أو البريد أو رقم الهاتف، اطلب رمز التحقق، وبعدين اكتب الرمز وكلمة المرور الجديدة. الرمز بيتولّد ويتحقق على السيرفر، وبينتهي بعد ١٠ دقايق، وبيتقفل بعد ٥ محاولات غلط.';

  function show(msg, kind) {
    // A native <dialog> paints above every z-index, so the message has to live inside it
    // while the auth dialog is open or the customer would never see it.
    var host = document.querySelector('dialog[open]') || document.body;
    var el = document.getElementById('rafP210Toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rafP210Toast';
      el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;z-index:99999;left:50%;transform:translateX(-50%);bottom:24px;max-width:min(92vw,520px);padding:12px 16px;border-radius:14px;font:15px/1.6 Cairo,system-ui,sans-serif;text-align:center;box-shadow:0 8px 28px rgba(0,0,0,.22);background:#fff9ee;color:#22302b;border:1px solid rgba(49,87,75,.25)';
    }
    if (el.parentNode !== host) host.appendChild(el);
    el.style.background = kind === 'bad' ? '#fdecec' : (kind === 'good' ? '#eaf6ef' : '#fff9ee');
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(show._t);
    show._t = setTimeout(function () { el.style.display = 'none'; }, 9000);
  }

  function form() { return document.getElementById('forgotPasswordForm'); }
  function val(name) {
    var f = form(); if (!f) return '';
    var el = f.querySelector('[name="' + name + '"]');
    return el ? String(el.value || '').trim() : '';
  }
  function busy(on) {
    var b = document.getElementById('forgotOtpSend');
    if (b) { b.disabled = !!on; b.style.opacity = on ? '.6' : ''; }
  }

  function message(err, data) {
    if (err === 'invalid_code') {
      var left = data && typeof data.attempts_left === 'number' ? data.attempts_left : null;
      return left === null ? 'الرمز غير صحيح. جرّب تاني.' : ('الرمز غير صحيح. فاضل ' + left + ' محاولة قبل ما الرمز يتقفل.');
    }
    if (err === 'code_expired') return 'الرمز انتهت صلاحيته. اطلب رمز جديد.';
    if (err === 'code_locked') return 'الرمز اتقفل بعد محاولات غلط. اطلب رمز جديد.';
    if (err === 'password_rules') return 'كلمة المرور الجديدة لازم ٨ أحرف على الأقل، ومتطابقة في الخانتين.';
    if (err === 'too_many_attempts') return 'محاولات كتير من نفس الجهاز. استنى شوية وجرّب تاني.';
    if (err === 'changed_retry') return 'حصل تعارض في الحفظ. جرّب تاني.';
    if (err === 'origin') return 'الطلب جاي من مصدر غير معروف. افتح الصفحة من الموقع وجرّب تاني.';
    return 'مش عارفين نكمل دلوقتي. جرّب تاني بعد شوية.';
  }

  function sendCode(ev) {
    if (ev) { ev.preventDefault(); ev.stopPropagation(); }
    setIntro();
    var identity = val('identity');
    if (!identity) { show('اكتب اسم المستخدم أو البريد أو رقم الهاتف الأول.', 'bad'); return; }
    busy(true);
    fetch(SEND, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ identity: identity })
    }).then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (d) {
        busy(false);
        if (!d || d.ok !== true) { show(message(d && d.error, d), 'bad'); return; }
        if (d.code) {
          show('رمز التحقق (وضع المعاينة): ' + d.code + ' · صالح ١٠ دقايق.', 'good');
          var f = form();
          var code = f && f.querySelector('[name="recoveryCode"]');
          if (code) { code.value = d.code; code.focus(); }
        } else {
          show('الطلب اتسجل. كلّم المتجر على واتساب +20 102 386 8086 وقولهم اسم الحساب، وهم هيقرو لك الرمز.', 'good');
        }
      })
      .catch(function () { busy(false); show('مش عارفين نوصل للسيرفر. جرّب تاني.', 'bad'); });
  }

  function submit(ev) {
    if (ev) { ev.preventDefault(); ev.stopPropagation(); }
    setIntro();
    var identity = val('identity'), code = val('recoveryCode');
    var password = val('password'), confirm = val('confirmPassword');
    if (!identity) { show('اكتب اسم المستخدم أو البريد أو رقم الهاتف.', 'bad'); return; }
    if (!/^[0-9]{6}$/.test(code)) { show('رمز التحقق ٦ أرقام.', 'bad'); return; }
    if (password.length < 8 || password !== confirm) { show(message('password_rules'), 'bad'); return; }
    fetch(VERIFY, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ identity: identity, code: code, newPassword: password, confirmPassword: confirm })
    }).then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (d) {
        if (!d || d.ok !== true) { show(message(d && d.error, d), 'bad'); return; }
        show('اتغيّرت كلمة المرور على السيرفر. سجّل دخولك بالكلمة الجديدة.', 'good');
        var f = form();
        if (f) { f.reset(); f.hidden = true; }
        var login = document.getElementById('loginForm');
        if (login) login.hidden = false;
      })
      .catch(function () { show('مش عارفين نوصل للسيرفر. جرّب تاني.', 'bad'); });
  }

  function setIntro() {
    var f = form();
    var intro = f && f.querySelector('p');
    if (intro && intro.textContent !== INTRO) intro.textContent = INTRO;
  }

  function relax() {
    // The old local flow required the e-mail and phone to match the copy saved in this browser.
    // The server flow identifies the account by the identity field alone, so those two stop
    // being required; otherwise the browser blocks the submit before any request is sent.
    var f = form();
    if (!f) return;
    ['email', 'phone'].forEach(function (n) {
      var el = f.querySelector('[name="' + n + '"]');
      if (el) { el.required = false; el.removeAttribute('required'); }
    });
  }

  function wire() {
    var f = form();
    if (!f) return;
    setIntro();
    relax();
    if (f.dataset.rafP210 === '1') return;
    f.dataset.rafP210 = '1';
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t && t.id === 'forgotOtpSend') sendCode(ev);
    }, true);
    document.addEventListener('submit', function (ev) {
      if (ev.target && ev.target.id === 'forgotPasswordForm') submit(ev);
    }, true);
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t && (t.id === 'forgotPasswordOpen' || (t.closest && t.closest('#forgotPasswordOpen')))) {
      setTimeout(setIntro, 0); setTimeout(setIntro, 300);
    }
  }, true);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
  setTimeout(wire, 800);
  setTimeout(wire, 2500);
  setTimeout(setIntro, 5000);
})();
