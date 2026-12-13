/* P142: one small "+" per book card. It opens a short menu with the add choices
   (cart, want-to-read, notebook, compare/discount, gift list). Each choice clicks the
   card's original button, so all existing behaviour stays the same. */
(() => {
  'use strict';
  if (document.querySelector('main.admin-layout') || /(^|\/)admin(\.html)?$/.test(location.pathname)) return;
  const ITEMS = [
    ['.add-button', 'أضف للسلة'],
    ['.reading-list-toggle', 'أضف لقائمة أريد قراءته'],
    ['.raf-cn-save-product', 'احفظ في نوتتي'],
    ['.raf-explore-add-btn', 'قارن أو اطلب خصم'],
    ['.raf-wish-quick-add', 'أضف لقائمة الهدايا']
  ];
  const style = document.createElement('style');
  style.textContent = `
.book-card.raf-plus-ready .raf-card-controls .add-button,
.book-card.raf-plus-ready .raf-card-controls .reading-list-toggle,
.book-card.raf-plus-ready .raf-cn-save-product,
.book-card.raf-plus-ready .raf-explore-add-btn,
.book-card.raf-plus-ready .raf-wish-quick-add{display:none!important}
.raf-plus-btn{width:34px;height:34px;min-width:34px;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.55);background:#c8963e;color:#fff;font:700 22px/1 system-ui,sans-serif;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.3)}
.raf-plus-btn[aria-expanded="true"]{background:#7a5617}
.raf-plus-menu{position:absolute;z-index:99999;min-width:190px;background:#fffaf0;color:#2b2b2b;border:1px solid #d9c9a5;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.35);padding:6px;direction:rtl}
.raf-plus-menu button{display:block;width:100%;text-align:right;background:none;border:0;padding:10px 12px;border-radius:8px;font:600 14px/1.3 inherit;color:inherit;cursor:pointer}
.raf-plus-menu button:hover,.raf-plus-menu button:focus{background:#f0e1bf;outline:0}`;
  document.head.append(style);

  let menu = null, openFor = null;
  function closeMenu() {
    if (menu) menu.remove();
    if (openFor) openFor.setAttribute('aria-expanded', 'false');
    menu = null; openFor = null;
  }
  function openMenu(btn) {
    const card = btn.closest('.book-card');
    if (!card) return;
    closeMenu();
    menu = document.createElement('div');
    menu.className = 'raf-plus-menu';
    menu.setAttribute('role', 'menu');
    for (const [sel, label] of ITEMS) {
      const src = card.querySelector(sel);
      if (!src) continue;
      const item = document.createElement('button');
      item.type = 'button';
      item.setAttribute('role', 'menuitem');
      item.textContent = label;
      item.addEventListener('click', e => {
        e.stopPropagation();
        closeMenu();
        src.click();
      });
      menu.append(item);
    }
    if (!menu.children.length) { menu = null; return; }
    document.body.append(menu);
    const r = btn.getBoundingClientRect();
    const w = menu.offsetWidth, h = menu.offsetHeight;
    let left = r.left + scrollX + r.width - w;
    left = Math.max(8 + scrollX, Math.min(left, scrollX + document.documentElement.clientWidth - w - 8));
    let top = r.bottom + scrollY + 6;
    if (r.bottom + h + 12 > innerHeight && r.top - h - 6 > 0) top = r.top + scrollY - h - 6;
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    btn.setAttribute('aria-expanded', 'true');
    openFor = btn;
    menu.querySelector('button')?.focus();
  }
  function decorate() {
    document.querySelectorAll('.book-card:not(.raf-plus-ready)').forEach(card => {
      if (!card.querySelector('.add-button, .reading-list-toggle')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'raf-plus-btn';
      btn.textContent = '+';
      btn.setAttribute('aria-label', 'إضافة');
      btn.setAttribute('aria-haspopup', 'menu');
      btn.setAttribute('aria-expanded', 'false');
      const host = card.querySelector('.raf-card-controls');
      if (host) host.prepend(btn); else card.prepend(btn);
      card.classList.add('raf-plus-ready');
    });
  }
  document.addEventListener('click', e => {
    const btn = e.target.closest('.raf-plus-btn');
    if (btn) { e.preventDefault(); e.stopPropagation(); if (openFor === btn) closeMenu(); else openMenu(btn); return; }
    if (menu && !e.target.closest('.raf-plus-menu')) closeMenu();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  window.addEventListener('scroll', () => { if (menu) closeMenu(); }, { passive: true });
  let t = null;
  const schedule = () => { if (t) return; t = setTimeout(() => { t = null; decorate(); }, 200); };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  decorate();
})();
