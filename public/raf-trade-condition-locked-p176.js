/* p176: the copy condition on the barter form is not editable by the customer (item 24) */
(()=>{'use strict';
function apply(){
  const d=document.getElementById('serviceDialog');
  if(!d||d.dataset.service!=='trade')return;
  const host=d.querySelector('#serviceFields');if(!host)return;
  const field=host.querySelector('[name="condition"]');
  if(!field)return;
  const label=field.closest('label')||field;
  const note=document.createElement('p');
  note.className='raf-trade-condition-note';
  note.textContent='\u062d\u0627\u0644\u0629 \u0627\u0644\u0646\u0633\u062e\u0629 \u0628\u062a\u062a\u062d\u062f\u062f \u0645\u0646 \u0627\u0644\u0645\u0643\u062a\u0628\u0629 \u0648\u0642\u062a \u0627\u0644\u0645\u0631\u0627\u062c\u0639\u0629\u060c \u0645\u0634 \u0645\u0646 \u0627\u0644\u0646\u0645\u0648\u0630\u062c.';
  note.style.cssText='margin:0;font-size:12px;opacity:.75;line-height:1.7';
  label.replaceWith(note);
}
document.addEventListener('click',e=>{if(e.target.closest('[data-service="trade"]'))setTimeout(apply,90)},true);
try{new MutationObserver(()=>{const d=document.getElementById('serviceDialog');if(d&&d.open&&d.dataset.service==='trade')apply()}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open']})}catch(_){}
if(document.readyState!=='loading')apply();else document.addEventListener('DOMContentLoaded',apply);
})();
