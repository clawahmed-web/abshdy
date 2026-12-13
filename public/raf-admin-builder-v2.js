/* Patch 106 — Real-control admin builder. Moves original controls temporarily; never clones or deletes them. */
(()=>{'use strict';
 const workspace=document.getElementById('workspacePanel'),sidebar=document.querySelector('.admin-sidebar'),nav=document.querySelector('.admin-nav');
 if(!workspace||!sidebar||!nav||document.getElementById('rafControlBuilder'))return;
 const env=(window.RAF_TEST_MODE||new URLSearchParams(location.search).has('raf_test'))?'TEST':'LIVE';
 const actor=()=>{const auth=window.RAF_TEST_ADMIN_AUTH;return auth?.role==='employee'?'employee:'+String(auth.employeeId||'unknown').slice(0,64):'owner'};
 const storeKey=()=>`raf-admin-control-builder-v2:${env}:${actor()}`;
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const state={sections:[],current:null};let dirty=false,drag='',cards=new Map(),anchors=new Map(),legacyWrapped=false,known=false;
 const heading=workspace.querySelector('.admin-section-heading');
 const classic=document.createElement('details');classic.id='rafClassicWorkspace';classic.className='raf-classic-builder';classic.innerHTML='<summary>التصميم السابق — كروت الاختصار والملاحظات (محفوظ بالكامل)</summary>';
 [...workspace.children].filter(x=>x!==heading).forEach(x=>classic.appendChild(x));workspace.append(classic);
 const ui=document.createElement('section');ui.className='raf-control-builder';ui.id='rafControlBuilder';
 ui.innerHTML=`<div class="raf-builder-header"><div><h2>مُنشئ الإدارة — عناصر تحكم حقيقية</h2><p>ابدأ باسم قسم جديد واحفظه، ثم اسحب أدوات التحكم من المكتبة إلى الصفحة الفارغة. تقدر ترجع للإدارة القديمة من القائمة بدون فقدان أي نموذج.</p></div><span>مسودة خاصة بهذا المتصفح · ${env}</span></div>
  <div class="raf-builder-layout"><aside class="raf-builder-library" aria-label="مكتبة جميع أدوات التحكم"><h3>مكتبة التحكمات</h3><label>بحث في الأقسام والتحكمات<input id="rafBuilderSearch" type="search" placeholder="مثلاً: الكتب، التقارير، الكارت"></label><div id="rafBuilderLibrary"></div></aside>
  <div class="raf-builder-editor"><div class="raf-builder-toolbar"><label>اسم القسم الجديد<input id="rafBuilderNewName" maxlength="65" placeholder="مثلاً إدارة الكتب الخاصة بي"></label><button id="rafBuilderAddSection" type="button">حفظ اسم القسم + قسم جديد</button><button id="rafBuilderReset" type="button">تصميم جديد</button><button id="rafBuilderSaveAll" type="button" class="apply-color">حفظ التصميم بالكامل</button><button id="rafBuilderExport" type="button">تصدير تقسيمي</button><label class="raf-builder-import-label">استيراد تقسيم مدير آخر<input id="rafBuilderImport" type="file" accept=".json,application/json" aria-label="اختيار ملف تقسيم الإدارة JSON"></label></div><p class="raf-builder-transfer-hint">ملف التقسيم ينقل ترتيب الأقسام وأدواتها ومقاساتها فقط، ولا ينقل بيانات العملاء أو كلمات المرور أو صلاحيات المدير. الأدوات غير المسموح بها للمستلم لن تظهر.</p><p id="rafBuilderFeedback" role="status" aria-live="polite"></p><div id="rafBuilderCanvas" class="raf-builder-canvas"><p class="raf-builder-empty">الصفحة فاضية. اكتب اسم أول قسم واضغط حفظ الاسم، وبعدها اسحب التحكمات هنا.</p></div></div></div>`;
 workspace.insertBefore(ui,classic);
 const $=s=>ui.querySelector(s),feedback=s=>{$('#rafBuilderFeedback').textContent=s};
 const availablePanelIds=()=>new Set([...nav.querySelectorAll('.admin-nav-item')].filter(x=>!x.hidden).map(x=>x.dataset.panel));
 function discover(){const available=availablePanelIds();cards=new Map();const panels=[...document.querySelectorAll('.admin-panel')].filter(p=>p.id!=='workspacePanel'&&available.has(p.id));
  for(const panel of panels){const panelName=panel.querySelector('h1')?.textContent?.trim()||panel.id;const raw=[...panel.querySelectorAll('.admin-card')].filter(card=>!card.parentElement?.closest('.admin-card'));
   raw.forEach((card,i)=>{const id=panel.id+':'+i,title=(card.querySelector('h2,h3,.admin-card-title')?.textContent||'أداة '+(i+1)).replace(/\s+/g,' ').trim().slice(0,95);cards.set(id,{id,card,panelId:panel.id,panelName,title});});
  }
 }
 function originalAnchor(record){if(anchors.has(record.id))return;const anchor=document.createComment('raf-builder-return:'+record.id);record.card.before(anchor);anchors.set(record.id,{anchor,parent:record.card.parentElement});}
 function restore(){for(const [id,item] of anchors){const card=cards.get(id)?.card;if(!card)continue;if(item.anchor.isConnected)item.anchor.after(card);else if(item.parent.isConnected)item.parent.append(card);}}
 function restoreOnLeave(){if(workspace.hidden)restore();else{if(!known){discover();known=true;updateLibrary()}render();}}
 new MutationObserver(restoreOnLeave).observe(workspace,{attributes:true,attributeFilter:['hidden']});
 function cleanSections(raw){if(!Array.isArray(raw))return [];return raw.slice(0,32).map((g,i)=>({id:String(g?.id||'section-'+i).slice(0,80),name:String(g?.name||'قسم').slice(0,65),controls:[...new Set(Array.isArray(g?.controls)?g.controls.filter(x=>typeof x==='string').slice(0,100):[])]}));}
 function load(){try{const saved=JSON.parse(localStorage.getItem(storeKey())||(env==='TEST'?localStorage.getItem(`raf-admin-control-builder-v2:LIVE:${actor()}`):null)||'null');state.sections=cleanSections(saved?.sections);state.current=state.sections[0]?.id||null;}catch{state.sections=[];state.current=null;}dirty=false;}
 function current(){return state.sections.find(s=>s.id===state.current)||null}
 function updateLibrary(){if(!known){discover();known=true;}const q=$('#rafBuilderSearch').value.trim().toLowerCase(),active=availablePanelIds(),list=$('#rafBuilderLibrary');list.replaceChildren();const groups=new Map();
  for(const record of cards.values()){if(!active.has(record.panelId)||!(`${record.panelName} ${record.title}`.toLowerCase().includes(q)))continue;const entries=groups.get(record.panelId)||[];entries.push(record);groups.set(record.panelId,entries);}
  for(const [panelId,entries] of groups){const details=document.createElement('details');details.open=q.length>0;details.className='raf-builder-palette-group';const summary=document.createElement('summary');summary.textContent=entries[0].panelName+' · '+entries.length;details.append(summary);
   entries.forEach(record=>{const b=document.createElement('button');b.type='button';b.draggable=true;b.dataset.controlId=record.id;b.textContent=record.title;b.title='اسحب إلى القسم أو اضغط للإضافة';details.append(b)});list.append(details);}
  if(!groups.size)list.textContent='مفيش أدوات مطابقة في الأقسام المسموح بها.';
 }
 function render(){restore();const canvas=$('#rafBuilderCanvas');canvas.replaceChildren();if(!state.sections.length){canvas.innerHTML='<p class="raf-builder-empty">الصفحة فاضية. اكتب اسم أول قسم واحفظه عشان تضيف التحكمات.</p>';return;}
  for(const sec of state.sections){const wrapper=document.createElement('section');wrapper.className='raf-builder-section';wrapper.dataset.sectionId=sec.id;wrapper.classList.toggle('selected',sec.id===state.current);
   const header=document.createElement('div');header.className='raf-builder-section-header';header.innerHTML=`<label>اسم القسم<input data-rename-section="${escape(sec.id)}" maxlength="65" value="${escape(sec.name)}"></label><div><button type="button" data-choose-section="${escape(sec.id)}">اختيار القسم</button><button type="button" data-move-section="up">↑</button><button type="button" data-move-section="down">↓</button><button type="button" data-remove-section="${escape(sec.id)}">حذف القسم</button></div>`;wrapper.append(header);
   const slot=document.createElement('div');slot.className='raf-builder-dropzone';slot.dataset.dropSection=sec.id;
   if(!sec.controls.length){const text=document.createElement('p');text.className='raf-builder-hint';text.textContent='اسحب عناصر التحكم هنا من القائمة الجانبية، أو اضغط عليها للإضافة.';slot.append(text)}
   for(const id of sec.controls){const rec=cards.get(id);if(!rec)continue;originalAnchor(rec);const holder=document.createElement('article');holder.className='raf-builder-control';holder.dataset.controlHost=id;
    const toolbar=document.createElement('header');toolbar.innerHTML=`<strong>${escape(rec.title)}</strong><span><button type="button" data-control-up="${escape(id)}">↑</button><button type="button" data-control-down="${escape(id)}">↓</button><button type="button" data-control-remove="${escape(id)}" aria-label="إزالة من التصميم">×</button></span>`;
    holder.append(toolbar,rec.card);slot.append(holder)}wrapper.append(slot);canvas.append(wrapper);}
  ui.classList.toggle('raf-builder-dirty',dirty);
 }
 function persistDesign(message){
  // Save the structural layout only. Never serialize moved live forms or their values.
  const key=storeKey(),snapshot=JSON.stringify({version:2,sections:state.sections,savedAt:new Date().toISOString()});
  try{
   localStorage.setItem(key,snapshot);
   if(localStorage.getItem(key)!==snapshot)throw new Error('Storage verification failed');
   if(env==='LIVE')window.dispatchEvent(new CustomEvent('raf:live-config-changed',{detail:{key,value:snapshot}}));
   dirty=false;ui.classList.remove('raf-builder-dirty');
   window.dispatchEvent(new CustomEvent('raf:builder-layout-saved',{detail:{key,layout:JSON.parse(snapshot)}}));
   feedback(message||'تم حفظ التصميم على هذا الجهاز.');
   return true;
  }catch(_){dirty=true;ui.classList.add('raf-builder-dirty');feedback('تعذر حفظ التصميم. تحقق من مساحة تخزين المتصفح وأنه ليس في وضع يمنع الحفظ.');return false;}
 }
 function mark(options={}){dirty=true;render();if(options.autosave===false){feedback('دي مسودة؛ اضغط حفظ التصميم بالكامل بعد ما تخلص.');return;}persistDesign('تم حفظ التعديل تلقائيًا، وسيظهر بعد إعادة فتح الإدارة.');}
 function insertControl(id,sectionId){
  if(!cards.has(id))return feedback('العنصر غير متاح أو خارج صلاحيات الحساب.');
  // Dropping into the empty builder must work even before the first section is created.
  let sec=state.sections.find(s=>s.id===sectionId);
  if(!sec){if(state.sections.length===0){sec={id:'section-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),name:$('#rafBuilderNewName').value.trim().slice(0,65)||'القسم الأول',controls:[]};state.sections.push(sec);$('#rafBuilderNewName').value='';}
   else sec=current()||state.sections[0];}
  for(const group of state.sections)group.controls=group.controls.filter(c=>c!==id);
  sec.controls.push(id);state.current=sec.id;mark();
 }
 function addSection(){const name=$('#rafBuilderNewName').value.trim();if(!name)return feedback('اكتب اسم القسم أولًا.');const id='section-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);state.sections.push({id,name,controls:[]});state.current=id;$('#rafBuilderNewName').value='';mark();}
 $('#rafBuilderAddSection').addEventListener('click',addSection);$('#rafBuilderNewName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addSection()}});
 $('#rafBuilderSearch').addEventListener('input',updateLibrary);
 $('#rafBuilderLibrary').addEventListener('click',e=>{const b=e.target.closest('[data-control-id]');if(b)insertControl(b.dataset.controlId,state.current)});
 $('#rafBuilderLibrary').addEventListener('dragstart',e=>{const b=e.target.closest('[data-control-id]');if(!b)return;drag=b.dataset.controlId;if(e.dataTransfer){e.dataTransfer.effectAllowed='copy';e.dataTransfer.setData('text/plain',drag)}});
 $('#rafBuilderLibrary').addEventListener('dragend',()=>{drag=''});
 // Touch browsers often do not emit HTML drag/drop. Provide real pointer dropping
 // onto the same original builder sections, without changing the classic layout.
 let pointerDrag=null,suppressPaletteClick=false;
 const palette=$('#rafBuilderLibrary');
 palette.addEventListener('pointerdown',event=>{
  if(event.pointerType==='mouse')return;
  const source=event.target.closest('[data-control-id]');if(!source)return;
  pointerDrag={id:source.dataset.controlId,startX:event.clientX,startY:event.clientY,moved:false,pointerId:event.pointerId};
  try{source.setPointerCapture(event.pointerId)}catch(_){}
 });
 palette.addEventListener('pointermove',event=>{
  if(!pointerDrag||event.pointerId!==pointerDrag.pointerId)return;
  if(Math.hypot(event.clientX-pointerDrag.startX,event.clientY-pointerDrag.startY)>12)pointerDrag.moved=true;
  if(pointerDrag.moved){const target=document.elementFromPoint(event.clientX,event.clientY)?.closest?.('[data-drop-section],#rafBuilderCanvas');
   ui.querySelectorAll('.raf-builder-dropzone').forEach(el=>el.classList.toggle('raf-builder-touch-target',el===target));}
 });
 palette.addEventListener('pointerup',event=>{
  if(!pointerDrag||event.pointerId!==pointerDrag.pointerId)return;
  const current=pointerDrag;pointerDrag=null;
  ui.querySelectorAll('.raf-builder-touch-target').forEach(el=>el.classList.remove('raf-builder-touch-target'));
  if(!current.moved)return;
  const drop=document.elementFromPoint(event.clientX,event.clientY)?.closest?.('[data-drop-section],#rafBuilderCanvas');
  if(!drop){feedback('اسحب العنصر إلى مساحة التصميم أو اضغط اسمه للإضافة.');return}
  suppressPaletteClick=true;queueMicrotask(()=>{suppressPaletteClick=false});
  insertControl(current.id,drop.dataset.dropSection||state.current);
 });
 palette.addEventListener('pointercancel',()=>{pointerDrag=null;ui.querySelectorAll('.raf-builder-touch-target').forEach(el=>el.classList.remove('raf-builder-touch-target'))});
 palette.addEventListener('click',event=>{if(suppressPaletteClick){event.preventDefault();event.stopImmediatePropagation()}},true);

 // Accept drops on the section heading, its cards, and an empty canvas.
 $('#rafBuilderCanvas').addEventListener('dragover',e=>{if(drag){e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='copy'}});
 $('#rafBuilderCanvas').addEventListener('drop',e=>{const id=drag||e.dataTransfer?.getData('text/plain');if(!id||!cards.has(id))return;
  const group=e.target.closest('[data-drop-section], [data-section-id]');const sectionId=group?.dataset.dropSection||group?.dataset.sectionId||state.current;
  e.preventDefault();insertControl(id,sectionId);drag='';});
 $('#rafBuilderCanvas').addEventListener('change',e=>{const field=e.target.closest('[data-rename-section]');if(!field)return;const sec=state.sections.find(s=>s.id===field.dataset.renameSection);if(sec&&field.value.trim()){sec.name=field.value.trim();mark()}});
 $('#rafBuilderCanvas').addEventListener('click',e=>{const b=e.target.closest('button[data-choose-section],button[data-remove-section],button[data-move-section],button[data-control-up],button[data-control-down],button[data-control-remove]');if(!b)return;
  const group=b.closest('[data-section-id]'),sec=state.sections.find(s=>s.id===group?.dataset.sectionId);if(!sec)return;
  if(b.dataset.chooseSection){state.current=sec.id;render();return}
  if(b.dataset.removeSection){if(sec.controls.length&&!confirm('حذف هذا القسم من التصميم؟ عناصر التحكم الأصلية ستعود تلقائيًا إلى الإدارة القديمة.'))return;state.sections=state.sections.filter(x=>x.id!==sec.id);state.current=state.sections[0]?.id||null;mark();return}
  if(b.dataset.moveSection){const i=state.sections.indexOf(sec),to=i+(b.dataset.moveSection==='up'?-1:1);if(to>=0&&to<state.sections.length){[state.sections[i],state.sections[to]]=[state.sections[to],state.sections[i]];mark()}return}
  const id=b.dataset.controlRemove||b.dataset.controlUp||b.dataset.controlDown,index=sec.controls.indexOf(id);if(index<0)return;if(b.dataset.controlRemove){sec.controls.splice(index,1);mark();return}
  const to=index+(b.dataset.controlUp?-1:1);if(to>=0&&to<sec.controls.length){[sec.controls[index],sec.controls[to]]=[sec.controls[to],sec.controls[index]];mark()}
 });
 $('#rafBuilderSaveAll').addEventListener('click',()=>persistDesign('تم تأكيد حفظ التصميم بالكامل. التصميم الأساسي محفوظ.'));
 $('#rafBuilderReset').addEventListener('click',()=>{if(!confirm('تبدأ تصميمًا فاضيًا؟ التصميم المحفوظ لن يتغير حتى تضغط حفظ التصميم بالكامل.'))return;state.sections=[];state.current=null;mark({autosave:false})});

 // Portable layout templates. Export strictly structural IDs and labels; never field values,
 // customer details, credentials, tokens, images, localStorage dumps, or HTML markup.
 function describeControl(id){const rec=cards.get(id);return rec?{panelId:rec.panelId,controlId:rec.id,title:rec.title}:null;}
 function exportTemplate(){
  if(!known){discover();known=true;}
  const sections=state.sections.map(sec=>({name:sec.name,controls:sec.controls.map(describeControl).filter(Boolean)}));
  const workspaceLayout=window.RAF_ADMIN_WORKSPACE_P115?.exportLayout?.()||null;
  const data={kind:'ala-al-raf-admin-layout',schema:1,exportedAt:new Date().toISOString(),sections,workspaceLayout};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);
  const link=document.createElement('a');link.href=url;link.download='Ala_Al_Raf_Admin_Layout.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  feedback('تم تصدير التقسيم بدون بيانات عملاء أو حسابات. ابعت ملف JSON للمدير الثاني ليستورده من منشئ الإدارة.');
 }
 function resolveImportedControl(item){
  if(!item||typeof item!=='object')return null;
  const panel=String(item.panelId||'').slice(0,100),title=String(item.title||'').slice(0,95);
  const id=String(item.controlId||'').slice(0,150),byId=cards.get(id);
  // Never map a changed index to a different control title after site upgrades.
  if(byId&&byId.panelId===panel&&byId.title===title)return byId.id;
  const matches=[...cards.values()].filter(c=>c.panelId===panel&&c.title===title);
  return matches.length===1?matches[0].id:null;
 }
 function importTemplate(file){
  if(!file)return;
  if(file.size>1024*1024){feedback('الملف كبير جدًا؛ تقسيم الإدارة لازم يكون JSON أقل من 1 MB.');return;}
  const reader=new FileReader();
  reader.onerror=()=>feedback('تعذر قراءة ملف التقسيم.');
  reader.onload=()=>{
   let payload;try{payload=JSON.parse(reader.result)}catch{feedback('ملف التقسيم غير صالح.');return}
   if(!payload||payload.kind!=='ala-al-raf-admin-layout'||payload.schema!==1||!Array.isArray(payload.sections)||payload.sections.length>32){feedback('الملف مش قالب تقسيم مدعوم من منشئ الإدارة.');return}
   if(!known){discover();known=true;}
   const imported=[],used=new Set();let skipped=0;
   for(const part of payload.sections){
    if(!part||typeof part.name!=='string'||!Array.isArray(part.controls)||part.controls.length>100){feedback('في قسم داخل الملف بياناته غير صالحة.');return;}
    const controls=[];
    for(const source of part.controls){const id=resolveImportedControl(source);if(!id||used.has(id)){skipped++;continue}used.add(id);controls.push(id)}
    imported.push({id:'imported-'+imported.length+'-'+Date.now(),name:part.name.trim().slice(0,65)||'قسم مستورد',controls});
   }
   const counts=imported.reduce((n,s)=>n+s.controls.length,0);
   const details=skipped?'، وتم تجاهل '+skipped+' أداة غير متاحة/مكررة/تغيّر اسمها':'';
   if(!confirm('استيراد '+imported.length+' قسم و'+counts+' أداة'+details+'؟\nسيستبدل تصميم هذه الصفحة فقط بعد الضغط على حفظ التصميم، ولن تتغير صلاحيات الحساب أو بيانات الموقع.'))return;
   state.sections=imported;state.current=imported[0]?.id||null;mark({autosave:false});
   // The optional classic-page layout is saved only after consent, and applies on reload.
   let pageMessage='';
   if(payload.workspaceLayout&&window.RAF_ADMIN_WORKSPACE_P115?.importLayout){
    const result=window.RAF_ADMIN_WORKSPACE_P115.importLayout(payload.workspaceLayout);
    pageMessage=result?.applied?' وتم استيراد تخطيط صفحات الإدارة الأصلية؛ يظهر بعد إعادة تحميل الصفحة.':' ولم يتم استيراد مقاسات صفحات الإدارة (غير متوافقة).';
   }
   feedback('تمت معاينة التقسيم المستورد: '+counts+' أداة'+details+'. اضغط حفظ التصميم بالكامل للتثبيت.'+pageMessage);
  };
  reader.readAsText(file,'UTF-8');
 }
 $('#rafBuilderExport').addEventListener('click',exportTemplate);
 $('#rafBuilderImport').addEventListener('change',e=>{const file=e.target.files?.[0];importTemplate(file);e.target.value=''});

 function wrapLegacy(){if(legacyWrapped||!sidebar.querySelector('.raf-menu-editor'))return;legacyWrapped=true;
  const editor=sidebar.querySelector('.raf-menu-editor'),details=document.createElement('details');details.className='raf-old-admin-group';details.id='rafOldAdminGroup';details.innerHTML='<summary>الإدارة القديمة كاملة — اضغط Expand / Collapse</summary>';
  sidebar.insertBefore(details,editor);details.append(editor,nav);details.open=false;
  const legacyWorkspace=nav.querySelector('[data-panel="workspacePanel"]');if(legacyWorkspace)legacyWorkspace.classList.add('raf-builder-legacy-entry');
  const trigger=document.createElement('button');trigger.type='button';trigger.className='raf-builder-launch';trigger.textContent='＋ منشئ لوحة إدارتي';
  const badgeKey='raf-admin-builder-new-dismissed:'+env+':'+actor();
  if(localStorage.getItem(badgeKey)!=='1'){const badge=document.createElement('span');badge.className='raf-builder-new-badge';badge.textContent='NEW';badge.title='محرر جديد لسحب أدوات التحكم الأصلية وترتيبها';trigger.append(' ',badge);}
  trigger.addEventListener('mouseenter',()=>{trigger.title='أنشئ صفحة الإدارة الخاصة بك واسحب عناصر التحكم إليها، دون حذف الإدارة القديمة.'});trigger.setAttribute('aria-controls','workspacePanel');details.after(trigger);
  trigger.addEventListener('click',()=>{try{localStorage.setItem(badgeKey,'1')}catch{}trigger.querySelector('.raf-builder-new-badge')?.remove();legacyWorkspace?.click();if(!legacyWorkspace){details.open=true;feedback('افتح قسم لوحة إدارتي من الإدارة القديمة.')}});
 }
 const watcher=new MutationObserver(wrapLegacy);watcher.observe(sidebar,{childList:true});wrapLegacy();
 load();if(!workspace.hidden){updateLibrary();render();}
 window.addEventListener('raf:admin-authenticated',()=>{restore();known=false;anchors.clear();load();if(!workspace.hidden){updateLibrary();render();}});
 // Restore each original control on leaving the custom workspace. Do not create duplicate IDs or copies.
 window.addEventListener('pagehide',restore);
})();
