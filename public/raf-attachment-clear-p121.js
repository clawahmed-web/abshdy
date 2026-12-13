/* Patch 121: Remove a selected attachment before saving/submitting it.
   This never deletes a previously uploaded server/IndexedDB asset. */
(()=>{'use strict';
  const attached=new WeakSet();
  const filename=file=>String(file?.name||'').replace(/[\x00-\x1f]/g,'').slice(0,100);
  function attach(input){
    if(!(input instanceof HTMLInputElement)||input.type!=='file'||attached.has(input))return;
    attached.add(input);
    const wrap=document.createElement('span');wrap.className='raf-attachment-clear';
    const desc=document.createElement('span');desc.className='raf-attachment-filename';desc.setAttribute('aria-live','polite');
    const clear=document.createElement('button');clear.type='button';clear.className='raf-attachment-clear-btn';clear.textContent='إزالة المرفق';
    clear.setAttribute('aria-label','إزالة الملف المحدد من هذا الحقل');
    clear.addEventListener('click',()=>{
      if(input.disabled)return;
      // Clearing a file input resets only the UNSAVED user selection.
      input.value='';input.dispatchEvent(new Event('change',{bubbles:true}));
    });
    const sync=()=>{
      const count=input.files?.length||0;
      wrap.hidden=count===0;
      desc.textContent=count===1?filename(input.files[0]):count>1?`${count} ملفات محددة`:'';
    };
    input.insertAdjacentElement('afterend',wrap);wrap.append(desc,clear);
    input.addEventListener('change',sync);sync();
  }
  function scan(root=document){
    if(root.nodeType===1&&root.matches?.('input[type="file"]'))attach(root);
    root.querySelectorAll?.('input[type="file"]').forEach(attach);
  }
  function start(){scan();
    // Dynamic forms create inputs after page load. Register lazily on focus/change,
    // avoiding a whole-page MutationObserver that would slow the admin editor.
    document.addEventListener('focusin',e=>attach(e.target),true);
    document.addEventListener('pointerdown',e=>attach(e.target),true);
    document.addEventListener('change',e=>attach(e.target),true);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
