/* P138: the music player stays a small popover instead of covering the page. */
(() => {
  'use strict';
  function compact() {
    const form = document.querySelector('#trackAddForm');
    if (!form || form.closest('details.raf-music-add')) return;
    const box = document.createElement('details');
    box.className = 'raf-music-add';
    const summary = document.createElement('summary');
    summary.textContent = 'إضافة مقطوعة لقائمتك';
    form.parentNode.insertBefore(box, form);
    box.append(summary, form);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', compact, { once: true });
  else compact();
})();
