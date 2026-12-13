/* Explicitly public bulletins only; never read private team notes, employee chat, or employee copies. */
(()=>{'use strict';
 const core=window.RAF_TEAM_NOTES_CORE;if(!core)return;
 const key=core.keys(!!window.RAF_TEST_MODE).public;
 const read=()=>{try{const rows=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(rows)?rows:[]}catch{return[]}};
 const session=()=>localStorage.getItem('el3rab-v2-customer-session')||'';
 const noteKey=()=> (window.RAF_TEST_MODE?'raf-test-customer-notes-v1:':'raf-customer-notes-v1:')+(session()||'guest');
 const takenKey=()=> (window.RAF_TEST_MODE?'raf-test-':'')+'raf-bulletins-taken:'+session();
 const taken=()=>{try{return [...JSON.parse(localStorage.getItem(takenKey())||'[]'),...JSON.parse(localStorage.getItem(noteKey())||'[]').map(x=>x.sourceNoteId)].filter(Boolean)}catch{return[]}};
 function render(){const hidden=new Set(taken());const rows=read().filter(n=>!hidden.has(n.id)&&n?.visibility==='public'&&/^[a-zA-Z][\w-]{1,99}$/.test(n.section)).slice(-100);
  document.querySelectorAll('.raf-public-bulletin[data-raf-public-note]').forEach(el=>el.remove());
  for(const n of rows){const host=document.getElementById(n.section);if(!host||!host.matches('section,article,main,div'))continue;
   const card=document.createElement('aside');card.className='raf-public-bulletin';card.dataset.rafPublicNote=n.id||'';card.setAttribute('aria-label','نشرة عامة من المكتبة');
   card.append(Object.assign(document.createElement('strong'),{textContent:String(n.title||'نشرة المكتبة').slice(0,100)}),Object.assign(document.createElement('p'),{textContent:String(n.text||'').slice(0,5000)}));
   if(typeof n.image==='string'&&/^data:image\/(?:webp|jpeg|png);base64,/.test(n.image)){const im=document.createElement('img');im.src=n.image;im.alt='صورة النشرة';im.loading='lazy';card.append(im)}
   const reference=n.reference?.url?core.safeUrl(n.reference.url,document.baseURI):'';if(reference){const a=document.createElement('a');a.href=reference;a.textContent='شوف الكتاب أو المنتج';card.append(a)}
   const pin=document.createElement('span');pin.className='raf-bulletin-pin';pin.setAttribute('aria-hidden','true');card.prepend(pin);
   const take=document.createElement('button');take.type='button';take.className='raf-bulletin-take';take.textContent='اسحب الورقة إلى نوتتي';card.append(take);const status=document.createElement('small');status.setAttribute('role','status');card.append(status);
   function pull(){if(!card.isConnected)return;const result=window.RAF_CUSTOMER_NOTES?.takePublic(n);if(!result?.ok){status.textContent=result?.error||'افتح دفتر الملاحظات أولًا.';return}try{localStorage.setItem(takenKey(),JSON.stringify([...new Set([...taken(),n.id])]))}catch{}fetch('/api/notes/event',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:n.id,action:'save'})}).catch(()=>{});card.remove();document.dispatchEvent(new CustomEvent('raf:bulletin-taken',{detail:{id:n.id}}))}
   take.onclick=pull;let start=null;take.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY};take.setPointerCapture(e.pointerId)});take.addEventListener('pointerup',e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>35){pull();e.preventDefault()}start=null});
   const view=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){const seen='raf-note-seen:'+n.id+':'+new Date().toISOString().slice(0,10);if(!sessionStorage.getItem(seen)){sessionStorage.setItem(seen,'1');fetch('/api/notes/event',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:n.id,action:'view'})}).catch(()=>{})}view.disconnect()}},{threshold:.5});view.observe(card);
   const pos=n.placement||'start';card.classList.add('raf-public-bulletin--'+(pos==='left'||pos==='right'?pos:'inline'));
   /* final: notes are folded by default (small pinned paper). A click unfolds/folds it. n.open===true keeps it open. */
   if(!document.getElementById('rafFoldCss')){const st=document.createElement('style');st.id='rafFoldCss';st.textContent='.raf-public-bulletin.is-folded{width:auto;max-width:150px;padding:8px 12px 6px;gap:0;cursor:pointer;transform-origin:top center}.raf-public-bulletin.is-folded>:not(.raf-bulletin-pin):not(.raf-fold-chip){display:none!important}.raf-fold-chip{font:inherit;font-size:12px;background:none;border:0;padding:4px 0 0;cursor:pointer;color:#493822}.raf-public-bulletin:not(.is-folded) .raf-fold-chip{align-self:flex-end;font-size:11px;opacity:.7}';document.head.appendChild(st)}
   if(n.open!==true)card.classList.add('is-folded');
   {const chip=document.createElement('button');chip.type='button';chip.className='raf-fold-chip';const sync=()=>{chip.textContent=card.classList.contains('is-folded')?'ورقة مطوية':'اطوِ الورقة';chip.setAttribute('aria-expanded',String(!card.classList.contains('is-folded')))};sync();chip.onclick=e=>{e.stopPropagation();card.classList.toggle('is-folded');sync()};card.addEventListener('click',()=>{if(card.classList.contains('is-folded')){card.classList.remove('is-folded');sync()}});card.append(chip)}
   if(pos==='free'){
     if(getComputedStyle(host).position==='static')host.style.position='relative';
     card.style.position='absolute';card.style.left=Math.max(5,Math.min(95,Number(n.x)||50))+'%';
     card.style.top=Math.max(5,Math.min(95,Number(n.y)||20))+'%';card.style.transform='translate(-50%,-50%)';card.style.zIndex='2';host.appendChild(card);
   }else if(pos==='end')host.appendChild(card);else host.insertBefore(card,host.firstChild);
  }
 }
 let pending=false;
 function schedule(){if(pending)return;pending=true;setTimeout(()=>{pending=false;render()},250)}
 window.addEventListener('storage',e=>{if(e.key===key)schedule()});
 document.addEventListener('raf:page-changed',schedule);document.addEventListener('raf:customer-session-changed',schedule);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',schedule,{once:true});else schedule();
})();
