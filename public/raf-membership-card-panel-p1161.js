/* Patch 116.1: reuse the existing Library Card settings schema from the membership panel. */
(() => {
  'use strict';
  const form = document.getElementById('rafMembershipLibraryConfig');
  const core = window.RAF_LIBRARY_PROGRAM;
  if (!form || !core) return;
  const section = form.closest('.admin-card');
  const feedback = document.getElementById('rafMembershipLibraryFeedback');
  const owner = () => sessionStorage.getItem('el3rab-v2-owner-authenticated') === '1' &&
     window.RAF_TEST_ADMIN_AUTH?.role !== 'employee';
  const message = text => {if(feedback)feedback.textContent=text;};
  function refreshAccess() {
    if (section) section.hidden = !owner();
    if (owner()) fill();
  }
  function fill() {
    if (!owner()) return;
    const settings = core.settings();
    form.elements.price.value = settings.price ?? '';
    form.elements.validDays.value = settings.validDays;
    form.elements.depositPercent.value = settings.depositDiscountPercent;
    form.elements.stamps.value = settings.stampsPerCycle;
    form.elements.warningDays.value = settings.expiryWarningDays;
    form.querySelectorAll('[data-reward-index]').forEach(row => {
      const reward = settings.rewardSchedule[Number(row.dataset.rewardIndex)] || {};
      row.querySelector('select').value = reward.type || 'percent';
      row.querySelector('input').value = reward.code ?? reward.value ?? '';
    });
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!owner()) {message('إعدادات الكارت متاحة للمالك فقط.');return;}
    try {
      const fields = form.elements;
      const rewardSchedule = [...form.querySelectorAll('[data-reward-index]')].map(row => {
        const type = row.querySelector('select').value;
        const value = row.querySelector('input').value.trim();
        return type === 'voucher' ? {type, code:value} : {type, value:Math.max(0,Number(value)||0)};
      });
      core.saveSettings({
        price:fields.price.value === '' ? null : Math.max(0,Number(fields.price.value)),
        validDays:Number(fields.validDays.value),
        depositDiscountPercent:Number(fields.depositPercent.value),
        stampsPerCycle:Number(fields.stamps.value),
        expiryWarningDays:Number(fields.warningDays.value),rewardSchedule
      });
      fill();message('تم حفظ إعدادات كارت المكتبة والأختام داخل قسم الاشتراكات والكروت.');
    } catch (_) {message('تعذر حفظ الإعدادات. تأكد من مساحة التخزين والصلاحيات.');}
  });
  window.addEventListener('raf:admin-authenticated',refreshAccess);
  window.addEventListener('storage',event => {if (event.key === 'el3rab-v2-site-data' || event.key === 'el3rab-v2-library-stock') fill();});
  refreshAccess();
})();
