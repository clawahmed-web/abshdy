/* p175: the wanted book on the barter form is optional (item 24) */
(()=>{'use strict';
function apply(){
  const d=document.getElementById('serviceDialog');
  if(!d||d.dataset.service!=='trade')return;
  const wanted=d.querySelector('#serviceFields [name="wanted"]');
  if(!wanted)return;
  if(wanted.required)wanted.required=false;
  const label=wanted.closest('label');
  if(label&&!label.dataset.rafOptional){label.dataset.rafOptional='1';
    const note=document.createElement('small');
    note.textContent='\u0627\u062e\u062a\u064a\u0627\u0631\u064a \u2014 \u0633\u064a\u0628\u0647 \u0641\u0627\u0636\u064a \u0644\u0648 \u0645\u0634 \u0639\u0627\u064a\u0632 \u062a\u062d\u062f\u062f \u0643\u062a\u0627\u0628 \u0645\u0642\u0627\u0628\u0644';
    note.style.cssText='display:block;opacity:.75;font-size:12px';
    label.append(note);}
}
document.addEventListener('click',e=>{if(e.target.closest('[data-service="trade"]'))setTimeout(apply,90)},true);
try{new MutationObserver(()=>{const d=document.getElementById('serviceDialog');if(d&&d.open&&d.dataset.service==='trade')apply()}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open']})}catch(_){}
if(document.readyState!=='loading')apply();else document.addEventListener('DOMContentLoaded',apply);
})();
