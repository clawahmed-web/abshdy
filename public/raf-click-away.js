/* Unified click-away behaviour for local storefront and management dialogs.
 * Never clears a form silently if it has changed since the dialog opened.
 */
(() => {
  'use strict';
  const dirty = new WeakSet();
  const isDialog = el => el instanceof HTMLDialogElement;
  const dialogOf = target => target instanceof Element ? target.closest('dialog') : null;
  const isBackdropClick = event => {
    const dialog = event.target;
    if (!isDialog(dialog) || !dialog.open) return false;
    const bounds = dialog.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom;
  };
  const confirmIfDirty = dialog => {
    if (!dirty.has(dialog)) return true;
    return window.confirm('في بيانات اتغيرت ولسه ما اتحفظتش. هل تريد إغلاق النافذة وفقد التعديلات؟');
  };
  const closeDialog = dialog => {
    if (!confirmIfDirty(dialog)) return false;
    dirty.delete(dialog);
    // Confirmation dialogs must never be treated as accepted on backdrop click.
    dialog.close(dialog.id === 'adminConfirm' ? 'cancel' : undefined);
    return true;
  };
  const markChanged = event => {
    const dialog = dialogOf(event.target);
    if (!dialog || !dialog.open) return;
    if (event.target.matches('input, select, textarea, [contenteditable="true"]')) dirty.add(dialog);
  };
  document.addEventListener('input', markChanged, true);
  document.addEventListener('change', markChanged, true);
  document.addEventListener('submit', event => {
    const dialog = dialogOf(event.target);
    if (dialog) dirty.delete(dialog);
  }, true);
  document.addEventListener('close', event => {
    if (isDialog(event.target)) dirty.delete(event.target);
  }, true);
  document.addEventListener('cancel', event => {
    if (isDialog(event.target) && !confirmIfDirty(event.target)) event.preventDefault();
  }, true);
  document.addEventListener('click', event => {
    // Capturing prevents legacy modal handlers from closing on padding clicks.
    if (isDialog(event.target) && event.target.open) {
      const outside = isBackdropClick(event);
      event.stopPropagation();
      if (outside) {
        event.preventDefault();
        closeDialog(event.target);
      }
      return;
    }
    const nav = document.getElementById('navPopover');
    const menuButton = document.getElementById('menuToggle');
    if (nav && !nav.hidden && !nav.contains(event.target) &&
        !(menuButton && menuButton.contains(event.target))) {
      nav.hidden = true;
      menuButton?.setAttribute('aria-expanded', 'false');
    }
    // Native, non-toast popovers can also be dismissed without leaving them stuck.
    for (const panel of document.querySelectorAll('[popover]:popover-open')) {
      if (panel.id === 'toast' || panel.id === 'adminToast') continue;
      if (!panel.contains(event.target) && !event.target.closest(`[popovertarget="${CSS.escape(panel.id)}"]`)) {
        try { panel.hidePopover(); } catch (_) {}
      }
    }
  }, true);
  window.RAF_CLICK_AWAY = Object.freeze({ isBackdropClick });
})();
