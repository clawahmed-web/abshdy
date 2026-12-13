/* raf-p207-page-routes.js  (v p207a)
   Additive fixes, no bundle edits:
   1) ?page=genre-* and ?page=custom-genre-* open the catalog filtered by that section.
   2) ?page=bargain opens the bargaining service instead of falling back to the home page.
   3) Any unknown ?page= value is cleaned from the URL instead of silently showing home.
   4) The login dialog reads like an ordinary sign-in screen (no owner/universal-password hints).
*/
(function () {
  'use strict';
  var USERNAME_LABEL = 'اسم المستخدم أو البريد أو رقم الهاتف';
  var FORGOT_TEXT = 'أدخل بيانات الحساب المسجلة، ثم استخدم رمز التحقق المرسل لإكمال الاستعادة.';
  var SERVER_NOTE = 'تسجيل الدخول مرتبط بالخادم. استعادة كلمة المرور بالبريد قيد التجهيز.';
  var BAD = /Universal Password|كلمة المرور العامة|الباسورد العام|للمالك/;

  function sectionIds() {
    var out = {};
    var nodes = document.querySelectorAll('main [data-section]');
    for (var i = 0; i < nodes.length; i++) out[nodes[i].id] = true;
    return out;
  }

  function isSectionPage(id) {
    return /^genre-/.test(id) || /^custom-genre-/.test(id);
  }

  function routeToSection(id, replace) {
    if (!window.RAF_NAVIGATE) return false;
    try {
      window.RAF_NAVIGATE('catalog', { sectionId: id, replace: replace !== false });
      return true;
    } catch (e) { return false; }
  }

  function openBargain(replace) {
    var dlg = document.getElementById('rafBargainDialog');
    if (dlg && typeof dlg.showModal === 'function') {
      try { dlg.showModal(); } catch (e) {}
      return true;
    }
    if (window.RAF_NAVIGATE) {
      try { window.RAF_NAVIGATE('services', { replace: replace !== false }); return true; } catch (e) {}
    }
    return false;
  }

  var WANT = null;
  function handleCurrentUrl(replace) {
    var url = new URL(location.href);
    var page = WANT || url.searchParams.get('page');
    if (!page) return true;
    if (isSectionPage(page)) {
      routeToSection(page, replace);
      var applied = new URL(location.href).searchParams.get('section') === page;
      var cards = document.querySelectorAll('main .book-card').length;
      var done = applied && cards > 0;
      if (done) WANT = null;
      return done;
    }
    if (page === 'bargain') { return openBargain(replace); }
    if (page === 'home' || page === 'top' || page === 'book') return true;
    var known = sectionIds();
    if (!known[page]) {
      url.searchParams.delete('page');
      try { history.replaceState(history.state, '', url.pathname + url.search + url.hash); } catch (e) {}
    }
    return true;
  }

  function cleanAuthDialog() {
    var d = document.getElementById('authDialog');
    if (!d) return;
    var login = d.querySelector('#loginForm');
    if (login) {
      var hint = login.querySelector('p.form-note');
      if (hint && BAD.test(hint.textContent || '')) hint.parentNode.removeChild(hint);
      var user = login.querySelector('input[name="username"]');
      if (user && user.parentElement) {
        var first = user.parentElement.firstChild;
        if (first && first.nodeType === 3 && first.textContent !== USERNAME_LABEL) first.textContent = USERNAME_LABEL;
      }
    }
    var forgot = d.querySelector('#forgotPasswordForm');
    var intro = forgot && forgot.querySelector('p');
    if (intro && intro.textContent !== FORGOT_TEXT) intro.textContent = FORGOT_TEXT;
    var notes = d.querySelectorAll('p.form-note');
    for (var i = 0; i < notes.length; i++) {
      if (BAD.test(notes[i].textContent || '')) notes[i].textContent = SERVER_NOTE;
    }
  }

  function watchAuthDialog() {
    var d = document.getElementById('authDialog');
    if (!d || d.__p207) return;
    d.__p207 = true;
    try {
      new MutationObserver(cleanAuthDialog).observe(d, { childList: true, subtree: true, characterData: true });
    } catch (e) {}
  }

  function boot() {
    try { WANT = new URL(location.href).searchParams.get('page') || null; } catch (e) { WANT = null; }
    var tries = 0;
    (function attempt() {
      tries++;
      if (!window.RAF_NAVIGATE && tries <= 20) { setTimeout(attempt, 150); return; }
      var done = false;
      try { done = handleCurrentUrl(true); } catch (e) {}
      cleanAuthDialog();
      watchAuthDialog();
      if (!done && tries <= 24) { setTimeout(attempt, 400); }
    })();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  } else {
    setTimeout(boot, 0);
  }
  window.addEventListener('load', function () { setTimeout(function () { handleCurrentUrl(true); cleanAuthDialog(); }, 0); });
  window.addEventListener('popstate', function () { setTimeout(function () { handleCurrentUrl(false); }, 0); });

  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href*="page="]') : null;
    if (!a) return;
    var u;
    try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return; }
    var page = u.searchParams.get('page');
    if (!page) return;
    if (isSectionPage(page)) {
      ev.preventDefault(); ev.stopPropagation();
      routeToSection(page, false);
    } else if (page === 'bargain') {
      ev.preventDefault(); ev.stopPropagation();
      openBargain(false);
    }
  }, true);

  document.addEventListener('click', function (ev) {
    if (ev.target && ev.target.closest && ev.target.closest('#authDialog, [data-open-auth], #loginButton, #accountLoginBtn')) {
      setTimeout(cleanAuthDialog, 0); setTimeout(cleanAuthDialog, 120);
    }
  }, true);
})();
