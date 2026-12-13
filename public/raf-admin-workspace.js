/* Patch 105 — personalized workspace. Complements (does not replace) existing menu editor. */
(()=>{'use strict';const C=window.RAF_WORKSPACE_CORE,host=document.getElementById('workspacePanel');if(!C||!host)return;
const $=id=>document.getElementById(id),keyPrefix='raf-personal-workspace-v2:',nav=document.querySelector('.admin-nav');
const sections=()=>{
 const a=window.RAF_TEST_ADMIN_AUTH||{},staff=a.role==='employee';let member=null;
 if(staff){try{const people=JSON.parse(localStorage.getItem('el3rab-v2-employee-accounts')||'[]');member=people.find(p=>String(p.id)===String(a.employeeId))||null}catch(_){}}
 return [...nav.querySelectorAll('.admin-nav-item[data-panel]')].filter(b=>{
  const id=b.dataset.panel;if(b.hidden||id==='workspacePanel'||id==='errorCenterPanel')return false;
  if(!staff)return true;
  if(['passwordsPanel','staffPanel'].includes(id))return false;
  return member?.accessMode==='full'||Array.isArray(member?.permissions)&&member.permissions.includes(id)||id==='notesPanel';
 }).map(b=>({id:b.dataset.panel,label:b.textContent.replace(/\s+NEW\s*/g,' ').trim().slice(0,65)}));
};
const auth=()=>window.RAF_TEST_ADMIN_AUTH||{role:'owner'},actor=()=>auth().role==='employee'?'staff:'+String(auth().employeeId||'unknown'):'owner';
const key=()=>keyPrefix+(window.RAF_TEST_MODE?'TEST:':'LIVE:')+actor();
let state=C.blank(),editing='',history=[],future=[],preview=false,selectedGroup='',search='',initialized=false;
const status=msg=>{const output=$('rafWorkspaceStatus');if(output)output.textContent=msg};
const columns=()=>Math.max(1,Math.min(3,Number(state.columns)||2));
function load(){try{state=C.normalize(JSON.parse(localStorage.getItem(key())||'null'),sections().map(s=>s.id))}catch(_){state=C.blank()}}
function backup(){history.push(JSON.stringify(state));if(history.length>30)history.shift();future=[]}
function save(message){state=C.normalize({...state,updatedAt:new Date().toISOString()},sections().map(s=>s.id));try{localStorage.setItem(key(),JSON.stringify(state));render();status(message||'تم حفظ تصميم لوحة الإدارة لهذا الحساب على هذا الجهاز.');document.dispatchEvent(new CustomEvent('raf:history-event',{detail:{kind:'settings',message:'تحديث تصميم لوحة الإدارة الشخصية'}}))}catch(_){status('تعذر حفظ التصميم: مساحة التخزين المحلي غير كافية.')}}
function change(next,message){backup();state=next;save(message)}
function download(text,name,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function selectOptions(el,items,placeholder){const old=el.value;el.replaceChildren();if(placeholder){const option=document.createElement('option');option.value='';option.textContent=placeholder;el.append(option)}for(const {id,label} of items){const option=document.createElement('option');option.value=id;option.textContent=label;el.append(option)}if(items.some(x=>x.id===old))el.value=old}
function syncSelectors(){selectOptions($('rafWorkspaceSection'),sections());selectOptions($('rafWorkspaceGroupFilter'),[...new Set(state.tiles.map(t=>t.group).filter(Boolean))].map(g=>({id:g,label:g})),'كل المجموعات')}
function render(){if(!initialized)return;syncSelectors();$('rafWorkspaceName').value=state.name;$('rafWorkspaceColumns').value=String(columns());$('rafWorkspaceCompact').checked=state.compact;$('rafWorkspaceAccent').value=state.accent;
 $('rafWorkspaceCount').textContent=state.tiles.length+' كارت · '+state.tiles.filter(t=>!t.hidden).length+' ظاهر';$('rafWorkspaceUndo').disabled=!history.length;$('rafWorkspaceRedo').disabled=!future.length;
 $('rafWorkspaceCanvas').style.setProperty('--workspace-columns',String(columns()));$('rafWorkspaceCanvas').style.setProperty('--workspace-accent',state.accent);$('rafWorkspaceCanvas').classList.toggle('compact',state.compact);$('rafWorkspaceCanvas').classList.toggle('preview',preview);
 $('rafWorkspacePreview').textContent=preview?'عودة للتعديل':'معاينة اللوحة';$('rafWorkspaceEditor').hidden=preview;
 const q=search.toLocaleLowerCase().trim(),group=selectedGroup;const tiles=C.visible(state,{search:q,group});const canvas=$('rafWorkspaceCanvas');canvas.replaceChildren();
 for(const tile of tiles){const card=document.createElement('article');card.className='raf-workspace-tile';card.dataset.tile=tile.id;card.draggable=!preview;card.style.gridColumn=`span ${Math.min(columns(),tile.span)}`;
 const headline=document.createElement('div');headline.className='raf-workspace-tile-head';const icon=document.createElement('span');icon.textContent=tile.icon||({section:'▣',note:'▤',link:'↗',separator:'—'}[tile.kind]||'');const title=document.createElement('strong');title.textContent=tile.label;headline.append(icon,title);if(tile.pinned){const pin=document.createElement('span');pin.textContent='📌';pin.title='مثبت بالأعلى';headline.append(pin)}card.append(headline);
 if(tile.description){const p=document.createElement('p');p.textContent=tile.description;card.append(p)}const actions=document.createElement('div');actions.className='raf-workspace-tile-actions';
 const buttons=tile.kind==='section'?[['open','فتح القسم']]:tile.kind==='link'?[['open','فتح الرابط']]:[];if(!preview)buttons.push(['edit','تعديل'],['up','↑'],['down','↓'],['span','عرض'],['pin',tile.pinned?'إلغاء التثبيت':'تثبيت'],['hide','إخفاء'],['copy','نسخ'],['remove','حذف']);
 for(const [action,label]of buttons){const b=document.createElement('button');b.type='button';b.dataset.workspaceAction=action;b.textContent=label;b.setAttribute('aria-label',label+' '+tile.label);actions.append(b)}card.append(actions);canvas.append(card)}
 if(!tiles.length){const empty=document.createElement('p');empty.className='raf-workspace-empty';empty.textContent=state.tiles.length?'لا توجد كروت مطابقة للبحث أو الفلتر.':'اللوحة فاضية. أضف قسمًا من القائمة أو ابدأ بقالب جاهز.';canvas.append(empty)}
 }
function setEditor(tile){editing=tile?.id||'';$('rafWorkspaceCardTitle').value=tile?.label||'';$('rafWorkspaceCardDescription').value=tile?.description||'';$('rafWorkspaceCardGroup').value=tile?.group||'';$('rafWorkspaceCardIcon').value=tile?.icon||'';$('rafWorkspaceCardSource').value=tile?.kind==='link'?tile.source:'';$('rafWorkspaceKind').value=tile?.kind||'section';$('rafWorkspaceSaveCard').textContent=tile?'تحديث الكارت':'إضافة كارت جديد';}
function init(){if(initialized)return;initialized=true;load();render();status('لوحتك شخصية ومحلية، ولا تغيّر ترتيب أو بيانات الموقع ولا صلاحيات الموظفين.');
 $('rafWorkspaceSection').addEventListener('change',()=>{if($('rafWorkspaceKind').value==='section')$('rafWorkspaceCardTitle').value=sections().find(x=>x.id===$('rafWorkspaceSection').value)?.label||''});
 $('rafWorkspaceKind').addEventListener('change',e=>{const kind=e.target.value;$('rafWorkspaceSectionWrap').hidden=kind!=='section';$('rafWorkspaceLinkWrap').hidden=kind!=='link';if(kind==='separator')$('rafWorkspaceCardTitle').value='فاصل مجموعة'});
 $('rafWorkspaceSaveCard').addEventListener('click',()=>{const kind=$('rafWorkspaceKind').value,existing=state.tiles.find(t=>t.id===editing);if(existing&&existing.kind!==kind){status('نوع الكارت لا يتغير أثناء التعديل؛ احذف الكارت وأضف نوعًا جديدًا.');return}
 const source=kind==='section'?$('rafWorkspaceSection').value:kind==='link'?$('rafWorkspaceCardSource').value.trim():'';
 if(kind==='link'&&!C.safeURL(source)){status('الرابط لازم يبدأ بـ HTTPS أو HTTP.');return}if(kind==='section'&&!sections().some(s=>s.id===source)&&!existing){status('اختار قسمًا مسموحًا من القائمة.');return}
 const values={label:$('rafWorkspaceCardTitle').value||sections().find(x=>x.id===source)?.label||'كارت',description:$('rafWorkspaceCardDescription').value,group:$('rafWorkspaceCardGroup').value,icon:$('rafWorkspaceCardIcon').value};const allowed=sections().map(s=>s.id);
 const next=existing?C.edit(state,editing,values,allowed):C.add(state,{...C.create(kind,source,values.label,values.description),...values},allowed);
 if(next.tiles.length===state.tiles.length&&!existing){status('وصلت للحد الأقصى 80 كارتًا.');return}change(next,existing?'تم تعديل الكارت.':'تمت إضافة الكارت.');setEditor(null)});
 $('rafWorkspaceCanvas').addEventListener('click',event=>{const b=event.target.closest('[data-workspace-action]');if(!b)return;const tile=state.tiles.find(t=>t.id===b.closest('[data-tile]')?.dataset.tile);if(!tile)return;const allowed=sections().map(s=>s.id);const action=b.dataset.workspaceAction;
 if(action==='open'){if(tile.kind==='section'){nav.querySelector('[data-panel="'+tile.source+'"]')?.click()}else if(tile.kind==='link'){window.open(tile.source,'_blank','noopener,noreferrer')}return}
 if(action==='edit'){setEditor(tile);$('rafWorkspaceEditor').hidden=false;return}
 if(action==='remove'){if(!confirm('حذف الكارت من لوحتك فقط؟ القسم الأصلي مش هيتحذف.'))return;change(C.remove(state,tile.id,allowed),'الكارت اتشال من لوحتك.');return}
 const next=action==='up'?C.move(state,tile.id,-1,allowed):action==='down'?C.move(state,tile.id,1,allowed):action==='copy'?C.duplicate(state,tile.id,allowed):action==='span'?C.edit(state,tile.id,{span:tile.span%columns()+1},allowed):action==='pin'?C.edit(state,tile.id,{pinned:!tile.pinned},allowed):action==='hide'?C.edit(state,tile.id,{hidden:true},allowed):state;change(next,'اتحفظ التعديل.')});
 let drag='';const canvas=$('rafWorkspaceCanvas');canvas.addEventListener('dragstart',e=>{drag=e.target.closest('[data-tile]')?.dataset.tile||'';if(e.dataTransfer)e.dataTransfer.effectAllowed='move'});canvas.addEventListener('dragover',e=>{if(e.target.closest('[data-tile]'))e.preventDefault()});canvas.addEventListener('drop',e=>{const tile=e.target.closest('[data-tile]');if(!drag||!tile||tile.dataset.tile===drag)return;e.preventDefault();const targetIndex=state.tiles.findIndex(t=>t.id===tile.dataset.tile);change(C.moveTo(state,drag,targetIndex,sections().map(s=>s.id)),'اتحفظ ترتيب الكروت بالسحب.');drag=''});
 $('rafWorkspaceSearch').addEventListener('input',e=>{search=e.target.value;render()});$('rafWorkspaceGroupFilter').addEventListener('change',e=>{selectedGroup=e.target.value;render()});$('rafWorkspaceShowHidden').addEventListener('click',()=>{change({...state,tiles:state.tiles.map(t=>({...t,hidden:false}))},'كل الكروت المخفية رجعت.');});
 $('rafWorkspaceName').addEventListener('change',e=>change({...state,name:C.clean(e.target.value)||'لوحة إدارتي'},'تم حفظ اسم اللوحة.'));
 $('rafWorkspaceColumns').addEventListener('change',e=>change({...state,columns:Number(e.target.value)},'تم حفظ عدد الأعمدة.'));
 $('rafWorkspaceAccent').addEventListener('change',e=>change({...state,accent:e.target.value},'اتغير لون التمييز.'));
 $('rafWorkspaceCompact').addEventListener('change',e=>change({...state,compact:e.target.checked},'تم تحديث كثافة الكروت.'));
 $('rafWorkspacePreview').addEventListener('click',()=>{preview=!preview;render()});
 $('rafWorkspaceUndo').addEventListener('click',()=>{if(!history.length)return;future.push(JSON.stringify(state));state=C.normalize(JSON.parse(history.pop()),sections().map(s=>s.id));save('تم التراجع عن آخر تغيير.')});
 $('rafWorkspaceRedo').addEventListener('click',()=>{if(!future.length)return;history.push(JSON.stringify(state));state=C.normalize(JSON.parse(future.pop()),sections().map(s=>s.id));save('تمت إعادة التغيير.')});
 $('rafWorkspacePreset').addEventListener('change',e=>{if(!e.target.value)return;if(state.tiles.length&&!confirm('القالب هيستبدل كروت لوحتك الحالية، متابعة؟')){e.target.value='';return}change(C.preset(e.target.value,sections()),'تم تطبيق القالب، وتقدر تعدله بالكامل.');e.target.value=''});
 $('rafWorkspaceClear').addEventListener('click',()=>{if(!confirm('تبدأ بلوحة فاضية؟ يمكن التراجع مرة واحدة أو أكثر.'))return;change(C.blank(),'تم إنشاء لوحة فاضية.')});
 $('rafWorkspaceExport').addEventListener('click',()=>download(C.exportJSON(state),'ala-raf-personal-dashboard.json','application/json'));
 $('rafWorkspaceImport').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>100000)throw Error('File too large');const next=C.importJSON(await file.text(),sections().map(s=>s.id));change(next,'تم استيراد تصميم اللوحة فقط، بدون أي بيانات عملاء أو صلاحيات.')}catch(_){status('ملف التصميم غير صالح أو أكبر من المسموح.')}e.target.value=''});
 window.addEventListener('storage',e=>{if(e.key===key()){load();history=[];future=[];render();status('تم تحديث لوحتك من علامة تبويب أخرى.')}});
 document.addEventListener('keydown',e=>{if(!host.classList.contains('active'))return;if((e.ctrlKey||e.metaKey)&&e.key==='z'&&!/input|textarea/i.test(document.activeElement?.tagName||'')){e.preventDefault();$('rafWorkspaceUndo').click()}});
 }
document.addEventListener('raf:admin-authenticated',()=>{if(!initialized)init();else{load();render()}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{if(!document.body.classList.contains('admin-locked'))init();});else if(!document.body.classList.contains('admin-locked'))init();
window.RAF_WORKSPACE_UI={init,render};
})();
