/* Rental identity documents (borrower + guarantor ID cards).
   Uploads straight to the server, which stores them privately and ties them to
   the order. Nothing here keeps a copy in the browser. */
(() => {
  'use strict';
  const MESSAGES = {
    rental_doc_too_large: 'صورة البطاقة أكبر من 10 ميجابايت.',
    rental_doc_type: 'الصورة لازم تكون PNG أو JPEG أو WebP.',
    rental_doc_kind: 'نوع الصورة غير معروف؛ أعد المحاولة.',
    rental_doc_rate: 'عدد المحاولات كبير. استنى شوية وجرب تاني.',
    rental_docs_required: 'ارفع صورة بطاقة المستعير وصورة بطاقة الضامن قبل تأكيد الطلب.',
    rental_doc_unavailable: 'الصورة مش متاحة للربط بالطلب؛ ارفعها تاني.',
    auth_required: 'سجّل الدخول الأول قبل رفع صور البطاقة.',
    account_required: 'الاستعارة تحتاج حساب مسجّل.',
  };
  function message(error) {
    const code = String((error && (error.code || error.message)) || '');
    return MESSAGES[code] || 'تعذر رفع صورة البطاقة. جرب تاني.';
  }
  const uploaded = new WeakMap();
  async function upload(file, kind) {
    if (!file) throw new Error('rental_docs_required');
    if (uploaded.has(file)) return uploaded.get(file);
    const promise = uploadNew(file, kind);
    uploaded.set(file, promise);
    try { return await promise; } catch (e) { uploaded.delete(file); throw e; }
  }
  async function uploadNew(file, kind) {
    if (!file) throw new Error('rental_docs_required');
    if (file.size > 10 * 1024 * 1024) throw new Error('rental_doc_too_large');
    const type = String(file.type || '');
    if (!/^image\/(png|jpeg|webp)$/.test(type)) throw new Error('rental_doc_type');
    const r = await fetch('/api/p3/rental-docs', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'content-type': type, 'x-rental-kind': String(kind || 'customer') },
      body: file,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.id) { const e = new Error(data.error || 'rental_doc_failed'); e.code = data.error || ''; throw e; }
    return data.id;
  }
  window.RAF_RENTAL_DOCS = { upload, message };
})();
