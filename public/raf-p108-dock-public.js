/* Floating shelf on the customer page and the third TEST preview; client storage is not cross-device sync. */
(()=>{'use strict';
 const C=window.RAF_GLASS_DOCK_CORE;if(!C)return;
 const env=()=>window.RAF_TEST_MODE?'TEST':'LIVE';const key=()=>C.KEY+env();
 const get=()=>{try{return C.normalize(JSON.parse(localStorage.getItem(key())||localStorage.getItem(C.KEY+'LIVE')||'null'))}catch(_){return C.normalize({})}};
 const spotKey=()=>`raf-glass-dock-custom-position:${env()}`;
 // Per-account display preference is device-local; never changes the owner's global settings.
 const customerKey=()=>{const id=localStorage.getItem('el3rab-v2-customer-session');return `raf-glass-dock-skin:${env()}:${id?'account:'+encodeURIComponent(id):'guest'}`};
 const personalSkin=()=>{try{const saved=localStorage.getItem(customerKey());return C.SKINS.some(row=>row.id===saved)?saved:null}catch(_){return null}};
 const shelf=document.createElement('aside');shelf.id='rafGlassDock';shelf.className='raf-glass-dock';shelf.setAttribute('aria-label','اختصارات المكتبة');shelf.dir='rtl';
 const dragBtn=document.createElement('button');dragBtn.type='button';dragBtn.className='raf-gd-drag';dragBtn.setAttribute('aria-label','اسحب لتحريك رف الاختصارات');dragBtn.title='اسحب الرف إلى مكان آخر';dragBtn.textContent='⠿';
 const icons=document.createElement('nav');icons.className='raf-gd-icons';icons.setAttribute('aria-label','خمسة اختصارات قابلة للتخصيص');
 const chips=document.createElement('nav');chips.className='raf-gd-shortcuts';chips.setAttribute('aria-label','اختصارات أقسام قابلة للتمرير');
 const toggle=document.createElement('button');toggle.type='button';toggle.className='raf-gd-through';toggle.title='Click Through: تمرير النقرات إلى الموقع خلف الرف';toggle.textContent='Click Through';toggle.setAttribute('aria-pressed','false');
 const restore=document.createElement('button');restore.type='button';restore.className='raf-gd-restore';restore.hidden=true;restore.textContent='إيقاف Click Through';restore.title='زر التحكم يظل متاحًا فوق الرف حتى لو كنت تمرر النقرات';
 const settings=document.createElement('button');settings.type='button';settings.className='raf-gd-settings';settings.textContent='⚙';settings.title='تغيير شكل الرف لنفسك';settings.setAttribute('aria-label','تغيير شكل الرف');settings.setAttribute('aria-expanded','false');
 const picker=document.createElement('div');picker.className='raf-gd-skin-picker';picker.hidden=true;picker.setAttribute('role','group');picker.setAttribute('aria-label','اختر تصميم رف الاختصارات');
 const pickerTitle=document.createElement('strong');pickerTitle.textContent='شكل الرف عندك';picker.append(pickerTitle);
 for(const row of C.SKINS){const button=document.createElement('button');button.type='button';button.dataset.skin=row.id;button.textContent=row.label;picker.append(button)}
 const resetSkin=document.createElement('button');resetSkin.type='button';resetSkin.dataset.resetSkin='true';resetSkin.textContent='الرجوع لشكل الإدارة الافتراضي';picker.append(resetSkin);
 const controls=document.createElement('div');controls.className='raf-gd-controls';controls.append(toggle,settings);shelf.append(dragBtn,icons,chips,controls,picker);let cfg=C.normalize({}),through=false;
 function clampPosition(){if(shelf.dataset.position!=='custom')return;try{const p=JSON.parse(localStorage.getItem(spotKey())||'null');if(!p)return;const x=Math.max(6,Math.min(innerWidth-shelf.offsetWidth-6,Number(p.x)||6)),y=Math.max(6,Math.min(innerHeight-shelf.offsetHeight-6,Number(p.y)||6));shelf.style.left=x+'px';shelf.style.top=y+'px'}catch(_){}}
 function setThrough(next){through=Boolean(next);shelf.classList.toggle('raf-gd-pass-through',through);toggle.setAttribute('aria-pressed',String(through));restore.hidden=!through;restore.setAttribute('aria-pressed',String(through));restore.textContent=through?'إيقاف Click Through':'تشغيل Click Through'}
 function locationChange(){shelf.dataset.position=cfg.position;if(cfg.position!=='custom'){shelf.style.left='';shelf.style.top='';}else clampPosition();}
 function updateSkin(){const applied=personalSkin()||cfg.skin;shelf.dataset.skin=applied;picker.querySelectorAll('[data-skin]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.skin===applied)))}
 settings.addEventListener('click',()=>{picker.hidden=!picker.hidden;settings.setAttribute('aria-expanded',String(!picker.hidden))});
 picker.addEventListener('click',e=>{const target=e.target.closest('button');if(!target)return;try{if(target.dataset.resetSkin)localStorage.removeItem(customerKey());else if(C.SKINS.some(row=>row.id===target.dataset.skin))localStorage.setItem(customerKey(),target.dataset.skin);updateSkin()}catch(_){pickerTitle.textContent='تعذر حفظ الشكل على هذا الجهاز'}picker.hidden=true;settings.setAttribute('aria-expanded','false')});
 document.addEventListener('click',e=>{if(!shelf.contains(e.target)){picker.hidden=true;settings.setAttribute('aria-expanded','false')}});
 function render(){cfg=get();shelf.hidden=!cfg.enabled;if(shelf.hidden){setThrough(false);return}icons.replaceChildren();cfg.items.forEach((item,i)=>{if(!item.enabled)return;const a=document.createElement('a');a.className='raf-gd-icon';a.href=item.url;a.title=item.name;a.setAttribute('aria-label',item.name);a.dataset.shortcut=String(i);if(item.url==='#cart'){a.href='#cart';a.addEventListener('click',e=>{const cart=document.getElementById('cartOpen');if(cart){e.preventDefault();cart.click();}})}if(/^https:\/\//.test(item.url)){a.target='_blank';a.rel='noopener noreferrer'}const icon=item.image?document.createElement('img'):document.createElement('span');if(item.image){icon.src=item.image;icon.alt='';icon.loading='lazy'}else{icon.textContent=item.icon;icon.setAttribute('aria-hidden','true')}const name=document.createElement('span');name.className='raf-gd-name';name.textContent=item.name;a.append(icon,name);icons.append(a)});chips.replaceChildren();chips.hidden=!cfg.shortcuts;if(cfg.shortcuts){const links=[...document.querySelectorAll('.desktop-nav a')].slice(0,9);links.forEach(a=>{const b=document.createElement('a');b.href=a.getAttribute('href')||'/';b.textContent=a.textContent.trim();chips.append(b)})}locationChange();updateSkin();setThrough(through)}
 toggle.addEventListener('click',()=>setThrough(!through));restore.addEventListener('click',()=>setThrough(false));
 let drag=null;
 dragBtn.addEventListener('pointerdown',e=>{if(e.button!==0||through)return;e.preventDefault();const r=shelf.getBoundingClientRect();drag={x:e.clientX-r.left,y:e.clientY-r.top,id:e.pointerId};dragBtn.setPointerCapture(e.pointerId);shelf.dataset.position='custom';shelf.style.left=r.left+'px';shelf.style.top=r.top+'px';shelf.classList.add('dragging')});
 dragBtn.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const x=Math.max(6,Math.min(innerWidth-shelf.offsetWidth-6,e.clientX-drag.x)),y=Math.max(6,Math.min(innerHeight-shelf.offsetHeight-6,e.clientY-drag.y));shelf.style.left=x+'px';shelf.style.top=y+'px'});
 function endDrag(){if(!drag)return;drag=null;shelf.classList.remove('dragging');try{localStorage.setItem(spotKey(),JSON.stringify({x:parseInt(shelf.style.left,10)||6,y:parseInt(shelf.style.top,10)||6}))}catch(_){}}
 dragBtn.addEventListener('pointerup',endDrag);dragBtn.addEventListener('pointercancel',endDrag);
 window.addEventListener('resize',clampPosition,{passive:true});window.addEventListener('storage',e=>{if(e.key===key()||e.key===C.KEY+'LIVE')render();else if(e.key===customerKey()||e.key==='el3rab-v2-customer-session')updateSkin()});document.addEventListener('raf:glass-dock-changed',render);
 function init(){if(document.getElementById(shelf.id))return;document.body.append(shelf,restore);render();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 window.RAF_GLASS_DOCK={render,setThrough,updateSkin};
})();
