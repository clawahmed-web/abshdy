/* Patch 203 — بند 29: كروت الأسئلة الشائعة صغيرة ورأسية جنب بعضها،
   بتظهر 6 كروت وبتزيد 6 مع السكرول لما الأسئلة تكتر،
   والخط والشكل (مقاس الخط، الاستدارة، الارتفاع، عدد الأعمدة، المسافة) من الإدارة. */
(function () {
  'use strict';
  var PAGE = 6;
  var DEFAULTS = { fontFamily: '', fontSize: 13, radius: 14, cardHeight: 165, columns: 3, gap: 12 };

  function styleSettings() {
    try {
      var raw = localStorage.getItem('el3rab-v2-site-data');
      if (!raw) return DEFAULTS;
      var site = JSON.parse(raw);
      var s = (site && site.settings && site.settings.faqStyle) || {};
      return {
        fontFamily: typeof s.fontFamily === 'string' ? s.fontFamily : DEFAULTS.fontFamily,
        fontSize: Number(s.fontSize) || DEFAULTS.fontSize,
        radius: Number.isFinite(Number(s.radius)) ? Number(s.radius) : DEFAULTS.radius,
        cardHeight: Number(s.cardHeight) || DEFAULTS.cardHeight,
        columns: Number(s.columns) || DEFAULTS.columns,
        gap: Number.isFinite(Number(s.gap)) ? Number(s.gap) : DEFAULTS.gap
      };
    } catch (_) { return DEFAULTS; }
  }

  function applyStyle(host) {
    if (!host) return;
    var s = styleSettings();
    host.style.setProperty('--faq-font', s.fontFamily ? '"' + s.fontFamily + '", var(--body-font, sans-serif)' : 'var(--body-font, sans-serif)');
    host.style.setProperty('--faq-size', s.fontSize + 'px');
    host.style.setProperty('--faq-radius', s.radius + 'px');
    host.style.setProperty('--faq-height', s.cardHeight + 'px');
    host.style.setProperty('--faq-cols', String(s.columns));
    host.style.setProperty('--faq-gap', s.gap + 'px');
  }

  function cards(host) {
    return Array.prototype.slice.call(host.querySelectorAll('.raf-faq-card'));
  }

  function paginate(host) {
    var all = cards(host);
    if (!all.length) return;
    var shown = Number(host.dataset.rafFaqShown) || PAGE;
    all.forEach(function (card, index) {
      card.hidden = index >= shown;
      card.classList.toggle('raf-faq-lazy-hidden', index >= shown);
    });
    var more = host.querySelector('.raf-faq-more');
    if (all.length > shown) {
      if (!more) {
        more = document.createElement('button');
        more.type = 'button';
        more.className = 'raf-faq-more';
        more.textContent = 'اعرض أسئلة أكتر';
        more.addEventListener('click', function () {
          host.dataset.rafFaqShown = String((Number(host.dataset.rafFaqShown) || PAGE) + PAGE);
          paginate(host);
        });
        host.parentNode.insertBefore(more, host.nextSibling);
      }
      more.hidden = false;
      more.textContent = 'اعرض أسئلة أكتر (' + (all.length - shown) + ')';
    } else if (more) {
      more.hidden = true;
    }
    var sentinel = document.querySelector('.raf-faq-sentinel');
    if (all.length > shown && !sentinel) {
      sentinel = document.createElement('div');
      sentinel.className = 'raf-faq-sentinel';
      sentinel.setAttribute('aria-hidden', 'true');
      host.parentNode.insertBefore(sentinel, host.nextSibling);
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            host.dataset.rafFaqShown = String((Number(host.dataset.rafFaqShown) || PAGE) + PAGE);
            paginate(host);
          });
        }, { rootMargin: '160px' });
        io.observe(sentinel);
      }
    }
  }

  function refresh() {
    var host = document.getElementById('faqList');
    if (!host) return;
    applyStyle(host);
    paginate(host);
  }

  function boot() {
    refresh();
    var host = document.getElementById('faqList');
    if (host && 'MutationObserver' in window && !host.dataset.rafFaq203) {
      host.dataset.rafFaq203 = '1';
      new MutationObserver(function () { applyStyle(host); paginate(host); }).observe(host, { childList: true });
    }
    document.addEventListener('raf:settings-saved', refresh);
    window.addEventListener('storage', function (e) { if (!e || e.key === 'el3rab-v2-site-data') refresh(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
  window.RAF_FAQ_P203 = { refresh: refresh };
})();
