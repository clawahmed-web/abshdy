/* p185: used-book form — one service with two ways to sell (item 25):
   عرض للقراء بعد موافقة الإدارة، أو بيع للمكتبة مقابل نقاط يحددها القارئ. */
(() => {
  'use strict';
  const ID = 'rafUsedSaleMode';
  function apply() {
    const d = document.getElementById('serviceDialog');
    if (!d || d.dataset.service !== 'used') return;
    const host = d.querySelector('#serviceFields');
    if (!host || host.querySelector('#' + ID)) return;

    const box = document.createElement('div');
    box.id = ID;
    box.style.cssText = 'display:grid;gap:10px;margin:4px 0 8px';

    const modeLabel = document.createElement('label');
    modeLabel.textContent = 'طريقة البيع';
    const mode = document.createElement('select');
    mode.name = 'saleMode';
    mode.innerHTML = '<option value="readers">عرض للقراء بعد موافقة الإدارة</option>'
      + '<option value="library">بيع للمكتبة مقابل نقاط</option>';
    modeLabel.append(mode);

    const pointsLabel = document.createElement('label');
    pointsLabel.id = 'rafUsedPointsWrap';
    pointsLabel.hidden = true;
    pointsLabel.innerHTML = 'النقاط اللي عايزها مقابل الكتاب'
      + '<small style="display:block;opacity:.75;font-size:12px">المكتبة توافق على الرقم أو تعرض أقل، والتفاوض بيكمل في المحادثة لحد ما تتفقوا.</small>';
    const points = document.createElement('input');
    points.type = 'number';
    points.name = 'points';
    points.min = '1';
    points.step = '1';
    points.inputMode = 'numeric';
    points.placeholder = 'مثال: 120';
    pointsLabel.append(points);

    const sync = () => {
      const library = mode.value === 'library';
      pointsLabel.hidden = !library;
      points.required = library;
      const priceInput = host.querySelector('[name="price"]');
      if (priceInput) {
        const priceLabel = priceInput.closest('label');
        if (priceLabel) priceLabel.hidden = library;
        priceInput.required = false;
      }
    };
    mode.addEventListener('change', sync);

    box.append(modeLabel, pointsLabel);
    host.append(box);
    sync();
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-service="used"]')) setTimeout(apply, 80) }, true);
  try {
    new MutationObserver(() => { const d = document.getElementById('serviceDialog'); if (d && d.open && d.dataset.service === 'used') apply() })
      .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open', 'data-service'] });
  } catch (_) {}
  if (document.readyState !== 'loading') apply(); else document.addEventListener('DOMContentLoaded', apply);
})();
