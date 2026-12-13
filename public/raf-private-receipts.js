(()=>{'use strict';
 async function fixture(){const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;const c=canvas.getContext('2d');c.fillStyle='#f6f1df';c.fillRect(0,0,640,360);c.fillStyle='#243a31';c.font='bold 30px Arial';c.fillText('SYNTHETIC RECEIPT - TEST ONLY',35,85);c.font='24px Arial';c.fillText('NO PAYMENT / NO PERSONAL DATA',35,145);c.fillText('ALARAF STAGING B3A',35,215);return new Promise(resolve=>canvas.toBlob(b=>resolve(new File([b],'synthetic-receipt.png',{type:'image/png'})),'image/png'))}
 const uploaded=new WeakMap();
 async function upload(file){if(uploaded.has(file))return uploaded.get(file);const promise=uploadNew(file);uploaded.set(file,promise);try{return await promise}catch(e){uploaded.delete(file);throw e}}
 async function uploadNew(file){
  if(!file||file.size>512*1024)throw new Error('receipt_too_large');
  await window.RAF_HOSTED_API.request('/api/p3/checkout-session');
  const r=await fetch('/api/p3/private-receipts',{method:'POST',credentials:'same-origin',headers:{'content-type':file.type,'x-synthetic-test':'1'},body:file});
  const data=await r.json();if(!r.ok||!data.id)throw new window.RAF_HOSTED_API.HostedError(data.error||'receipt_failed',r.status);return data.id;
 }
 function setup(){if(!window.__RAF_CTX__?.hostedOrders)return;const paymentHint=document.querySelector('#paymentDetails > small');if(paymentHint)paymentHint.textContent='اختبار فقط: لا تحوّل أي مبلغ. استخدم زر توليد الإيصال الاصطناعي لمراجعة الإدارة.';const checkoutNote=document.querySelector('#checkoutForm .form-note');if(checkoutNote)checkoutNote.textContent='الطلب الورقي والإيصال الاصطناعي يُحفظان على الخادم. الاستعارة والهوية غير متاحتين بعد.';const field=document.querySelector('#checkoutProof');if(!field||document.querySelector('#rafSyntheticReceipt'))return;
  const note=document.createElement('p');note.textContent='إيصالات اختبار اصطناعية فقط. لا ترفع إيصال تحويل حقيقيًا أو صورة هوية. لا دفع فعلي.';field.before(note);
  field.hidden=true;field.setAttribute('aria-label','صورة إيصال الدفع');
  // The synthetic receipt is a testing tool only: admin or an explicit test
  // session. A real customer uploads his own payment proof and gets the
  // printed receipt later, after the payment is confirmed.
  const testSession=Boolean(window.__RAF_CTX__&&window.__RAF_CTX__.admin)||/[?&]raf_test=1/.test(location.search);
  let button=null;
  if(testSession){
    button=document.createElement('button');button.type='button';button.id='rafSyntheticReceipt';button.textContent='توليد إيصال اصطناعي للاختبار';field.after(button);
    button.addEventListener('click',async()=>{const f=await fixture(),dt=new DataTransfer();dt.items.add(f);field.files=dt.files;field.dispatchEvent(new Event('change',{bubbles:true}));button.textContent='تم تجهيز الإيصال الاصطناعي ✓'});
  }
  // Item 45: pick a real receipt image, preview it, and replace it before sending.
  const pick=document.createElement('button');pick.type='button';pick.className='raf-proof-pick';pick.textContent='اختار صورة الإيصال من جهازك';
  pick.style.cssText='margin:6px 6px 0 0;padding:8px 12px;border:1px solid currentColor;border-radius:10px;background:transparent;font:inherit;cursor:pointer';
  (button||field).after(pick);
  const preview=document.createElement('div');preview.className='raf-proof-preview';preview.hidden=true;
  preview.style.cssText='display:flex;align-items:center;gap:10px;margin-top:8px;flex-wrap:wrap';
  const img=document.createElement('img');img.alt='معاينة صورة إيصال الدفع';img.style.cssText='max-height:110px;max-width:150px;border-radius:10px;border:1px solid rgba(0,0,0,.15);object-fit:cover';
  const meta=document.createElement('span');meta.className='raf-proof-meta';meta.style.cssText='font-size:.85em;opacity:.85';
  const replace=document.createElement('button');replace.type='button';replace.className='raf-proof-replace';replace.textContent='استبدال الصورة';
  replace.style.cssText='padding:6px 10px;border:1px solid currentColor;border-radius:10px;background:transparent;font:inherit;cursor:pointer';
  preview.append(img,meta,replace);pick.after(preview);
  const showProof=()=>{const f=field.files&&field.files[0];if(!f){preview.hidden=true;img.removeAttribute('src');meta.textContent='';return}preview.hidden=false;if(String(f.type||'').startsWith('image/'))img.src=URL.createObjectURL(f);else img.removeAttribute('src');meta.textContent=(f.name||'صورة الإيصال')+' · '+Math.max(1,Math.round(Number(f.size||0)/1024))+' ك.ب'};
  field.addEventListener('change',()=>{field.setCustomValidity('');showProof()});
  field.addEventListener('invalid',()=>field.setCustomValidity('ارفع صورة إيصال الدفع قبل تأكيد الطلب.'));
  pick.addEventListener('click',()=>field.click());
  replace.addEventListener('click',()=>{try{field.value=''}catch(_){}showProof();field.click()});
  showProof();
  function replacements(){for(const form of document.querySelectorAll('[data-resubmit-payment]')){if(form.dataset.syntheticBound)continue;form.dataset.syntheticBound='1';const input=form.querySelector('input[type=file]');if(!input)continue;input.hidden=true;const button=document.createElement('button');button.type='button';button.textContent='تجهيز إيصال بديل اصطناعي فقط';input.after(button);button.addEventListener('click',async()=>{const dt=new DataTransfer();dt.items.add(await fixture());input.files=dt.files;button.textContent='تم تجهيز الإيصال الاصطناعي ✓'});}}
  replacements();new MutationObserver(replacements).observe(document.querySelector('#accountOrders')||document.body,{childList:true,subtree:true});
 }
 window.RAF_PRIVATE_RECEIPTS={upload,fixture};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
