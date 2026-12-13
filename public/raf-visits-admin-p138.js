/* P138 · visit counter card in the admin reports room. Counts only. */
(() => {
  'use strict';
  const PANEL = '#reportsPanel';
  function mount() {
    const panel = document.querySelector(PANEL);
    if (!panel || document.querySelector('#rafVisitsCard')) return;
    const card = document.createElement('section');
    card.className = 'admin-card';
    card.id = 'rafVisitsCard';
    card.innerHTML =
      '<div class="admin-card-title"><div><span class="eyebrow"><i></i> الزيارات</span><h2>عدّاد زيارات الموقع</h2></div></div>' +
      '<p>عدد الزيارات فقط: لا يُسجَّل عنوان ولا متصفح ولا كوكيز. تُحسب كل مرة تُفتح فيها الصفحة.</p>' +
      '<div id="rafVisitsNumbers" style="display:flex;gap:14px;flex-wrap:wrap;margin:12px 0"></div>' +
      '<div class="raf-error-toolbar"><button type="button" id="rafVisitsRefresh">تحديث الأرقام</button></div>' +
      '<p id="rafVisitsStatus" role="status"></p>';
    const heading = panel.querySelector('.admin-section-heading');
    if (heading) heading.after(card); else panel.prepend(card);
    const btn = card.querySelector('#rafVisitsRefresh');
    if (btn) btn.addEventListener('click', load);
  }
  function tile(label, value, tone) {
    return '<div style="min-width:120px;padding:12px 14px;border:1px solid #e2d6c2;border-radius:12px;background:#fffaf3">' +
      '<div style="font-size:11px;color:#7a6a55">' + label + '</div>' +
      '<div style="font-size:26px;font-weight:800;color:' + (tone || '#2d281d') + '">' + value + '</div></div>';
  }
  async function load() {
    const status = document.querySelector('#rafVisitsStatus');
    const box = document.querySelector('#rafVisitsNumbers');
    if (!box) return;
    if (status) status.textContent = 'جارٍ التحديث...';
    try {
      const r = await fetch('/api/visits', { credentials: 'include', headers: { accept: 'application/json' } });
      if (!r.ok) throw new Error('http ' + r.status);
      const d = await r.json();
      box.innerHTML = tile('إجمالي الزيارات', d.total, '#2f7a5a') + tile('اليوم', d.today) + tile('آخر ٧ أيام', d.week);
      if (status) status.textContent = d.days && d.days.length
        ? 'آخر الأيام: ' + d.days.slice(0, 7).map(x => x.day.slice(5) + ' · ' + x.hits).join('   ')
        : 'لا توجد زيارات مسجلة بعد.';
    } catch (e) {
      if (status) status.textContent = 'تعذر قراءة الأرقام الآن.';
    }
  }
  function start() {
    mount();
    if (document.querySelector('#rafVisitsCard')) load();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
