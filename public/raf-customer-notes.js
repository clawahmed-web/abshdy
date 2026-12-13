/* Patch 126 — customer notebook reuses the admin notebook's paper, pages and to-do mechanics.
   Existing notes remain readable at their original localStorage key; no admin note data is read. */
(()=>{'use strict';
 if(!document.body||document.getElementById('rafCustomerNotesDock'))return;
 const testMode=!!window.RAF_TEST_MODE;
 const prefix=testMode?'raf-test-customer-notes-v1:':'raf-customer-notes-v1:';
 const sessionKey='el3rab-v2-customer-session';
 const key=()=>prefix+(localStorage.getItem(sessionKey)||'guest');
 const safeRead=storageKey=>{try{const raw=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(raw)?raw:[]}catch{return []}};
 const valid=row=>({id:String(row?.id||'note-'+Date.now()),title:String(row?.title||'').slice(0,90),text:String(row?.text||'').slice(0,3000),updatedAt:String(row?.updatedAt||''),image:/^data:image\/(?:webp|png|jpeg);base64,/.test(row?.image||'')?String(row.image).slice(0,450000):'',sourceNoteId:String(row?.sourceNoteId||'').slice(0,120),copiedAt:String(row?.copiedAt||'').slice(0,50),type:row?.type==='todo'?'todo':'note',items:Array.isArray(row?.items)?row.items.slice(0,200).map(item=>({label:String(item?.label||'').slice(0,250),done:!!item?.done})):[],reference:row?.reference&&typeof row.reference==='object'?{title:String(row.reference.title||'').slice(0,150),url:String(row.reference.url||'').slice(0,700),image:String(row.reference.image||'').slice(0,800)}:null});
 const shell=document.createElement('aside');shell.id='rafCustomerNotesDock';shell.className='raf-customer-notes';
 shell.innerHTML=`<button type="button" class="raf-cn-toggle" aria-expanded="false" aria-controls="rafCustomerNoteSheet">▤ ملاحظاتي</button>
 <section class="raf-cn-sheet" id="rafCustomerNoteSheet" hidden aria-label="نوتة القارئ الخاصة">
   <div class="raf-cn-coil" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span></div>
   <header><strong>نوتة القارئ</strong><button type="button" data-cn="close" aria-label="إغلاق النوتة">×</button></header>
   <div class="raf-cn-paper"><label>عنوان الورقة<input id="rafCnTitle" maxlength="90" placeholder="مثلاً: كتب عايز أقرأها"></label>
     <div class="raf-cn-modes" role="group" aria-label="نوع الورقة"><button type="button" data-cn="mode-note" aria-pressed="true">ملاحظة</button><button type="button" data-cn="mode-todo" aria-pressed="false">قائمة مهام</button></div>
     <div id="rafCnNoteEditor"><label>الملاحظات<textarea id="rafCnBody" rows="7" maxlength="3000" placeholder="ملاحظتك الخاصة محفوظة على هذا المتصفح"></textarea></label></div>
     <div id="rafCnLinkedProduct" class="raf-cn-product-ref" hidden></div><div id="rafCnTodoEditor" hidden><div id="rafCnTasks" class="raf-cn-tasks"></div><div class="raf-cn-task-entry"><input id="rafCnTaskInput" maxlength="250" placeholder="مهمة جديدة"><button type="button" data-cn="add-task">إضافة</button></div></div>
   </div>
   <div class="raf-cn-actions"><button type="button" data-cn="save">احفظ الورقة</button><button type="button" data-cn="new">ورقة جديدة</button><button type="button" data-cn="pin">ثبّت نسخة</button><button type="button" data-cn="tear">اقطع الورقة</button></div>
   <nav><button type="button" data-cn="prev">‹ السابقة</button><output id="rafCnCount"></output><button type="button" data-cn="next">التالية ›</button></nav><p class="raf-cn-status" role="status" aria-live="polite"></p>
 </section><div class="raf-cn-pinned" aria-label="الأوراق المثبتة"></div>`;
 document.body.append(shell);
 const $=selector=>shell.querySelector(selector),toggle=$('.raf-cn-toggle'),sheet=$('.raf-cn-sheet'),title=$('#rafCnTitle'),body=$('#rafCnBody'),taskInput=$('#rafCnTaskInput'),taskList=$('#rafCnTasks'),status=$('.raf-cn-status');
 let activeKey=key(),rows=safeRead(activeKey).map(valid),current=0,dirty=false,draftNew=false,mode='note';
 const announce=message=>{status.textContent=message};
 const currentEntry=()=>rows[current];
 function syncEditor(){const item=currentEntry();if(!item)return;item.title=title.value.slice(0,90);item.text=body.value.slice(0,3000);item.type=mode}
 function snapshot(){syncEditor();return currentEntry()?{...currentEntry(),items:currentEntry().items.map(x=>({...x}))}:{id:'note-'+Date.now(),title:title.value,text:body.value,type:mode,items:[]}}
 function renderCounter(){let stamp=$('#rafCnDate');if(!stamp){stamp=document.createElement('small');stamp.id='rafCnDate';$('.raf-cn-paper').prepend(stamp)}const when=currentEntry()?.copiedAt||currentEntry()?.updatedAt;stamp.textContent=when?'تاريخ الحفظ: '+new Date(when).toLocaleString('ar-EG'):'';const count=Math.max(1,rows.length+(draftNew?1:0));$('#rafCnCount').textContent=Math.min(current+1,count)+' / '+count;$('[data-cn="prev"]').disabled=current<=0;$('[data-cn="next"]').disabled=current>=rows.length-1}
 function renderTasks(){taskList.replaceChildren();const item=currentEntry()||{items:[]};(item.items||[]).forEach((task,index)=>{
  const row=document.createElement('div');row.className='raf-cn-task'+(task.done?' done':'');
  const check=document.createElement('input');check.type='checkbox';check.checked=!!task.done;check.setAttribute('aria-label','إنجاز المهمة');
  check.addEventListener('change',()=>{task.done=check.checked;row.classList.toggle('done',task.done);dirty=true});
  const input=document.createElement('input');input.type='text';input.value=task.label;input.maxLength=250;input.setAttribute('aria-label','نص المهمة');input.addEventListener('input',()=>{task.label=input.value;dirty=true});
  const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','حذف المهمة');remove.addEventListener('click',()=>{item.items.splice(index,1);dirty=true;renderTasks()});
  row.append(check,input,remove);taskList.append(row)
 })}
 function setMode(next,markDirty=false){mode=next==='todo'?'todo':'note';$('#rafCnNoteEditor').hidden=mode!=='note';$('#rafCnTodoEditor').hidden=mode!=='todo';shell.querySelectorAll('.raf-cn-modes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cn==='mode-'+mode)));if(markDirty){const item=ensureEntry();item.type=mode;dirty=true}renderTasks()}
 function ensureEntry(){if(!rows[current])rows[current]=valid({id:'note-'+Date.now()+'-'+Math.random().toString(36).slice(2)});return rows[current]}
 function save(){if(!dirty&&!draftNew)return true;if(!title.value.trim()&&!body.value.trim()&&!(currentEntry()?.items?.length)&&draftNew){draftNew=false;dirty=false;renderCounter();return true}
  const item=ensureEntry();item.title=title.value.trim().slice(0,90);item.text=body.value.slice(0,3000);item.type=mode;item.updatedAt=new Date().toISOString();
  try{const packed=JSON.stringify(rows.slice(0,100));localStorage.setItem(activeKey,packed);rows=JSON.parse(packed).map(valid);dirty=false;draftNew=false;announce('اتحفظت الورقة على هذا الجهاز فقط.');renderCounter();return true}catch{announce('الحفظ فشل؛ انسخ الملاحظات قبل إغلاق الصفحة.');return false}}
 function show(index){rows=safeRead(activeKey).map(valid);current=Math.max(0,Math.min(index,Math.max(0,rows.length-1)));draftNew=false;const item=currentEntry();title.value=item?.title||'';body.value=item?.text||'';dirty=false;setMode(item?.type||'note');renderReference(item?.reference);if(item?.image){const photo=document.createElement('img');photo.src=item.image;photo.alt='صورة الورقة المنسوخة';photo.style.cssText='max-width:100%;max-height:140px;object-fit:contain';$('#rafCnLinkedProduct').hidden=false;$('#rafCnLinkedProduct').append(photo)}renderCounter()}
 function renderReference(ref){const host=$('#rafCnLinkedProduct');host.replaceChildren();host.hidden=!ref?.url;if(!ref?.url)return;const link=document.createElement('a');link.href=ref.url;link.textContent=ref.title||'الكتاب / المنتج';host.append(link);if(ref.image&&ref.image.startsWith('/')){const img=document.createElement('img');img.src=ref.image;img.alt='غلاف المنتج';img.loading='lazy';host.prepend(img)}}
 function closeSheet(){if(dirty&&!save())return;sheet.hidden=true;toggle.setAttribute('aria-expanded','false')}
 function pin(){const item=snapshot();const content=item.type==='todo'?(item.items||[]).map(t=>(t.done?'☑ ':'☐ ')+t.label).join('\n'):item.text;if(!content.trim()){announce('اكتب ملاحظة أو مهمة قبل تثبيت ورقة.');return}
  const paper=document.createElement('article');paper.className='raf-cn-detached';paper.setAttribute('aria-label','نسخة مثبتة من الورقة');const h=document.createElement('strong');h.textContent=item.title||'ورقة شخصية';const p=document.createElement('p');p.textContent=content;const remove=document.createElement('button');remove.type='button';remove.textContent='إزالة النسخة';remove.addEventListener('click',()=>paper.remove());paper.append(h,p,remove);$('.raf-cn-pinned').append(paper);announce('اتثبتت نسخة على الشاشة؛ الورقة الأصلية ما اتغيرتش.')}
 toggle.addEventListener('click',()=>{if(sheet.hidden){sheet.hidden=false;toggle.setAttribute('aria-expanded','true');show(current)}else closeSheet()});
 [title,body].forEach(field=>field.addEventListener('input',()=>{dirty=true}));
 const addTask=()=>{const text=taskInput.value.trim();if(!text)return;const item=ensureEntry();if(item.items.length>=200){announce('الحد الأقصى 200 مهمة لكل ورقة.');return}item.items.push({label:text.slice(0,250),done:false});taskInput.value='';dirty=true;renderTasks();taskInput.focus({preventScroll:true})};
 taskInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addTask()}});
 sheet.addEventListener('click',e=>{const action=e.target.closest('[data-cn]')?.dataset.cn;if(!action)return;
  if(action==='close'){closeSheet();return}if(action==='save'){save();return}if(action==='add-task'){addTask();return}
  if(action==='mode-note'||action==='mode-todo'){setMode(action.slice(5),true);return}
  if(action==='pin'){pin();return}
  if(action==='prev'||action==='next'){if(dirty&&!save())return;sheet.classList.remove('raf-cn-flip');void sheet.offsetWidth;sheet.classList.add('raf-cn-flip');show(current+(action==='next'?1:-1));return}
  if(action==='new'){if(dirty&&!save())return;rows=safeRead(activeKey).map(valid);if(rows.length>=100){announce('الحد الأقصى 100 ورقة.');return}current=rows.length;draftNew=true;title.value='';body.value='';setMode('note');dirty=false;renderCounter();announce('ورقة جديدة.');return}
  if(action==='tear'){if(!window.confirm('حذف الورقة الحالية من هذا المتصفح؟'))return;const next=safeRead(activeKey).filter((_,i)=>i!==current);try{localStorage.setItem(activeKey,JSON.stringify(next));rows=next.map(valid);show(Math.min(current,next.length-1));announce('اتحذفت الورقة، من غير مسح أي ملاحظات أخرى.')}catch{announce('لم نتمكن من حذف الورقة.')}}
 });
 document.addEventListener('pointerdown',e=>{if(!sheet.hidden&&!shell.contains(e.target))closeSheet()},true);
 function switchAccount(){const next=key();if(next===activeKey)return;if(dirty&&!save())return;activeKey=next;show(0);announce('ملاحظات الحساب الحالي فقط.')}
 document.addEventListener('raf:customer-session-changed',switchAccount);
 window.addEventListener('storage',e=>{if(e.key===activeKey){if(!dirty)show(current)}else if(e.key===sessionKey)switchAccount()});

 // A customer explicitly saves a catalog product into their own notebook, never into staff notes.
 function rememberProduct(card){const id=card?.dataset.book||'',link=card?.querySelector('.book-open-link,.book-title-link');if(!id||!link)return;
  const all=safeRead(key()).map(valid);if(all.length>=100){announce('دفتر الملاحظات ممتلئ (100 ورقة).');sheet.hidden=false;return}
  const label=(card.querySelector('.book-info h3,.book-info .book-title-link')?.textContent||link.getAttribute('aria-label')||'كتاب').trim().slice(0,120);
  const raw=link.getAttribute('href')||'/?page=bookDetail&book='+encodeURIComponent(id);let href='';try{const base=new URL(document.baseURI);const u=new URL(raw,base);if(u.origin!==base.origin)return;href=u.pathname+u.search+u.hash}catch{return}
  const image=card.querySelector('.book-open-link img')?.getAttribute('src')||'';
  const item=valid({id:'saved-product-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),title:'أرجع للكتاب: '+label,text:'كتاب أو منتج محفوظ للرجوع إليه.\nالرابط: '+href,reference:{title:label,url:href,image:image.startsWith('/')?image:''},updatedAt:new Date().toISOString(),type:'note'});
  all.push(item);try{localStorage.setItem(key(),JSON.stringify(all));activeKey=key();rows=all;current=rows.length-1;show(current);sheet.hidden=false;toggle.setAttribute('aria-expanded','true');announce('اتحفظ «'+label+'» في نوتتك الخاصة على الجهاز.')}catch{announce('تعذر حفظ المنتج في النوتة.')}
 }
 document.addEventListener('click',event=>{const trigger=event.target.closest('[data-cn-save-product]');if(!trigger)return;event.preventDefault();rememberProduct(trigger.closest('.book-card[data-book]'))});
 const decorateCards=root=>{const cards=[];if(root.matches?.('.book-card[data-book]'))cards.push(root);root.querySelectorAll?.('.book-card[data-book]').forEach(c=>cards.push(c));for(const card of cards){if(card.querySelector('[data-cn-save-product]'))continue;const button=document.createElement('button');button.type='button';button.className='raf-cn-save-product';button.dataset.cnSaveProduct='';button.textContent='احفظ في نوتتي';button.setAttribute('aria-label','احفظ الكتاب في نوتتي للرجوع إليه');(card.querySelector('.book-info')||card).append(button)}};
 decorateCards(document.body);
 const watcher=new MutationObserver(records=>{for(const record of records){for(const n of record.addedNodes){if(n.nodeType===1)decorateCards(n)}}});watcher.observe(document.body,{childList:true,subtree:true});


 function openNotebook(){switchAccount();sheet.hidden=false;toggle.setAttribute('aria-expanded','true');show(current)}
 window.RAF_CUSTOMER_NOTES={open:openNotebook,takePublic(note){switchAccount();if(!localStorage.getItem(sessionKey))return {ok:false,error:'سجل الدخول لحفظ نسختك في دفتر حسابك.'};if(dirty&&!save())return {ok:false,error:'احفظ الورقة الحالية أولًا.'};const all=safeRead(activeKey).map(valid);const existing=all.findIndex(x=>x.sourceNoteId===String(note.id));if(existing>=0)return {ok:true};if(all.length>=100)return {ok:false,error:'دفترك ممتلئ، احفظ نسخة من أوراقك أولًا.'};const at=new Date().toISOString();all.push(valid({id:'bulletin-'+Date.now()+'-'+Math.random().toString(36).slice(2),sourceNoteId:String(note.id),copiedAt:at,title:note.title||'ورقة من المكتبة',text:String(note.text||'')+'\n\nتاريخ النسخ: '+new Date(at).toLocaleString('ar-EG'),reference:note.reference,image:note.image,updatedAt:at}));try{localStorage.setItem(activeKey,JSON.stringify(all));show(all.length-1);announce('اتحفظت نسخة مؤرخة في نوتتك.');return {ok:true}}catch{return {ok:false,error:'تعذر الحفظ، الورقة ما زالت في مكانها.'}}}};
 function accountEntry(){const host=document.getElementById('account');if(!host||host.querySelector('[data-open-own-notebook]'))return;const button=document.createElement('button');button.type='button';button.className='button button-secondary';button.dataset.openOwnNotebook='';button.textContent='▤ ملاحظاتي · نفس دفتر الرئيسية';button.onclick=openNotebook;const anchor=host.querySelector('.account-subsection');if(anchor)anchor.before(button);else host.append(button)}
 accountEntry();document.addEventListener('raf:page-changed',accountEntry);
 show(0);
})();
