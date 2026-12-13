/* Patch 106 — editorial reading-level labels. Never infer ages/skills without staff supplied metadata. */
(()=>{'use strict';const dataKey='el3rab-v2-site-data',levels={beginner:'مبتدئ',intermediate:'متوسط',advanced:'متقدم',young:'لليافعين',children:'للأطفال'};
 const section=document.getElementById('catalog'),grid=document.getElementById('catalogGrid');if(!section||!grid)return;
 const select=document.createElement('select');select.id='rafReadingLevelFilter';select.setAttribute('aria-label','تصفية الكتب بحسب مستوى القراءة');select.innerHTML='<option value="">كل مستويات القراءة</option><option value="beginner">مبتدئ</option><option value="intermediate">متوسط</option><option value="advanced">متقدم</option><option value="young">لليافعين</option><option value="children">للأطفال</option><option value="unknown">غير محدد</option>';
 const label=document.createElement('label');label.className='raf-reading-guide-filter';label.textContent='مستوى القراءة';label.append(select);const heading=section.querySelector('.section-heading');(heading||section).append(label);
 let index=new Map(),pending=false;
 function reload(){try{const data=JSON.parse(localStorage.getItem(dataKey)||'{}');index=new Map((Array.isArray(data.products)?data.products:[]).map(b=>[String(b.id),b.readingLevel||'']))}catch{index=new Map()}}
 function update(){pending=false;const chosen=select.value;for(const card of document.querySelectorAll('.book-card[data-book]')){const level=index.get(card.dataset.book)||'',holder=card.querySelector('.raf-reading-level');if(levels[level]){if(!holder){const tag=document.createElement('small');tag.className='raf-reading-level';tag.textContent='مستوى القراءة: '+levels[level];(card.querySelector('h3')||card).after(tag)}else holder.textContent='مستوى القراءة: '+levels[level]}else holder?.remove();
   if(grid.contains(card)){card.hidden=!!chosen&&(chosen==='unknown'?!!level:level!==chosen)}
  }}
 function schedule(){if(pending)return;pending=true;requestAnimationFrame(update)}
 select.addEventListener('change',schedule);window.addEventListener('storage',e=>{if(e.key===dataKey){reload();schedule()}});
 new MutationObserver(schedule).observe(grid,{childList:true,subtree:true});reload();schedule();
})();
