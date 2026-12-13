/* Patch 97: shared-within-this-browser staff Note List and personal floating notebook. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
if(!$('rafNotesOpen'))return;
const personalKey='raf-staff-note-draft-v1:',pagesKey=(window.RAF_TEST_MODE?'raf-test-':'')+'raf-staff-note-pages-v2:',publishedKey=window.RAF_TEST_MODE?'raf-test-staff-published-notes-v1':'raf-staff-published-notes-v1';
const pop=$('rafNotesPopover'),open=$('rafNotesOpen'),through=$('rafNotesThrough'),pin=$('rafNotesPin'),trash=$('rafNotesTrash'),title=$('rafNotesTitle'),text=$('rafNotesText'),opacity=$('rafNotesOpacity'),status=$('rafNotesStatus'),page=$('rafNoteListPage');
const noteWrap=$('rafNotesTextWrap'),todoWrap=$('rafNotesTodoWrap'),todoItems=$('rafNotesTodoItems'),todoInput=$('rafNotesNewTask');
const prevPersonal=$('rafNotesPrevPage'),nextPersonal=$('rafNotesNextPage'),personalCount=$('rafNotesPersonalPageCount');
const safeRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch(_){return fallback}};
const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch(_){status.textContent='تعذر الحفظ: مساحة المتصفح ممتلئة؛ انسخ الملاحظة إلى مكان آمن.';return false}};
const actor=()=>{
  const access=window.RAF_TEST_ADMIN_AUTH||{};
  if(access.role==='employee'&&access.employeeId){const people=safeRead('el3rab-v2-employee-accounts',[]),person=people.find(item=>String(item.id)===String(access.employeeId));return{id:'employee:'+access.employeeId,name:person?.name||person?.username||'موظف'};}
  return{id:'owner',name:'المالك'};
};
const makePage=()=>({title:'',text:'',type:'note',items:[]});
const validPage=(row)=>({title:String(row?.title||'').slice(0,100),text:String(row?.text||'').slice(0,5000),type:row?.type==='todo'?'todo':'note',items:Array.isArray(row?.items)?row.items.slice(0,200).map(t=>({label:String(t?.label||'').slice(0,250),done:!!t?.done})):[],reference:row?.reference&&typeof row.reference==='object'?{title:String(row.reference.title||'').slice(0,150),url:String(row.reference.url||'').slice(0,700)}:null,image:/^data:image\/(?:webp|jpeg|png);base64,/.test(String(row?.image||''))?String(row.image).slice(0,450000):'',source:row?.source&&typeof row.source==='object'?{id:String(row.source.id||'').slice(0,120),author:String(row.source.author||'').slice(0,120),at:String(row.source.at||'').slice(0,50)}:null});
let currentActorId='',draftState=null,settingDraft=false;
const currentPage=()=>draftState?.pages?.[draftState.active]||null;
function storePageFields(){const item=currentPage();if(!item||settingDraft)return;item.title=title.value.slice(0,100);item.text=text.value.slice(0,5000)}
function renderTasks(){todoItems.replaceChildren();const item=currentPage();if(!item)return;
 item.items.forEach((task,index)=>{
   const row=document.createElement('div');row.className='raf-notes-task-row'+(task.done?' done':'');
   const check=document.createElement('input');check.type='checkbox';check.checked=!!task.done;check.setAttribute('aria-label','تمت المهمة');
   check.addEventListener('change',()=>{task.done=check.checked;row.classList.toggle('done',task.done);saveDraft()});
   const entry=document.createElement('input');entry.type='text';entry.value=task.label;entry.maxLength=250;entry.setAttribute('aria-label','نص المهمة');
   entry.addEventListener('input',()=>{task.label=entry.value;saveDraft()});
   const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','حذف المهمة');
   remove.addEventListener('click',()=>{item.items.splice(index,1);renderTasks();saveDraft()});
   row.append(check,entry,remove);todoItems.append(row);
 });
}
function renderPersonalPage(){const item=currentPage();if(!item)return;
 settingDraft=true;title.value=item.title;text.value=item.text;
 const todo=item.type==='todo';noteWrap.hidden=todo;todoWrap.hidden=!todo;
 $('rafNotesModeNote').setAttribute('aria-pressed',String(!todo));$('rafNotesModeTodo').setAttribute('aria-pressed',String(todo));
 personalCount.textContent='صفحة '+(draftState.active+1)+' من '+draftState.pages.length;
 prevPersonal.disabled=draftState.active===0;nextPersonal.disabled=draftState.active>=draftState.pages.length-1;
 const attachments=$('rafNotesMediaRef');if(attachments){attachments.replaceChildren();attachments.hidden=!(item.reference?.url||item.image||item.source);
   if(item.source){const by=document.createElement('small');by.textContent='نسخة من '+(item.source.author||'زميل')+' · '+(item.source.at||'')+' · أصل '+item.source.id;attachments.append(by)}
   if(item.reference?.url){const href=window.RAF_TEAM_NOTES_CORE?.safeUrl(item.reference.url,document.baseURI)||'';if(href){const link=document.createElement('a');link.href=href;link.textContent=item.reference.title||'افتح المنتج المرتبط';attachments.append(link)}}
   if(item.image){const img=document.createElement('img');img.src=item.image;img.alt='صورة مرفقة بالورقة المنسوخة';img.loading='lazy';attachments.append(img)}
 }
 renderTasks();settingDraft=false;
}
function setDraft(){const user=actor();currentActorId=user.id;const old=safeRead(personalKey+user.id,{}),saved=safeRead(pagesKey+user.id,null);
 if(saved&&Array.isArray(saved.pages)&&saved.pages.length){draftState={pages:saved.pages.slice(0,200).map(validPage),active:Math.max(0,Math.min(Number(saved.active)||0,saved.pages.length-1))};}
 else draftState={pages:[validPage({title:old.title,text:old.text})],active:0};
 opacity.value=String(old.opacity??95);applyOpacity();renderPersonalPage();
}
function saveDraft(){const id=actor().id;if(id!==currentActorId)setDraft();storePageFields();
 const item=currentPage();const result=save(pagesKey+id,{pages:draftState.pages,active:draftState.active});
 // Preserve the original draft format so other old features still read a normal note.
 if(item&&item.type==='note')save(personalKey+id,{title:item.title,text:item.text,opacity:Number(opacity.value),updatedAt:new Date().toISOString()});
 else{const old=safeRead(personalKey+id,{});save(personalKey+id,{...old,opacity:Number(opacity.value)})}
 return result;
}
function applyOpacity(){pop.style.opacity=String(Math.max(.3,Math.min(1,Number(opacity.value)/100)))}
function toggle(show){pop.hidden=typeof show==='boolean'?!show:!pop.hidden;open.setAttribute('aria-expanded',String(!pop.hidden));through.hidden=pin.hidden=trash.hidden=pop.hidden;if(pop.hidden){saveDraft();through.setAttribute('aria-pressed','false');pop.dataset.clickThrough='false';through.textContent='Click Through — تشغيل'}else{setDraft();title.focus({preventScroll:true})}}
open.addEventListener('click',()=>toggle());$('rafNotesClose').addEventListener('click',()=>toggle(false));
[title,text].forEach(input=>input.addEventListener('input',saveDraft));
opacity.addEventListener('input',()=>{applyOpacity();saveDraft()});
through.addEventListener('click',()=>{const enabled=through.getAttribute('aria-pressed')!=='true';through.setAttribute('aria-pressed',String(enabled));pop.dataset.clickThrough=String(enabled);through.textContent=enabled?'Click Through — إيقاف':'Click Through — تشغيل'});
document.addEventListener('pointerdown',event=>{if(pop.hidden||pop.dataset.clickThrough==='true')return;if(pop.contains(event.target)||$('rafNotesDock').contains(event.target)||$('rafNotesPinnedArea').contains(event.target))return;toggle(false)},true);
for(const [mode,id] of [['note','rafNotesModeNote'],['todo','rafNotesModeTodo']])$(id).addEventListener('click',()=>{storePageFields();currentPage().type=mode;renderPersonalPage();saveDraft()});
const flipPersonal=(offset)=>{storePageFields();const next=draftState.active+offset;if(next<0||next>=draftState.pages.length)return;draftState.active=next;renderPersonalPage();saveDraft();document.dispatchEvent(new CustomEvent('raf:note-action',{detail:{action:'flip',target:$('rafNotesPaper')}}))};
prevPersonal.addEventListener('click',()=>flipPersonal(-1));nextPersonal.addEventListener('click',()=>flipPersonal(1));
$('rafNotesNewPage').addEventListener('click',()=>{storePageFields();if(draftState.pages.length>=200){status.textContent='الحد الأقصى 200 صفحة محلية.';return}draftState.pages.splice(draftState.active+1,0,makePage());draftState.active++;renderPersonalPage();saveDraft()});
$('rafNotesDeletePage').addEventListener('click',()=>{const item=currentPage();if((item.title||item.text||item.items.length)&&!window.confirm('حذف هذه الصفحة ومحتواها؟'))return;
 if(draftState.pages.length===1){draftState.pages=[makePage()];draftState.active=0}else{draftState.pages.splice(draftState.active,1);draftState.active=Math.max(0,Math.min(draftState.active,draftState.pages.length-1))}
 renderPersonalPage();saveDraft()});
$('rafNotesAddTask').addEventListener('click',()=>{const label=todoInput.value.trim();if(!label)return;const item=currentPage();if(item.items.length>=200){status.textContent='الحد الأقصى 200 مهمة في الصفحة.';return}item.items.push({label,done:false});todoInput.value='';renderTasks();saveDraft();todoInput.focus({preventScroll:true})});
todoInput.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();$('rafNotesAddTask').click()}});
function currentNoteAsText(){const item=currentPage();return item.type==='todo'?item.items.map(task=>(task.done?'☑ ':'☐ ')+task.label).join('\n'):text.value}
const published=()=>safeRead(publishedKey,[]).filter(row=>row&&typeof row==='object');
let cursor=0;
function render(){
 const rows=published().slice().sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));
 cursor=Math.max(0,Math.min(cursor,Math.max(0,rows.length-1)));
 const item=rows[cursor];page.classList.remove('raf-note-flip');void page.offsetWidth;page.classList.add('raf-note-flip');page.replaceChildren();
 if(item){const h=document.createElement('h2');h.textContent=item.title||'ملاحظة';const body=document.createElement('p');body.textContent=item.text||'';body.className='raf-notes-body';const by=document.createElement('small');by.textContent='نشرها: '+(item.by||'—')+' · '+(item.at?new Date(item.at).toLocaleString('ar-EG'):'—');page.append(h,body,by)}else{const empty=document.createElement('p');empty.textContent='لا توجد ملاحظات منشورة بعد.';page.append(empty)}
 $('rafNotesPageCounter').textContent=item?(cursor+1)+' / '+rows.length:'0 / 0';$('rafNotesPrev').disabled=cursor===0;$('rafNotesNext').disabled=cursor>=rows.length-1;
}
$('rafNotesPrev').addEventListener('click',()=>{if(cursor<=0)return;cursor=cursor-1;render();document.dispatchEvent(new CustomEvent('raf:note-action',{detail:{action:'flip',target:page}}))});
$('rafNotesNext').addEventListener('click',()=>{if(cursor>=published().length-1)return;cursor=cursor+1;render();document.dispatchEvent(new CustomEvent('raf:note-action',{detail:{action:'flip',target:page}}))});
$('rafNotesPublish').addEventListener('click',()=>{
 const publishingText=currentNoteAsText();if(!publishingText.trim()){status.textContent='أضف ملاحظة أو مهمة قبل النشر.';return}
 const list=published(),user=actor();list.push({id:'note-'+Date.now()+'-'+Math.random().toString(36).slice(2),by:user.name,actorId:user.id,title:title.value.trim(),text:publishingText.trim(),at:new Date().toISOString()});
 if(!save(publishedKey,list.slice(-250))){return}
 document.dispatchEvent(new CustomEvent('raf:note-action',{detail:{action:'publish',target:page}}));document.dispatchEvent(new CustomEvent('raf:history-event',{detail:{kind:'notes',message:'نشر ملاحظة في Note List'}}));
 status.textContent=window.RAF_TEST_MODE?'تم النشر في مساحة TEST المشتركة بين الشاشات، وليس LIVE.':'تم النشر في Note List لهذا المتصفح (محليًا).';text.value='';title.value='';const active=currentPage();active.text='';active.title='';active.items=[];renderPersonalPage();saveDraft();cursor=0;render();
});
// Detached paper is a deliberate snapshot: the draft stays safe in the notebook.
const pinned=$('rafNotesPinnedArea');let nextPin=0;
function pinPaper(){
 const snapshot=currentNoteAsText();if(!snapshot.trim()){status.textContent='اكتب ملاحظة أو مهمة أولًا لتثبيت الورقة.';return}
 const paper=document.createElement('article');paper.className='raf-notes-detached';paper.dataset.pinId=String(++nextPin);
 const heading=document.createElement('strong');heading.textContent=title.value||'ملاحظة شخصية';const contents=document.createElement('p');contents.textContent=snapshot;
 const actions=document.createElement('div'),back=document.createElement('button'),remove=document.createElement('button');
 back.type=remove.type='button';back.textContent='إرجاع للنوتة';remove.textContent='إلى السلة';
 back.addEventListener('click',()=>{title.value=heading.textContent;if(currentPage().type==='todo'){currentPage().items=contents.textContent.split('\n').filter(Boolean).map(line=>({label:line.replace(/^[☑☐]\s*/,''),done:line.startsWith('☑')}));renderTasks()}else{text.value=contents.textContent}saveDraft();paper.classList.add('raf-note-return');setTimeout(()=>paper.remove(),220)});
 remove.addEventListener('click',()=>{document.dispatchEvent(new CustomEvent('raf:note-action',{detail:{action:'crumple',target:paper}}));paper.classList.add('raf-note-throw');setTimeout(()=>paper.remove(),240)});
 const tear=document.createElement('button');tear.type='button';tear.textContent='تقطيع الورقة';tear.addEventListener('click',()=>{document.dispatchEvent(new CustomEvent('raf:note-action',{detail:{action:'tear',target:paper}}));paper.classList.add('raf-note-throw');setTimeout(()=>paper.remove(),350)});actions.append(back,remove,tear);paper.append(heading,contents,actions);paper.style.left=(35+(nextPin%4)*26)+'px';paper.style.top=(125+(nextPin%5)*23)+'px';pinned.append(paper);
 status.textContent='اتثبتت ورقة منفصلة على الشاشة. المسودة الأصلية محفوظة.';
 let drag=null;
 paper.addEventListener('pointerdown',event=>{if(event.target.closest('button'))return;drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:paper.offsetLeft,top:paper.offsetTop};paper.setPointerCapture(event.pointerId)});
 paper.addEventListener('pointermove',event=>{if(!drag||event.pointerId!==drag.id)return;paper.style.left=Math.max(0,Math.min(window.innerWidth-paper.offsetWidth,drag.left+event.clientX-drag.x))+'px';paper.style.top=Math.max(0,Math.min(window.innerHeight-paper.offsetHeight,drag.top+event.clientY-drag.y))+'px'});
 paper.addEventListener('pointerup',event=>{if(!drag||event.pointerId!==drag.id)return;drag=null;const rect=paper.getBoundingClientRect(),bin=trash.getBoundingClientRect();if(rect.left<bin.right&&rect.right>bin.left&&rect.top<bin.bottom&&rect.bottom>bin.top){paper.classList.add('raf-note-throw');setTimeout(()=>paper.remove(),240)}});
}
pin.addEventListener('click',pinPaper);
let longPress=null;
$('rafNotesPaper').addEventListener('pointerdown',event=>{if(event.target.closest('input,textarea,button,label'))return;longPress=setTimeout(()=>{longPress=null;pinPaper()},600)});
for(const kind of ['pointerup','pointerleave','pointercancel'])$('rafNotesPaper').addEventListener(kind,()=>{if(longPress)clearTimeout(longPress);longPress=null});
trash.addEventListener('click',()=>{const last=pinned.lastElementChild;if(last){document.dispatchEvent(new CustomEvent('raf:note-action',{detail:{action:'crumple',target:last}}));last.classList.add('raf-note-throw');setTimeout(()=>last.remove(),240)}});
window.addEventListener('storage',event=>{if(event.key===publishedKey)render()});
window.addEventListener('raf:admin-authenticated',()=>{if(currentActorId!==actor().id)setDraft()});
setDraft();render();
})();
