/* p174: optional price-difference field on the barter form (item 24) */
(()=>{'use strict';
const ID='rafTradePriceDiff';
function apply(){
  const d=document.getElementById('serviceDialog');
  if(!d||d.dataset.service!=='trade')return;
  const host=d.querySelector('#serviceFields');if(!host||host.querySelector('#'+ID))return;
  const label=document.createElement('label');
  label.id=ID;
  label.innerHTML='\u0641\u0631\u0642 \u0627\u0644\u0633\u0639\u0631 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a) \u2014 \u0644\u0648 \u0643\u062a\u0627\u0628\u0643 \u0623\u063a\u0644\u0649 \u0623\u0648 \u0623\u0631\u062e\u0635<small style="display:block;opacity:.75;font-size:12px">\u0627\u0643\u062a\u0628 \u0627\u0644\u0641\u0631\u0642 \u0628\u0627\u0644\u062c\u0646\u064a\u0647 \u0623\u0648 \u0633\u064a\u0628\u0647 \u0641\u0627\u0636\u064a \u0644\u0648 \u0645\u0641\u064a\u0634 \u0641\u0631\u0642</small>';
  const input=document.createElement('input');
  input.type='number';input.name='priceDifference';input.min='0';input.step='1';input.inputMode='numeric';input.placeholder='\u0645\u062b\u0627\u0644: 50';
  label.append(input);
  host.append(label);
}
document.addEventListener('click',e=>{if(e.target.closest('[data-service="trade"]'))setTimeout(apply,80)},true);
try{new MutationObserver(()=>{const d=document.getElementById('serviceDialog');if(d&&d.open&&d.dataset.service==='trade')apply()}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open']})}catch(_){}
if(document.readyState!=='loading')apply();else document.addEventListener('DOMContentLoaded',apply);
})();
