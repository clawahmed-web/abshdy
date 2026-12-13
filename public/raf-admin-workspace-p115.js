/* Responsive per-account workspace for existing admin cards, non-destructive.
   Keeps forms/events in place, allows collapse, sizes, moving within panel. */
(()=>{'use strict';
 const pages=Array.from(document.querySelectorAll('.admin-panel'));
 const env=(window.RAF_TEST_MODE||new URLSearchParams(location.search).has('raf_test'))?'TEST':'LIVE';
 const actor=()=>{const auth=window.RAF_TEST_ADMIN_AUTH;return auth?.role==='employee'?'employee:'+String(auth.employeeId||'unknown').slice(0,64):'owner'};
 const storageKey=()=>`el3rab-v2-admin-card-layout-p115:${env}:${actor()}`;
 const readConfig=()=>{try{return JSON.parse(localStorage.getItem(storageKey())||'{}')||{}}catch(_){return {}}};
 let config=readConfig();
 const clampName=text=>String(text||'').trim().slice(0,45);
 const save=()=>{try{localStorage.setItem(storageKey(),JSON.stringify(config))}catch(_){status.textContent='تعذر حفظ التنظيم؛ مساحة المتصفح قد تكون ممتلئة.'}};
 const toolbarClass='p115-card-tools',sizes={full:'كامل',half:'نصف',third:'ثلث'};
 const root=document.querySelector('.admin-content')||document.body;
 const bar=document.createElement('section');bar.className='p115-workspace-bar';bar.setAttribute('aria-label','تنظيم لوحة الإدارة');
 bar.innerHTML='<label><input type="checkbox" id="p115LayoutEdit"> وضع تنظيم الأقسام</label><button type="button" id="p115ExpandAll">توسيع الكل</button><button type="button" id="p115RestoreLayout">إعادة التنظيم الافتراضي</button><small id="p115LayoutStatus" role="status">الترتيب والمقاسات خاصين بالمتصفح الحالي، ولا يغيروا بيانات الموقع.</small>';
 root.insertBefore(bar,root.firstChild);const status=bar.querySelector('#p115LayoutStatus');
 const panels=pages.map(panel=>{const children=Array.from(panel.children).filter(c=>c.matches('.admin-card'));
   children.forEach((card,index)=>{const key=panel.id+'::'+(card.id||'card-'+index);card.dataset.p115WorkspaceKey=key;
     const tools=document.createElement('div');tools.className=toolbarClass;tools.hidden=true;
     tools.innerHTML='<span class="p115-card-name"></span><div class="p115-card-actions"><button type="button" data-p115-action="collapse" aria-expanded="true">تصغير المحتوى</button><label>العرض <select aria-label="عرض القسم"><option value="full">كامل</option><option value="half">نصف</option><option value="third">ثلث</option></select></label><button type="button" data-p115-action="up" aria-label="نقل القسم لأعلى">↑</button><button type="button" data-p115-action="down" aria-label="نقل القسم لأسفل">↓</button></div>';
     tools.querySelector('.p115-card-name').textContent=clampName(card.querySelector('h2,h3,legend')?.textContent)||'قسم '+(index+1);
     card.insertBefore(tools,card.firstChild);
     const record=config[key]||{},size=Object.hasOwn(sizes,record.size)?record.size:'full';card.dataset.p115Size=size;card.dataset.p115Collapsed=record.collapsed?'yes':'no';tools.querySelector('select').value=size;
     tools.querySelector('[data-p115-action="collapse"]').textContent=record.collapsed?'توسيع المحتوى':'تصغير المحتوى';tools.querySelector('[data-p115-action="collapse"]').setAttribute('aria-expanded',String(!record.collapsed));
   });
   // Restore order only within contiguous card groups; do not cross headings or panel boundaries.
   let cluster=[];function flush(){if(cluster.length>1){const anchor=cluster[cluster.length-1].nextSibling;const sorted=cluster.slice().sort((a,b)=>(config[a.dataset.p115WorkspaceKey]?.position??cluster.indexOf(a))-(config[b.dataset.p115WorkspaceKey]?.position??cluster.indexOf(b)));sorted.forEach(card=>panel.insertBefore(card,anchor))}cluster=[]}
   Array.from(panel.children).forEach(node=>{if(node.matches('.admin-card'))cluster.push(node);else flush()});flush();
   return panel;
 });
 function update(){const edit=bar.querySelector('#p115LayoutEdit').checked;document.body.classList.toggle('p115-layout-editing',edit);document.body.classList.toggle('p115-layout-enabled',edit||Object.keys(config).length>0);
   panels.forEach(panel=>Array.from(panel.querySelectorAll(':scope > .admin-card > .'+toolbarClass)).forEach(t=>t.hidden=!edit&&t.parentElement.dataset.p115Collapsed!=='yes'));
   status.textContent=edit?'يمكنك تصغير كل قسم وتغيير عرضه ونقله لأعلى أو أسفل داخل الصفحة نفسها.':'الترتيب محفوظ لهذا المتصفح فقط.';
 }
 bar.querySelector('#p115LayoutEdit').addEventListener('change',update);
 function persistPanel(panel){Array.from(panel.children).filter(c=>c.hasAttribute('data-p115-workspace-key')).forEach((card,index)=>{const key=card.dataset.p115WorkspaceKey;config[key]={size:card.dataset.p115Size||'full',collapsed:card.dataset.p115Collapsed==='yes',position:index}});save()}
 document.addEventListener('click',event=>{const button=event.target.closest('[data-p115-action]');if(!button)return;const card=button.closest('[data-p115-workspace-key]'),panel=card?.parentElement;if(!card||!panel)return;
   const action=button.dataset.p115Action;
   if(action==='collapse'){const next=card.dataset.p115Collapsed!=='yes';card.dataset.p115Collapsed=next?'yes':'no';button.textContent=next?'توسيع المحتوى':'تصغير المحتوى';button.setAttribute('aria-expanded',String(!next));}
   else{const peer=action==='up'?card.previousElementSibling:card.nextElementSibling;if(!peer?.hasAttribute('data-p115-workspace-key')){status.textContent='لا يمكن النقل عبر عنوان قسم مختلف؛ انقل الكروت داخل نفس المجموعة.';return}if(action==='up')peer.before(card);else peer.after(card)}
   persistPanel(panel);update();
 });
 document.addEventListener('change',event=>{const sel=event.target.closest('.p115-card-tools select');if(!sel)return;const card=sel.closest('[data-p115-workspace-key]');card.dataset.p115Size=sel.value;persistPanel(card.parentElement);update()});
 bar.querySelector('#p115ExpandAll').onclick=()=>{panels.forEach(panel=>{panel.querySelectorAll(':scope > .admin-card[data-p115-workspace-key]').forEach(card=>{card.dataset.p115Collapsed='no';const btn=card.querySelector('[data-p115-action="collapse"]');if(btn){btn.textContent='تصغير المحتوى';btn.setAttribute('aria-expanded','true')}});persistPanel(panel)});update()};
 bar.querySelector('#p115RestoreLayout').onclick=()=>{if(!confirm('استعادة حجم وترتيب الأقسام في لوحة الإدارة على هذا المتصفح؟'))return;localStorage.removeItem(storageKey());location.reload()};
 // Portable layout is structural-only. No form values, authentication, or customer data.
 const panelIds=()=>new Set(Array.from(document.querySelectorAll('.admin-nav-item')).filter(n=>!n.hidden).map(n=>n.dataset.panel));
 function keysAllowed(){const allowed=panelIds(),found=new Set();pages.forEach(panel=>{if(!allowed.has(panel.id))return;panel.querySelectorAll('[data-p115-workspace-key]').forEach(card=>found.add(card.dataset.p115WorkspaceKey))});return found;}
 function exportLayout(){const valid=keysAllowed();return {schema:1,cards:Object.entries(config).filter(([key])=>valid.has(key)).slice(0,1000).map(([key,row])=>({key,size:sizes[row.size]?row.size:'full',collapsed:!!row.collapsed,position:Number.isInteger(row.position)?row.position:0}))};}
 function importLayout(data){if(!data||data.schema!==1||!Array.isArray(data.cards)||data.cards.length>1000)return {applied:false,reason:'invalid'};
  const valid=keysAllowed(),next={};for(const row of data.cards){if(!row||typeof row.key!=='string'||!valid.has(row.key))continue;
    const size=Object.prototype.hasOwnProperty.call(sizes,row.size)?row.size:'full';const pos=Number(row.position);
    next[row.key]={size,collapsed:row.collapsed===true,position:Number.isFinite(pos)?Math.max(0,Math.min(10000,Math.floor(pos))):0};
  }
  if(!Object.keys(next).length&&data.cards.length)return {applied:false,reason:'incompatible'};
  config=next;save();status.textContent='تم استيراد تنظيم صفحات الإدارة للحساب الحالي. أعد فتح صفحة الإدارة لتطبيق ترتيب الكروت بالكامل.';
  return {applied:true,count:Object.keys(next).length};
 }
 window.RAF_ADMIN_WORKSPACE_P115={exportLayout,importLayout};
 window.addEventListener('raf:admin-authenticated',()=>{config=readConfig();status.textContent='تخطيط الإدارة خاص بالحساب الحالي. يمكن تبادل تصميمه من «منشئ لوحة إدارتي».'});
 update();
})();
