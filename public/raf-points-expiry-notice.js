(function(){'use strict';
/* Account points: shows the expiry notice only when the owner has switched expiry on.
   Reads /api/b/account/points-expiry; never changes a balance. */
const view=document.getElementById('rafServerView');if(!view)return;
let shown=null;
async function check(){
 if(!document.body.contains(view))return;
 let d;try{const r=await fetch('/api/b/account/points-expiry',{credentials:'same-origin',cache:'no-store'});if(!r.ok)return;d=await r.json()}catch(e){return}
 if(!d||!d.enabled)return;
 const txt=(document.getElementById('rafServerView')||{}).innerText||'';
 if(!/نقاط|النقاط/.test(txt))return;
 const parts=[];
 if(d.expiringSoon>0)parts.push(d.expiringSoon+' نقطة هتنتهي خلال '+d.noticeDays+' يوم');
 if(d.overdue>0)parts.push(d.overdue+' نقطة عدّت مدة صلاحيتها ومحتاجة مراجعة الإدارة');
 if(!parts.length)return;
 const key=parts.join('|');if(shown===key)return;shown=key;
 document.querySelectorAll('[data-raf-expiry-note]').forEach(n=>n.remove());
 const p=document.createElement('p');
 p.dataset.rafExpiryNote='1';p.className='form-note';p.style.cssText='border:1px dashed var(--line,#cdb996);border-radius:10px;padding:10px;margin:10px 0;background:#fffdf6';
 p.textContent='صلاحية النقاط: '+parts.join(' · ');
 view.prepend(p);
}
new MutationObserver(()=>{shown=null;check()}).observe(view,{childList:true});
setTimeout(check,1500);
})();
