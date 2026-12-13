/* Patch 106: optional CSS 3D reading shelf. Never mutates catalogue or book records. */
(()=>{'use strict';const grid=document.getElementById('catalogGrid'),section=document.getElementById('catalog');if(!grid||!section)return;
 const key=(window.RAF_TEST_MODE?'raf-test-3d-view:':'raf-3d-view:')+(localStorage.getItem('el3rab-v2-customer-session')||'guest');
 const toggle=document.createElement('button');toggle.type='button';toggle.className='raf-shelf-3d-toggle';toggle.setAttribute('aria-controls','catalogGrid');toggle.textContent='▤ عرض الكتب على رف 3D';const intro=section.querySelector('.section-heading')||section;intro.append(toggle);
 function set(active){grid.classList.toggle('raf-3d-shelf',active);toggle.setAttribute('aria-pressed',String(active));toggle.textContent=active?'▦ عرض الكروت العادية':'▤ عرض الكتب على رف 3D';}
 try{set(localStorage.getItem(key)==='true')}catch(_){set(false)}
 toggle.addEventListener('click',()=>{const state=!grid.classList.contains('raf-3d-shelf');set(state);try{localStorage.setItem(key,String(state))}catch(_){}});
 window.addEventListener('storage',e=>{if(e.key===key)set(e.newValue==='true')});
})();
