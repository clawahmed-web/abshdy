/* Admin: upload a full PDF / audio file to the server for a book.
   Stored in the BOOKS KV namespace and served only to a customer whose order
   for that book is paid and confirmed (/api/p3/owned-digital/<id>).
   Additive only: the normal book save path is untouched. */
(function () {
  'use strict';
  if (!document.getElementById('bookForm')) return;
  var labels = {
    pdf: { anchor: 'bookPdfFullStatus', kind: 'pdf', accept: 'application/pdf,.pdf', text: 'رفع نسخة PDF كاملة للسيرفر' },
    audio: { anchor: 'bookAudioFullStatus', kind: 'audio', accept: 'audio/*,.mp3,.m4a,.wav,.ogg', text: 'رفع نسخة صوتية كاملة للسيرفر' }
  };
  function note(el, msg, bad) {
    if (!el) return;
    el.textContent = msg;
    el.style.color = bad ? '#b00' : '';
  }
  function build(spec) {
    var anchor = document.getElementById(spec.anchor);
    if (!anchor || anchor.dataset.rafUpload) return;
    anchor.dataset.rafUpload = '1';
    var wrap = document.createElement('div');
    wrap.className = 'raf-server-file';
    wrap.style.cssText = 'margin-top:8px;display:flex;flex-wrap:wrap;gap:8px;align-items:center';
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = spec.accept;
    input.style.cssText = 'max-width:230px';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'button button-soft';
    btn.textContent = spec.text;
    var status = document.createElement('small');
    status.className = 'raf-server-file-status';
    wrap.append(input, btn, status);
    anchor.after(wrap);
    btn.addEventListener('click', async function () {
      var id = (document.getElementById('bookId') || {}).value || '';
      var file = input.files && input.files[0];
      if (!id) { note(status, 'احفظ الكتاب الأول، وبعدين ارفع الملف له.', true); return; }
      if (!file) { note(status, 'اختار ملفًا الأول.', true); return; }
      var maxBytes = 25 * 1024 * 1024;
      if (file.size > maxBytes) {
        note(status, 'الملف أكبر من الحد (' + Math.round(maxBytes / 1048576) + ' ميجا) — الملف ده ' + Math.round(file.size / 1048576) + ' ميجا. اضغطه أو قسّمه لأجزاء أصغر وأعد الرفع.', true);
        return;
      }
      btn.disabled = true;
      note(status, 'بيرفع ' + file.name + ' (' + Math.round(file.size / 1024) + ' ك.ب)…');
      try {
        var res = await fetch('/api/p3/books/' + encodeURIComponent(id) + '/full-file?kind=' + spec.kind, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': file.type || (spec.kind === 'pdf' ? 'application/pdf' : 'audio/mpeg') },
          body: file
        });
        var data = await res.json().catch(function () { return {}; });
        if (!res.ok || !data.ok) {
          var messages = {
            file_too_large: 'الملف أكبر من الحد (25 ميجا). اضغطه أو قسّمه لأجزاء أصغر وأعد الرفع.',
            not_a_pdf: 'الملف مش PDF صالح.',
            storage_not_configured: 'التخزين مش متظبط على السيرفر.',
            catalog_conflict: 'اتغيّر الكتالوج أثناء الرفع؛ جرّب تاني.',
            auth_required: 'سجّل دخول الإدارة من جديد.',
            not_entitled: 'مش مسموح.',
            forbidden: 'مش مسموح.'
          };
          note(status, messages[data.error] || ('فشل الرفع: ' + (data.error || res.status)), true);
          return;
        }
        var uploadedKb = Math.round(data.size / 1024);
        var big = spec.kind === 'pdf' && data.size > 10 * 1024 * 1024;
        note(status, 'اترفع على السيرفر (' + uploadedKb + ' ك.ب) وهيتفتح للعميل بعد تأكيد الدفع.' + (big ? ' الملف كبير (' + Math.round(data.size / 1048576) + ' ميجا) — الكتاب ده محتاج نسخة قراءة مضغوطة عشان يفتح بسرعة عند العميل؛ بنولّدها ونربطها بالكتاب، والأصل بيفضل مخزّن ومتاح للتحميل زي ما هو.' : ''));
        input.value = '';
      } catch (e) {
        note(status, 'الاتصال اتقطع أثناء الرفع. جرّب تاني.', true);
      } finally {
        btn.disabled = false;
      }
    });
  }
  function start() {
    build(labels.pdf);
    build(labels.audio);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
