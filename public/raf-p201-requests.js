/* Patch 201: request/availability layer.
 * 20) The whole library-service card is clickable and opens the same in-page dialog as its button.
 * 32) A bell on every sold-out book card in the home page and the sections: "أبلغني حين يتوفر".
 * 15) In "حسب مزاجك", a sold-out or outside-the-library suggestion gets "اطلب هذا الكتاب".
 * Sends one small request to the existing /api/b/req inbox. No accounts, no prices, no payments.
 */
(function () {
  'use strict';
  var REQ = '/api/b/req';
  var SENT_KEY = 'raf-p201-requests-sent-v1';
  var queued = false;

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function readSent() { try { return JSON.parse(localStorage.getItem(SENT_KEY) || '[]'); } catch (_) { return []; } }
  function markSent(key) { var s = readSent(); if (s.indexOf(key) < 0) { s.push(key); try { localStorage.setItem(SENT_KEY, JSON.stringify(s.slice(-200))); } catch (_) {} } }
  function wasSent(key) { return readSent().indexOf(key) >= 0; }

  function customer() { try { return JSON.parse(localStorage.getItem('el3rab-v2-customer-session') || 'null'); } catch (_) { return null; } }
  function contact() { var c = customer() || {}; return String(c.phone || c.phoneNumber || c.email || '').slice(0, 120); }

  function products() {
    try {
      var d = JSON.parse(localStorage.getItem('el3rab-v2-site-data') || 'null');
      if (d && d.products) return d.products;
    } catch (_) {}
    return (window.RAF_SITE_DATA && window.RAF_SITE_DATA.products) || [];
  }
  function soldOutIds() {
    var set = {};
    products().forEach(function (p) {
      if (!p || p.id == null) return;
      if (p.stockQuantity === null || p.stockQuantity === undefined) return;
      if (Number(p.stockQuantity) <= 0) set[String(p.id)] = true;
    });
    return set;
  }

  function send(kind, ref, note) {
    return fetch(REQ, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: kind, ref: String(ref || '').slice(0, 200), contact: contact(), note: String(note || '').slice(0, 500) })
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok && d && d.ok !== false, status: r.status }; }); })
      .catch(function () { return { ok: false, status: 0 }; });
  }

  function style() {
    if (document.getElementById('rafP201Style')) return;
    var s = document.createElement('style');
    s.id = 'rafP201Style';
    s.textContent = [
      '.raf-notify-btn{display:inline-flex;align-items:center;gap:6px;border:1px solid #d9d6cc;background:#fffdf8;color:#243b37;border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer;line-height:1.4}',
      '.raf-notify-btn:hover{background:#f4f1e8}',
      '.raf-notify-btn[disabled]{opacity:.75;cursor:default}',
      '.raf-notify-done{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#2c6a4f;background:#eaf4ee;border-radius:999px;padding:6px 12px}',
      '.raf-notify-row{margin-top:8px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
      '.raf-mini-order{display:inline-flex;align-items:center;gap:6px;border:1px solid #d9d6cc;background:#fffdf8;color:#243b37;border-radius:999px;padding:6px 10px;font:inherit;font-size:12.5px;cursor:pointer}',
      '.service-card{cursor:pointer}',
      '.service-card:focus-visible{outline:2px solid #2c6a4f;outline-offset:3px}',
      '.raf-review-actions{display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap}',
      '.raf-review-actions button{border:1px solid #d9d6cc;background:#fffdf8;color:#243b37;border-radius:999px;padding:5px 11px;font:inherit;font-size:12.5px;cursor:pointer}',
      '.raf-review-actions button[aria-pressed="true"]{background:#243b37;color:#fffdf8;border-color:#243b37}',
      '.raf-review-report{border:1px solid #e2b4a4;background:#fff6f2;color:#8a3b22;border-radius:999px;padding:5px 11px;font:inherit;font-size:12.5px;cursor:pointer}',
      '.raf-review-note{font-size:12px;color:#6b6a63}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* 20) whole service card clickable, same in-page dialog */
  function wireServiceCards() {
    var cards = document.querySelectorAll('.service-grid .service-card');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.dataset.rafClickable === '1') continue;
      card.dataset.rafClickable = '1';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      var label = (card.querySelector('button, a') || {}).textContent || 'اعرف التفاصيل';
      card.setAttribute('aria-label', String(label).trim());
      card.addEventListener('click', function (event) {
        if (event.target.closest('button, a, input, select, textarea')) return;
        var target = this.querySelector('.service-cta, button, a[href]');
        if (target) { event.preventDefault(); target.click(); }
      });
      card.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        var target = this.querySelector('.service-cta, button, a[href]');
        if (target) target.click();
      });
    }
  }

  /* 32) bell on sold-out book cards */
  function wireBookCards(soldOut) {
    var cards = document.querySelectorAll('.book-card');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.dataset.rafNotify === '1') continue;
      var id = card.getAttribute('data-book');
      if (!id) continue;
      var out = card.classList.contains('is-sold-out') || soldOut[id] === true;
      if (!out) continue;
      if (card.querySelector('.raf-notify-btn, .raf-notify-done')) { card.dataset.rafNotify = '1'; continue; }
      card.dataset.rafNotify = '1';
      var host = card.querySelector('.book-buy-row') || card.querySelector('.book-info') || card;
      var row = document.createElement('div');
      row.className = 'raf-notify-row';
      var titleEl = card.querySelector('h3');
      var title = titleEl ? titleEl.textContent.trim() : id;
      var key = 'restock:' + id;
      if (wasSent(key)) {
        row.innerHTML = '<span class="raf-notify-done">🔔 هنبلغك أول ما يتوفر</span>';
        host.appendChild(row);
        continue;
      }
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'raf-notify-btn';
      btn.textContent = '🔔 أبلغني حين يتوفر';
      btn.setAttribute('aria-label', 'أبلغني حين يتوفر ' + title);
      btn.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        var self = this;
        if (self.disabled) return;
        self.disabled = true;
        self.textContent = 'بنبعت…';
        send('restock', id, 'أبلغني حين يتوفر: ' + title).then(function (res) {
          if (res.ok) {
            markSent(key);
            var done = document.createElement('span');
            done.className = 'raf-notify-done';
            done.textContent = '🔔 تم، هنبلغك أول ما يتوفر';
            self.replaceWith(done);
          } else {
            self.disabled = false;
            self.textContent = '🔔 أبلغني حين يتوفر';
            self.title = res.status === 429 ? 'محاولات كتير، جرب بعد شوية' : 'مقدرناش نبعت الطلب، جرب تاني';
          }
        });
      });
      row.appendChild(btn);
      host.appendChild(row);
    }
  }

  /* 15) mood suggestions: request a sold-out or outside-the-library title */
  function wireMoodCards(soldOut) {
    var cards = document.querySelectorAll('.mini-recommendation');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.dataset.rafOrder === '1') continue;
      card.dataset.rafOrder = '1';
      var id = card.getAttribute('data-book');
      var actions = card.querySelector('.raf-mini-actions');
      if (!actions) continue;
      var outside = !id;
      var out = !outside && soldOut[id] === true;
      if (!outside && !out) continue;
      var h3 = card.querySelector('h3');
      var title = h3 ? h3.textContent.trim() : (card.textContent || '').trim().slice(0, 60);
      var key = (outside ? 'missing_book:' : 'restock:') + (id || title);
      if (wasSent(key)) continue;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'raf-mini-order';
      btn.textContent = 'اطلب هذا الكتاب';
      btn.setAttribute('aria-label', 'اطلب هذا الكتاب: ' + title);
      btn.addEventListener('click', function () {
        var self = this;
        if (self.disabled) return;
        self.disabled = true;
        self.textContent = 'بنبعت…';
        var call = outside
          ? (window.RAF_READER_REQUEST_P202 ? window.RAF_READER_REQUEST_P202(title, 'كتاب من برّه المكتبة') : send('missing_book', id || title, 'كتاب من برّه المكتبة: ' + title))
          : send('restock', id || title, 'طلب توفير من «حسب مزاجك»: ' + title);
        call.then(function (res) {
          if (res.ok) {
            markSent(key);
            self.textContent = '✓ وصل طلبك للإدارة';
          } else {
            self.disabled = false;
            self.textContent = 'اطلب هذا الكتاب';
            self.title = res.status === 429 ? 'محاولات كتير، جرب بعد شوية' : 'مقدرناش نبعت الطلب، جرب تاني';
          }
        });
      });
      actions.appendChild(btn);
    }
  }

  /* 33) helpful / not helpful on every review, with a report that reaches the admin inbox */
  function wireReviews() {
    var list = document.getElementById('rafVerifiedReviews');
    if (!list) return;
    var cards = list.querySelectorAll('.community-card');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.dataset.rafVote === '1') continue;
      card.dataset.rafVote = '1';
      var id = card.getAttribute('data-review-id') || card.dataset.reviewId || ('r' + i + '-' + (card.textContent || '').trim().slice(0, 40));
      var key = 'raf-review-vote:' + id;
      var saved = {};
      try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch (_) {}
      var row = document.createElement('div');
      row.className = 'raf-review-actions';
      var yes = document.createElement('button');
      yes.type = 'button';
      yes.textContent = 'مفيد';
      var no = document.createElement('button');
      no.type = 'button';
      no.textContent = 'غير مفيد';
      var note = document.createElement('span');
      note.className = 'raf-review-note';
      var report = document.createElement('button');
      report.type = 'button';
      report.className = 'raf-review-report';
      report.textContent = 'بلاغ للإدارة';
      report.hidden = true;

      function paint() {
        yes.setAttribute('aria-pressed', String(saved.vote === 'up'));
        no.setAttribute('aria-pressed', String(saved.vote === 'down'));
        note.textContent = saved.vote === 'up' ? 'شكرًا، ساعدنا رأيك.' : saved.vote === 'down' ? 'آسفين إنه مش مفيد.' : '';
        report.hidden = saved.vote !== 'down';
      }
      function persist() { try { localStorage.setItem(key, JSON.stringify(saved)); } catch (_) {} }

      yes.addEventListener('click', function () { saved.vote = saved.vote === 'up' ? null : 'up'; persist(); paint(); });
      no.addEventListener('click', function () { saved.vote = saved.vote === 'down' ? null : 'down'; persist(); paint(); });
      report.addEventListener('click', function () {
        var self = this;
        if (self.disabled) return;
        self.disabled = true;
        var book = new URLSearchParams(location.search).get('book') || '';
        send('report_review', book || id, 'بلاغ على مراجعة غير مفيدة: ' + (card.textContent || '').trim().slice(0, 200)).then(function (res) {
          if (res.ok) { self.textContent = '✓ وصل البلاغ'; note.textContent = 'الإدارة هتراجع المراجعة.'; }
          else { self.disabled = false; self.title = 'مقدرناش نبعت البلاغ، جرب تاني'; }
        });
      });
      row.append(yes, no, report, note);
      card.appendChild(row);
      paint();
    }
  }

  function decorate() {
    style();
    var soldOut = soldOutIds();
    wireServiceCards();
    wireBookCards(soldOut);
    wireMoodCards(soldOut);
    wireReviews();
  }
  function queue() {
    if (queued) return;
    queued = true;
    setTimeout(function () { queued = false; try { decorate(); } catch (_) {} }, 250);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', queue, { once: true });
  else queue();
  new MutationObserver(queue).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('storage', queue);
})();
