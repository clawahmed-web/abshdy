/* Scenario editor simplification: keeps title, dialogue, images, path and choices on top;
   the technical settings (effect, cracks, repair, penalties, punishment) go into one folded "advanced" box.
   Elements are only moved, so ids, values and saving stay exactly as they were. */
(function(){
  'use strict';
  var ADV=['p115Effect','p115Cracks','p115Repair','p115Wrong','p115Punish'];
  function wrap(){
    var host=document.getElementById('p115SceneForm');if(!host)return;
    var first=document.getElementById(ADV[0]);if(!first||host.querySelector('details.raf-adv'))return;
    var grid=first.closest('.p115-grid');if(!grid)return;
    var d=document.createElement('details');d.className='raf-adv';d.style.cssText='grid-column:1/-1;margin:.4rem 0;padding:.5rem;border:1px dashed #a78a61;border-radius:8px';
    var s=document.createElement('summary');s.textContent='إعدادات متقدمة (الحركة، التشقق، العقوبات) - مش لازم تلمسها';s.style.cursor='pointer';
    d.appendChild(s);
    var box=document.createElement('div');box.className='p115-grid';box.style.marginTop='.5rem';d.appendChild(box);
    ADV.forEach(function(id){var el=document.getElementById(id),l=el&&el.closest('label');if(l)box.appendChild(l)});
    grid.appendChild(d);
    var tip=document.createElement('p');tip.className='p115-note';tip.textContent='للمشهد البسيط: اكتب العنوان والحوار وضيف صورة. لو عايز اختيارات اختار "اختيارات متفرعة".';
    grid.parentNode.insertBefore(tip,grid);
  }
  var t=0;
  new MutationObserver(function(){clearTimeout(t);t=setTimeout(wrap,50)}).observe(document.documentElement,{childList:true,subtree:true});
  wrap();
})();
