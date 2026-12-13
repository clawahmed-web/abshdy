/* Patch 127: employee-only team board, provenance copies, private history & TEST-only chat. */
(()=>{'use strict';
 const panel=document.getElementById('notesPanel'),core=window.RAF_TEAM_NOTES_CORE;if(!panel||!core)return;
 const test=!!window.RAF_TEST_MODE,K=core.keys(test),$=id=>document.getElementById(id);
 const safeRead=(k)=>{try{let r=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(r)?r:[]}catch{return[]}};
 const write=(key,rows)=>{try{localStorage.setItem(key,JSON.stringify(rows));return true}catch{return false}};
 const actor=()=>{const auth=window.RAF_TEST_ADMIN_AUTH||{},id=auth.employeeId||sessionStorage.getItem('el3rab-v2-employee-id')||'';if(auth.role==='employee'||id){const people=(()=>{try{return JSON.parse(localStorage.getItem('el3rab-v2-employee-accounts')||'[]')}catch{return[]}})();const p=people.find(x=>String(x.id)===String(id));return{id:'employee:'+id,name:p?.name||p?.username||auth.username||'موظف'}}return{id:'owner',name:'المالك'};};
 const panelBox=document.createElement('section');panelBox.className='raf-team-board admin-card';panelBox.id='rafTeamBoard';panelBox.innerHTML=`<div class="admin-card-title"><div><h2>لوحة الزملاء — نوتة ونسخة ظل</h2><p>هذه اللوحة داخل الإدارة فقط. النوتة الأصلية ثابتة، وكل موظف يأخذ نسخة في دفتره مع توثيق التاريخ. لا يظهر شيء للزوار إلا باختيار نشر عام صريح.</p></div></div>
 <form id="rafTeamCompose" class="raf-team-compose">
 <label>عنوان الورقة<input name="title" maxlength="100" required></label>
 <label>نص النوتة<textarea name="text" maxlength="5000" rows="3" required></textarea></label>
 <label>الموظف عمل إيه؟ (اختياري)<textarea name="work" rows="2" maxlength="1500" placeholder="المتابعة أو الإجراء المنفذ"></textarea></label>
 <label>رابط كتاب أو منتج (اختياري)<input name="refUrl" maxlength="700" placeholder="/?page=bookDetail&book=..."></label>
 <label>صورة توثيق للعمل (اختياري)<input type="file" name="image" accept="image/jpeg,image/png,image/webp"></label>
 <label>مكان الورقة<select name="visibility" id="rafTeamVisibility"><option value="team">لوحة الزملاء فقط (خاص)</option><option value="public">نشرة عامة على الموقع (اختياري)</option></select></label>
 <div class="raf-team-public-options" id="rafTeamPublicOptions" hidden><label>القسم الذي تظهر فيه النشرة<input name="section" list="rafTeamSectionIds" placeholder="مثلاً services" maxlength="100"><datalist id="rafTeamSectionIds"><option value="intro"><option value="allBooksShelf"><option value="services"><option value="bookmarks"><option value="giftCards"><option value="faq"><option value="bestsellers"><option value="pdfBooks"><option value="audioBooks"><option value="memberships"><option value="stickers"><option value="libraryCardStock"></datalist></label><label>موضع النشرة داخل القسم<select name="placement"><option value="start">بداية القسم</option><option value="end">نهاية القسم</option><option value="left">جهة اليسار</option><option value="right">جهة اليمين</option><option value="free">تثبيت حر داخل القسم</option></select></label>
 <div class="raf-team-free-placement" id="rafTeamFreePlacement" hidden><p>اسحب الورقة داخل الإطار لتحديد مكانها بالنسبة للقسم.</p><div class="raf-team-placement-canvas" id="rafTeamPlaceCanvas"><span>معاينة مكان النشرة داخل القسم</span><div id="rafTeamPlacePaper" class="raf-team-placement-paper" role="img" aria-label="اسحب هذا الشكل لاختيار مكان النشرة">نشرة</div></div>
 <label>أفقيًا <input name="x" type="range" min="5" max="95" value="50"></label><label>رأسيًا <input name="y" type="range" min="5" max="95" value="20"></label><output id="rafTeamPositionOut">50%، 20%</output></div><p>النشر للزوار لا ينقل سجلات الموظفين الخاصة أو الرسائل.</p></div>
 <button type="submit" class="apply-color">تثبيت الورقة</button><p id="rafTeamComposeStatus" role="status"></p></form>
 <div class="raf-team-board-grid" id="rafTeamBoardItems" aria-label="النوت المعلقة للزملاء"></div>
 <details><summary>نسخي المحفوظة وسجل من أخذ نسخة</summary><div id="rafTeamCopiedItems"></div><div id="rafTeamHistoryItems"></div></details>
 <section class="raf-team-chat"><h3>شات الزملاء — تجربة TEST</h3><p id="rafTeamChatNotice">${test?'رسائل تجريبية محلية داخل نفس المتصفح؛ ليست محادثة حقيقية بين أجهزة مختلفة.':'الشات متوقف في LIVE إلى أن يتوفر خادم وصلاحيات فعلية. افتح TEST للتجربة.'}</p><div class="raf-team-chat-messages" id="rafTeamChatMessages" aria-live="polite"></div><form id="rafTeamChatForm" class="raf-team-chat-form"><label>اكتب رسالة للزملاء<input name="message" maxlength="800" ${test?'':'disabled'} required placeholder="رسالة تجريبية"></label><button type="submit" ${test?'':'disabled'}>إرسال</button></form><p id="rafTeamChatStatus" role="status"></p></section>`;
 panel.appendChild(panelBox);
 const compose=$('rafTeamCompose'),list=$('rafTeamBoardItems'),status=$('rafTeamComposeStatus');
 const tag=(name,content,cl)=>{const node=document.createElement(name);if(cl)node.className=cl;node.textContent=content||'';return node;};
 const time=val=>{try{return new Date(val).toLocaleString('ar-EG')}catch{return val||''}};
 const activeRows=()=>safeRead(K.team).map(core.cleanNote);
 const pageRows=()=>safeRead(K.public).map(core.cleanNote);
 const allRows=()=>[...activeRows(),...pageRows()];
 const persistCopyToNotebook=(note,user)=>{const key=(test?'raf-test-':'')+'raf-staff-note-pages-v2:'+user.id;try{const state=JSON.parse(localStorage.getItem(key)||'null')||{pages:[],active:0};const pages=Array.isArray(state.pages)?state.pages:[];if(pages.length>=200)return false;pages.push(core.cloneAsPage(note));localStorage.setItem(key,JSON.stringify({pages,active:pages.length-1}));return true}catch{return false}};
 function copy(note){const user=actor(),hist=safeRead(K.history),copies=safeRead(K.copies),attempt=core.copyOnce(copies,hist,note,user);
  if(!attempt.ok){status.textContent=attempt.reason==='already-copied'?'أنت أخدت نسخة من الورقة دي قبل كده.':'تعذر النسخ.';return}
  if(!persistCopyToNotebook(note,user)){status.textContent='دفتر الموظف ممتلئ أو غير قابل للحفظ؛ لم يتم نسخ الورقة.';return}
  if(!write(K.copies,attempt.copies)||!write(K.history,attempt.history)){status.textContent='نسخة دفتر الموظف محفوظة لكن سجل النسخ لم يُحفظ؛ راجع مساحة المتصفح.';return}
  status.textContent='اتحفظت نسختك في النوتة الشخصية، والأصل ثابت على لوحة الزملاء.';render();
 }
 function displayNote(note,scope,copies=[]){const article=tag('article','','raf-team-ghost-note');
  article.dataset.noteId=note.id;if(copies.length)article.classList.add('is-ghost');article.append(tag('strong',note.title||'ورقة بدون عنوان'),tag('p',note.text),tag('small',(scope==='public'?'نشرة عامة':'نوتة الفريق')+' · '+(note.author||note.by||'موظف')+' · '+time(note.at)));
  if(note.work)article.append(tag('p','تم: '+note.work,'raf-team-work'));
  const url=note.reference?.url&&core.safeUrl(note.reference.url,document.baseURI);if(url){const a=tag('a','الكتاب / المنتج: '+(note.reference.title||url));a.href=url;article.append(a)}
  if(note.reference?.image&&/^\/(?!\/)[\w.\-/]+\.(?:png|webp|jpe?g)$/i.test(note.reference.image)){const image=document.createElement('img');image.src=note.reference.image;image.alt='غلاف الكتاب المرتبط';image.loading='lazy';article.append(image)}
  if(/^data:image\/(?:webp|png|jpeg);base64,/.test(note.image||'')){const photo=document.createElement('img');photo.src=note.image;photo.alt='صورة مرفقة بالعمل';photo.loading='lazy';article.append(photo)}
  article.append(tag('small','الأصل ثابت · النسخ: '+copies.length+' · آخر نسخة: '+(copies.length?time(copies[copies.length-1].at):'لا يوجد')));
  const take=tag('button','خد نسخة');take.type='button';take.disabled=copies.some(x=>x.actorId===actor().id);take.addEventListener('click',()=>copy(note));article.append(take);return article;
 }
 function render(){list.replaceChildren();const rows=allRows().sort((a,b)=>b.at.localeCompare(a.at));
  const oldPublishedKey=test?'raf-test-staff-published-notes-v1':'raf-staff-published-notes-v1';
  const legacy=safeRead(oldPublishedKey).filter(x=>!rows.some(n=>n.id===x.id)).map(x=>core.cleanNote({...x,author:x.by,visibility:'team'}));
  const history=safeRead(K.history),historyByNote=new Map();for(const entry of history){const group=historyByNote.get(entry.noteId)||[];group.push(entry);historyByNote.set(entry.noteId,group)}
  for(const n of [...rows,...legacy].sort((a,b)=>b.at.localeCompare(a.at)).slice(0,200))list.append(displayNote(n,n.visibility,historyByNote.get(n.id)||[]));
  if(!list.childElementCount)list.append(tag('p','مافيش أوراق معلقة للزملاء لسه.'));
  const user=actor(),myCopies=safeRead(K.copies).filter(x=>x.actorId===user.id);
  $('rafTeamCopiedItems').replaceChildren(tag('h4','نسخي في نوتتي ('+myCopies.length+')'),...myCopies.slice(-100).reverse().map(row=>tag('p',(row.title||'ورقة')+' · '+time(row.at))));
  const titles=new Map([...rows,...legacy].map(note=>[note.id,note.title||'ورقة بدون عنوان']));
  $('rafTeamHistoryItems').replaceChildren(tag('h4','تاريخ النسخ ('+history.length+')'),...history.slice(-100).reverse().map(row=>tag('p',(row.by||'موظف')+' أخذ نسخة من «'+(titles.get(row.noteId)||'ورقة أرشيفية')+'» · '+time(row.at))));
 }
 $('rafTeamVisibility').addEventListener('change',()=>{$('rafTeamPublicOptions').hidden=$('rafTeamVisibility').value!=='public'});
 const freePlacement=$('rafTeamFreePlacement'),canvas=$('rafTeamPlaceCanvas'),paper=$('rafTeamPlacePaper');
 const refreshPosition=()=>{freePlacement.hidden=compose.elements.placement.value!=='free';const x=Number(compose.elements.x.value)||50,y=Number(compose.elements.y.value)||20;paper.style.left=x+'%';paper.style.top=y+'%';$('rafTeamPositionOut').textContent=x+'%، '+y+'%'};
 compose.elements.placement.addEventListener('change',refreshPosition);
 for(const key of ['x','y'])compose.elements[key].addEventListener('input',refreshPosition);
 let positioning=false;
 paper.addEventListener('pointerdown',e=>{positioning=true;paper.setPointerCapture(e.pointerId);e.preventDefault()});
 paper.addEventListener('pointermove',e=>{if(!positioning)return;const rect=canvas.getBoundingClientRect(),x=Math.max(5,Math.min(95,Math.round((e.clientX-rect.left)*100/rect.width))),y=Math.max(5,Math.min(95,Math.round((e.clientY-rect.top)*100/rect.height)));compose.elements.x.value=String(x);compose.elements.y.value=String(y);refreshPosition()});
 for(const event of ['pointerup','pointercancel'])paper.addEventListener(event,()=>{positioning=false});
 refreshPosition();
 function compress(file){return new Promise((resolve,reject)=>{if(!file)return resolve('');if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>4*1024*1024)return reject(new Error('اختار صورة PNG/JPG/WebP أقل من 4 MB'));const reader=new FileReader();reader.onerror=()=>reject(Error('تعذر قراءة الصورة'));reader.onload=()=>{const img=new Image();img.onerror=()=>reject(Error('الصورة غير صالحة'));img.onload=()=>{const c=document.createElement('canvas'),scale=Math.min(1,480/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));c.getContext('2d').drawImage(img,0,0,c.width,c.height);resolve(c.toDataURL('image/webp',.7))};img.src=reader.result};reader.readAsDataURL(file)})}
 compose.addEventListener('submit',async e=>{e.preventDefault();const f=compose.elements,user=actor(),visibility=f.visibility.value,section=f.section.value.trim(),url=f.refUrl.value.trim();
  if(visibility==='public'&&(!/^[a-zA-Z][\w-]{1,99}$/.test(section))){status.textContent='اكتب معرّف قسم صحيح قبل النشر العام.';return}
  if(url&&!core.safeUrl(url,document.baseURI)){status.textContent='رابط المنتج لازم يكون من نفس الموقع.';return}
  let image='';try{image=await compress(f.image.files[0])}catch(err){status.textContent=err.message;return}
  let linked=null;
  if(url){const safe=core.safeUrl(url,document.baseURI);try{
    const linkedId=new URL(safe,document.baseURI).searchParams.get('book');
    const site=JSON.parse(localStorage.getItem('el3rab-v2-site-data')||'{}');
    const item=(Array.isArray(site.products)?site.products:[]).find(row=>String(row.id)===String(linkedId));
    linked={url:safe,title:String(item?.title||'').slice(0,150),image:String(item?.coverImage||'').slice(0,700)};
  }catch{linked={url:safe,title:''}}}
  const item=core.cleanNote({id:core.id(),title:f.title.value.trim(),text:f.text.value.trim(),work:visibility==='public'?'':f.work.value.trim(),image,reference:linked,author:visibility==='public'?'المكتبة':user.name,actorId:visibility==='public'?'':user.id,visibility,section,placement:f.placement.value,x:Number(f.x.value)||50,y:Number(f.y.value)||20,at:core.now()});
  if(!item.title||!item.text){status.textContent='العنوان والنص مطلوبان.';return}
  const key=visibility==='public'?K.public:K.team,rows=safeRead(key);if(!write(key,[...rows,item].slice(-250))){status.textContent='فشل حفظ النوتة؛ مساحة المتصفح قد تكون ممتلئة.';return}
  compose.reset();$('rafTeamPublicOptions').hidden=true;refreshPosition();status.textContent=visibility==='public'?'اتحفظت النشرة العامة للقسم. النسخة التجريبية محلية، وLIVE يرسلها للخادم؛ تحقق من ظهورها بعد التحديث.':'اتثبتت الورقة على لوحة الزملاء، وممكن أي زميل ياخد نسخة.';render();
 });
 const chatStatus=$('rafTeamChatStatus'),messages=$('rafTeamChatMessages');
 function renderChat(){messages.replaceChildren();if(!test)return;for(const m of safeRead(K.chat).slice(-150)){const row=tag('p','','raf-team-chat-row');row.append(tag('strong',(m.by||'موظف')+': '),document.createTextNode(m.text||''),tag('small',' · '+time(m.at)));messages.append(row)}if(!messages.childElementCount)messages.append(tag('p','لا توجد رسائل تجريبية.'))}
 $('rafTeamChatForm').addEventListener('submit',event=>{event.preventDefault();if(!test)return;const field=$('rafTeamChatForm').elements.message,value=field.value.trim();if(!value)return;const who=actor(),data=[...safeRead(K.chat),{id:core.id('msg'),by:who.name,actorId:who.id,text:value.slice(0,800),at:core.now()}].slice(-500);if(!write(K.chat,data)){chatStatus.textContent='تعذر حفظ الرسالة محليًا.';return}field.value='';chatStatus.textContent='اتحفظت في TEST على نفس المتصفح.';renderChat()});
 window.addEventListener('storage',e=>{if([K.team,K.public,K.copies,K.history,'raf-staff-published-notes-v1','raf-test-staff-published-notes-v1'].includes(e.key))render();if(e.key===K.chat)renderChat()});
 window.addEventListener('raf:admin-authenticated',()=>{render();renderChat()});document.addEventListener('raf:note-action',e=>{if(e.detail?.action==='publish')render()});render();renderChat();
})();
