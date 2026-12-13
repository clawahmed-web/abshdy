/* Patch 116.1: admin inbox portal - reuse live transaction threads and listeners. */
(() => {
  'use strict';
  const btn = document.getElementById('rafAdminInbox');
  const chat = document.getElementById('rafTransactionInboxAdmin');
  if (!btn || !chat) return;
  const originalParent = chat.parentNode;
  const originalNext = chat.nextSibling;
  const overlay = document.createElement('div');
  overlay.id = 'rafAdminInboxOverlay';
  overlay.className = 'raf-inbox-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `<div class="raf-inbox-window" role="dialog" aria-modal="true" aria-labelledby="rafInboxTitle" dir="rtl">
    <div class="raf-inbox-title"><h2 id="rafInboxTitle">صندوق وارد الإدارة</h2><button type="button" data-inbox-close aria-label="إغلاق صندوق الوارد">✕ إغلاق</button></div>
    <p class="raf-inbox-count" id="rafInboxSummary" role="status"></p>
    <div class="raf-inbox-messages" id="rafInboxMessages"></div>
    <div class="raf-inbox-footer"><button type="button" data-inbox-orders>فتح كل الطلبات والخدمات</button></div>
  </div>`;
  document.body.appendChild(overlay);
  const container = overlay.querySelector('#rafInboxMessages');
  let previousFocus = null;
  const readArray = key => {try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value:[]}catch(_){return []}};
  const isAuthorized = () => {
    const gate = document.getElementById('adminAuthGate');
    if(gate && !gate.hidden) return false;
    const role = window.RAF_TEST_ADMIN_AUTH;
    if(role?.role === 'employee') {
      const nav = document.querySelector('.admin-nav-item[data-panel="ordersPanel"]');
      if(!nav || nav.hidden) return false;
      const id = role.employeeId;
      const list=readArray('el3rab-v2-employee-accounts');
      const staff=list.find(item => item.id === id);
      if(!staff || (staff.accessMode !== 'full' && !(staff.permissions||[]).includes('ordersPanel')))return false;
    }
    return true;
  };
  function updateSummary() {
    const orders=readArray('el3rab-v2-orders');
    const requests=readArray('el3rab-v2-service-requests');
    const newOrders=[...orders,...requests].filter(item => (item?.status||'جديد') === 'جديد').length;
    overlay.querySelector('#rafInboxSummary').textContent = newOrders + ' طلب جديد · المحادثات ورسائلها بالأسفل. الرسائل هنا محلية على المتصفح حتى الربط بخادم.';
  }
  function open() {
    if(!isAuthorized())return;
    previousFocus=document.activeElement;
    container.appendChild(chat);
    updateSummary();
    overlay.hidden=false;
    overlay.querySelector('[data-inbox-close]').focus();
  }
  function close() {
    overlay.hidden=true;
    if(originalNext && originalNext.parentNode === originalParent)originalParent.insertBefore(chat,originalNext);
    else originalParent.appendChild(chat);
    previousFocus?.focus?.();
  }
  // Capture prevents the old inbox button from merely switching to a hidden-away orders panel.
  document.addEventListener('click',event => {
    const target = event.target?.closest?.('#rafAdminInbox');
    if(!target)return;
    event.preventDefault();event.stopPropagation();
    if(overlay.hidden)open();else close();
  },true);
  overlay.addEventListener('click',event => {
    if(event.target === overlay || event.target.closest('[data-inbox-close]'))close();
    if(event.target.closest('[data-inbox-orders]')) {
      close();
      document.querySelector('.admin-nav-item[data-panel="ordersPanel"]')?.click();
    }
  });
  document.addEventListener('keydown',event => {
    if(overlay.hidden)return;
    if(event.key === 'Escape'){event.preventDefault();close()}
    if(event.key === 'Tab') {
      const focusable=[...overlay.querySelectorAll('button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled])')].filter(el=>el.getClientRects().length);
      if(!focusable.length)return;
      const first=focusable[0],last=focusable[focusable.length-1];
      if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus()}
      else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus()}
    }
  });
})();
