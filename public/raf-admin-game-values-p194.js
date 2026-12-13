/* p194: every number of the library-builder game, editable from the admin panel with no code.
   Saved on the server (POST /api/admin/game-values) and read by the game on load.
   The defaults below are the game's own defaults; "رجوع للافتراضي" restores them. */
(function () {
  'use strict';
  var G = [
    ['price', 'سعر البيع الأساسي (عملة)', 10], ['comboStep', 'زيادة الكومبو لكل بيعة متتالية (مضاعف)', 0.5], ['comboMax', 'أقصى كومبو', 4],
    ['patBonus', 'مكافأة الزبون الصبور (عملة)', 5], ['scorePerCoin', 'نقاط لكل عملة', 10],
    ['wrongPenalty', 'خصم نقاط عند كتاب غلط', 20], ['wrongCoins', 'خصم عملات عند كتاب غلط', 5],
    ['patience', 'صبر الزبون الأساسي (ثواني)', 12], ['decorPatience', 'صبر زيادة لكل مستوى ديكور (ثواني)', 2],
    ['restockEvery', 'كل كام ثانية تيجي كتب جديدة', 7], ['clockUp', 'ثواني زيادة لكل مستوى وقت', 8],
    ['rushFactor', 'سرعة نفاد صبر الزبون المستعجل (مرات)', 2], ['rushMult', 'مضاعف دفع الزبون المستعجل', 2],
    ['rarePrice', 'سعر الكتاب النادر (عملة)', 40], ['shipmentSize', 'عدد كتب الشحنة', 3], ['preBonus', 'مكافأة ترتيب الرف المطلوب (عملة)', 20],
    ['star2', 'حد النجمتين (مضاعف الهدف)', 1.25], ['star3', 'حد الثلاث نجوم (مضاعف الهدف)', 1.6],
    ['costShelf1', 'سعر رف إضافي 1', 50], ['costShelf2', 'سعر رف إضافي 2', 90],
    ['costClock1', 'سعر وقت أطول 1', 40], ['costClock2', 'سعر وقت أطول 2', 70], ['costClock3', 'سعر وقت أطول 3', 100],
    ['costDecor1', 'سعر ديكور 1', 60], ['costDecor2', 'سعر ديكور 2', 100], ['costHelper', 'سعر المساعد الرفاوي', 120]
  ];
  var S = [['goal', 'هدف العملات'], ['time', 'الوقت (ثانية)'], ['rushPct', 'زباين مستعجلين %'], ['rarePct', 'كتب نادرة %'], ['damaged', 'كتب تالفة'], ['shipmentAt', 'شحنة عند باقي (ثانية، 0 بدون)'], ['preArrange', 'طلب رف (1 نعم)'], ['reward', 'مكافأة نهاية المرحلة']];
  var DEF_STAGES = [
    [40, 60, 0, 0, 0, 0, 0, 15], [70, 60, 0, 0, 0, 0, 0, 20], [100, 58, 15, 0, 1, 0, 0, 25], [130, 56, 20, 10, 1, 30, 1, 30], [160, 54, 25, 10, 2, 30, 0, 40],
    [200, 52, 30, 15, 2, 28, 1, 45], [240, 50, 35, 15, 3, 28, 0, 50], [290, 48, 40, 20, 3, 26, 1, 60], [340, 46, 45, 20, 3, 26, 0, 70], [400, 44, 50, 25, 4, 24, 1, 100]
  ];
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  var host, state = null;
  function defaults() {
    var g = {}; G.forEach(function (r) { g[r[0]] = r[2] });
    return { g: g, stages: DEF_STAGES.map(function (r) { var o = {}; S.forEach(function (f, i) { o[f[0]] = r[i] }); return o }) };
  }
  function merge(saved) {
    var d = defaults(); var b = saved && saved.builder17; if (!b) return d;
    G.forEach(function (r) { if (b.g && b.g[r[0]] != null) d.g[r[0]] = b.g[r[0]] });
    if (Array.isArray(b.stages) && b.stages.length) d.stages = b.stages.map(function (x, i) { var o = {}; S.forEach(function (f, j) { o[f[0]] = x && x[f[0]] != null ? x[f[0]] : (DEF_STAGES[Math.min(i, 9)][j]) }); return o });
    return d;
  }
  function render(msg) {
    var h = '<div class="admin-card-title"><div><span class="eyebrow"><i></i> أرقام اللعبة</span><h2>بنّاء المكتبة: كل الأرقام</h2></div></div>' +
      '<p style="font-size:12px;opacity:.8;margin:0 0 10px">كل رقم هنا بيتحفظ على السيرفر وبيتطبق على اللعبة من غير كود. الأرقام الظاهرة هي الافتراضية.</p>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px">';
    G.forEach(function (r) { h += '<label style="display:grid;gap:3px;font-size:12px">' + esc(r[1]) + '<input type="number" step="any" min="0" data-g="' + r[0] + '" value="' + esc(state.g[r[0]]) + '"></label>' });
    h += '</div><h3 style="margin:14px 0 6px">المراحل (' + state.stages.length + ')</h3><div style="overflow:auto"><table style="border-collapse:collapse;font-size:12px;min-width:640px"><thead><tr><th>#</th>';
    S.forEach(function (f) { h += '<th style="padding:3px 6px">' + esc(f[1]) + '</th>' });
    h += '<th></th></tr></thead><tbody>';
    state.stages.forEach(function (row, i) {
      h += '<tr><td style="padding:3px 6px">' + (i + 1) + '</td>';
      S.forEach(function (f) { h += '<td><input type="number" min="0" step="any" style="width:84px" data-s="' + i + ':' + f[0] + '" value="' + esc(row[f[0]]) + '"></td>' });
      h += '<td><button type="button" class="button button-soft" data-del="' + i + '">حذف</button></td></tr>';
    });
    h += '</tbody></table></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
      '<button type="button" class="button" data-add>+ مرحلة</button><button type="button" class="button" data-save>حفظ الأرقام</button>' +
      '<button type="button" class="button button-soft" data-reset>رجوع للافتراضي</button></div><p data-msg style="font-size:12px;margin:8px 0 0">' + esc(msg || '') + '</p>';
    host.innerHTML = h;
  }
  function read() {
    host.querySelectorAll('[data-g]').forEach(function (i) { state.g[i.dataset.g] = Number(i.value) });
    host.querySelectorAll('[data-s]').forEach(function (i) { var p = i.dataset.s.split(':'); state.stages[Number(p[0])][p[1]] = Number(i.value) });
  }
  function onClick(e) {
    var t = e.target.closest('button'); if (!t || !host.contains(t)) return;
    if (t.hasAttribute('data-add')) { read(); var last = state.stages[state.stages.length - 1]; var o = {}; S.forEach(function (f) { o[f[0]] = last ? last[f[0]] : 0 }); if (state.stages.length < 30) state.stages.push(o); render(); return }
    if (t.hasAttribute('data-del')) { read(); if (state.stages.length > 1) state.stages.splice(Number(t.dataset.del), 1); render(); return }
    if (t.hasAttribute('data-reset')) { state = defaults(); render('رجع للافتراضي. اضغط حفظ عشان يتطبق.'); return }
    if (t.hasAttribute('data-save')) {
      read();
      fetch('/api/admin/game-values', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ builder17: state }) })
        .then(function (r) { return r.json().catch(function () { return {} }) })
        .then(function (j) { render(j && j.ok ? 'اتحفظ على السيرفر وبيتطبق على اللعبة.' : 'ما اتحفظش: راجع الأرقام (أرقام موجبة بس).') })
        .catch(function () { render('ما اتحفظش: مشكلة اتصال.') });
    }
  }
  function boot() {
    var panel = document.getElementById('gamesPanel'); if (!panel || document.getElementById('rafAdminGameValues')) return;
    host = document.createElement('div'); host.id = 'rafAdminGameValues'; host.className = 'admin-card';
    panel.appendChild(host); host.addEventListener('click', onClick);
    fetch('/api/b/game-values', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {} }).catch(function () { return {} })
      .then(function (j) { state = merge(j); render() });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
