/* Patch 110 - adds optional QR display to existing issued library card, with no changes to membership/issuance logic. */
(function(root){'use strict';
  if(!root.document)return;
  root.document.addEventListener('click',function(e){
    const generate=e.target.closest('[data-raf-card-qr]');
    if(generate){const wrapper=generate.closest('.raf-library-card'),target=wrapper&&wrapper.querySelector('[data-raf-card-qr-result]');if(!target)return;
      if(!target.hidden){target.hidden=true;generate.setAttribute('aria-expanded','false');generate.textContent='Generate QR';return;}
      try{const code=generate.getAttribute('data-raf-card-qr');const qr=root.RAF_QR_CORE.canvas(root.RAF_QR_CORE.makePayload('member',{code}),720);target.innerHTML='';const label=root.document.createElement('p');label.textContent='كود العضوية — للعرض فقط، ليس إثبات صلاحية مستقلًا';qr.setAttribute('role','img');qr.setAttribute('aria-label','QR لكود الكارت');qr.className='raf-member-qr-canvas';const download=root.document.createElement('button');download.type='button';download.textContent='تنزيل QR';download.addEventListener('click',()=>root.RAF_QR_CORE.downloadCanvas(qr,'library-card-qr.png'));target.append(qr,label,download);target.hidden=false;generate.setAttribute('aria-expanded','true');generate.textContent='Hide QR';}
      catch(err){target.textContent=err.message||'تعذر توليد الكود';target.hidden=false;}
    }
  });
})(typeof window!=='undefined'?window:globalThis);
