/* Patch 109 — local admin save feedback. Does not claim success until the
 * existing admin emits its persisted-history event. Error bubble uses the top
 * layer so it stays visible above dialogs and under browser zoom. */
(()=>{'use strict';if(!document.body.classList.contains('admin-body'))return;
 const feedback=document.createElement('div');feedback.id='rafP109SaveFeedback';feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');feedback.hidden=true;document.body.append(feedback);
 const error=document.createElement('div');error.id='rafP109ErrorOverlay';error.setAttribute('popover','manual');error.setAttribute('role','alert');error.innerHTML='<strong>حدث خطأ في لوحة الإدارة</strong><p></p><button type="button" aria-label="إغلاق رسالة الخطأ">إغلاق</button>';document.body.append(error);
 error.querySelector('button').addEventListener('click',()=>error.hidePopover?.());
 let active=null,timer=0,hideTimer=0;
 function locate(button){const r=button.getBoundingClientRect(),width=Math.min(340,innerWidth-20);feedback.style.width=width+'px';feedback.style.left=Math.max(8,Math.min(innerWidth-width-8,r.left+r.width/2-width/2))+'px';feedback.style.top=Math.max(8,Math.min(innerHeight-85,r.bottom+8))+'px'}
 function say(text,kind='pending'){if(!active?.isConnected)return;locate(active);feedback.textContent=text;feedback.dataset.kind=kind;feedback.hidden=false;clearTimeout(hideTimer);hideTimer=setTimeout(()=>{feedback.hidden=true;active=null},kind==='pending'?6000:3200)}
 const saveButton=el=>{const b=el.closest?.('button[type=submit],button[data-action*=save],button[id*=Save],button[id*=save]');return b&&b.closest('.admin-panel')?b:null};
 function arm(button){if(!button||button.disabled||!button.getClientRects().length||!navigator.userActivation?.isActive)return;feedback.dataset.trigger=button.id||button.textContent.slice(0,60);active=button;say('جارٍ التحقق من التغييرات والحفظ…','pending');clearTimeout(timer);timer=setTimeout(()=>{if(active===button)say('لم يصل تأكيد الحفظ. راجع رسالة الخطأ أو حالة النموذج.','warning')},3600)}
 document.addEventListener('click',e=>{if(!e.isTrusted)return;const button=saveButton(e.target);if(button)arm(button)},true);
 document.addEventListener('submit',e=>{if(!e.isTrusted)return;const button=e.submitter||e.target.querySelector('button[type=submit]');if(e.target.closest('.admin-panel'))arm(button)},true);
 document.addEventListener('raf:history-event',e=>{if(!active)return;clearTimeout(timer);const msg=String(e.detail?.message||'تم تسجيل عملية حفظ في الإدارة.');say('وصل إشعار بحفظ عملية في الإدارة؛ تحقق من التعديل المطلوب: '+msg.slice(0,115),'warning')});
 for(const name of ['raf:catalog-saved','raf:settings-saved','raf:staff-saved'])document.addEventListener(name,e=>{if(!active)return;clearTimeout(timer);say(e.detail?.message||'اتحفظ على الخادم.','success')});
 document.addEventListener('raf:save-failed',e=>{if(!active)return;clearTimeout(timer);say(e.detail?.message||'الخادم لم يحفظ التعديل.','error')});
 function showError(message,source,line){const detail=[String(message||'خطأ غير محدد').slice(0,180),source?String(source).split('/').pop().split('?')[0]:'',Number.isFinite(Number(line))&&Number(line)>0?'سطر '+Math.trunc(Number(line)):''].filter(Boolean).join(' · ');error.querySelector('p').textContent=detail;try{if(!error.matches(':popover-open'))error.showPopover()}catch{error.style.display='block'}if(active){clearTimeout(timer);say('الحفظ لم يتأكد. راجع رسالة الخطأ.','error')}}
 window.addEventListener('error',e=>{if(e.target!==window&&e.target?.tagName){showError('فشل تحميل '+e.target.tagName,e.target.src||e.target.href,0);return}showError(e.message,e.filename,e.lineno)},true);
 window.addEventListener('unhandledrejection',e=>{const err=e.reason||{};window.RAF_LAST_ASYNC_ERROR={message:err.message,stack:err.stack};showError(err.message||'فشل إجراء في الخلفية','','')});
 // On mobile the admin remains functional but all expensive decorative motion is off.
})();
