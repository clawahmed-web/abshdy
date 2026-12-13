/* Patch 88: visual layer for all Library Card templates. No membership code is
   generated here. Rendering a draft never authorizes or issues membership. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_LIBRARY_CARD_TEMPLATE=api;})(typeof globalThis==='undefined'?null:globalThis,function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const imageOK=s=>{const v=String(s||'');return (v.startsWith('/assets/')||/^https:\/\//.test(v))||/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(v)?v:''};
const normalizedDate=value=>{const d=new Date(value||'');return !Number.isFinite(d.getTime())?'—':`${d.getUTCFullYear()} / ${String(d.getUTCMonth()+1).padStart(2,'0')} / ${String(d.getUTCDate()).padStart(2,'0')}`};
function markup(design,fields={},opts={}){
  const title=String(design?.titleAr||'كارت المكتبة');
  const src=imageOK(design?.image),photo=imageOK(fields.photo||fields.portraitSrc);
  const code=opts.issued===true&&fields.code?String(fields.code):'يظهر بعد تأكيد الدفع';
  const date=opts.issued===true?normalizedDate(fields.issuedAt):'بعد اعتماد الدفع';
  const ink=/^#[0-9a-f]{6}$/i.test(design?.ink||'')?design.ink:'#fff7e5';
  return `<div class="raf-card88-canvas" role="img" aria-label="${esc(title)}: ${esc(fields.name||fields.holderName||'معاينة')}" style="--raf-card88-ink:${ink}">
   <img class="raf-card88-background" src="${esc(src)}" alt="${esc(title)}" draggable="false">
   <div class="raf-card88-photo">${photo?`<img src="${esc(photo)}" alt="صورة صاحب الكارت">`:'<span>مكان الصورة</span>'}</div>
   <span class="raf-card88-value raf-card88-name" dir="auto" title="${esc(fields.name||fields.holderName||'')}">${esc(fields.name||fields.holderName||'اسم العميل')}</span>
   <span class="raf-card88-value raf-card88-phone" dir="ltr">${esc(fields.phone||'01XXXXXXXXX')}</span>
   <span class="raf-card88-value raf-card88-date" dir="ltr">${esc(date)}</span>
   <span class="raf-card88-value raf-card88-code" dir="ltr">${esc(code)}</span></div>`;
}
return Object.freeze({markup,normalizedDate,imageOK});
});
