/* Patch 105 — local, privacy-filtered error center. Never sends diagnostics to a server. */
(()=>{'use strict';const C=window.RAF_ERROR_CORE,host=document.getElementById('errorCenterPanel');if(!C||!host)return;
const $=id=>document.getElementById(id);let rows=[],initialized=false,uiReady=false,longTasks=0;
const auth=()=>window.RAF_TEST_ADMIN_AUTH||{role:'owner'};const key=()=>`raf-error-center-v1:${window.RAF_TEST_MODE?'TEST':'LIVE'}:${auth().role==='employee'?'staff:'+String(auth().employeeId||'unknown'):'owner'}`;
const read=()=>{try{const r=JSON.parse(localStorage.getItem(key())||'[]');return Array.isArray(r)?r:[]}catch(_){return []}};
const persist=()=>{try{localStorage.setItem(key(),JSON.stringify(rows));return true}catch(_){return false}};
function add(event){if(!initialized)return;rows=C.record(rows,{...event,page:location.pathname});persist();render()}
function exportText(text,name,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function filters(){return {q:$('rafErrorSearch').value,type:$('rafErrorType').value,level:$('rafErrorLevel').value,status:$('rafErrorStatus').value,from:$('rafErrorFrom').value,to:$('rafErrorTo').value}}
function render(){if(!uiReady)return;const found=C.filter(rows,filters()),counts=C.count(rows);$('rafErrorTotal').textContent=`${counts.total} خطأ مسجل، ${counts.open} مفتوح، ${counts.resolved} محلول، ${counts.repeat} تكرار`;
 const container=$('rafErrorRows');container.replaceChildren();for(const item of found.slice(0,100)){const card=document.createElement('article');card.className='raf-error-item';card.dataset.errorId=item.id;
 const header=document.createElement('div');header.className='raf-error-head';const title=document.createElement('strong');title.textContent=`${item.level.toUpperCase()} · ${item.type} · ${item.count>1?'تكرر '+item.count+' مرات · ':''}${item.message}`;
 const time=document.createElement('small');time.textContent=new Date(item.time).toLocaleString('ar-EG');header.append(title,time);card.append(header);
 const address=document.createElement('p');address.textContent=`المصدر: ${item.source||'غير محدد'} | السطر: ${item.line||'غير محدد'} | العمود: ${item.column||'غير محدد'} | الصفحة: ${item.page||'—'}`;card.append(address);
 if(item.stack){const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent='تفاصيل الخطأ والـStack';const pre=document.createElement('pre');pre.textContent=item.stack;details.append(summary,pre);card.append(details)}
 const actions=document.createElement('div');actions.className='raf-error-actions';for(const [action,label] of [['copy','نسخ التفاصيل'],['resolve',item.status==='resolved'?'محلول ✓':'تحديد كمحلول'],['delete','حذف السجل']]){const btn=document.createElement('button');btn.type='button';btn.dataset.errorAction=action;btn.textContent=label;actions.append(btn)}card.append(actions);container.append(card)}
 if(!found.length){const p=document.createElement('p');p.textContent='لا توجد أخطاء مسجلة تطابق الفلاتر. الأحداث الجديدة تظهر هنا تلقائيًا بعد تسجيل الدخول.';container.append(p)}
 $('rafErrorShown').textContent=`${Math.min(found.length,100)} معروض من ${found.length}`;
 }
function init(){if(initialized)return;initialized=true;rows=read();uiReady=true;for(const failure of window.RAF_ADMIN_STARTUP_ERRORS||[]){const entry=failure.error||failure;rows=C.record(rows,{type:'javascript',level:'error',message:entry.message||String(entry),source:'admin startup: '+(failure.name||'unknown'),stack:entry.stack||''})}persist();render();$('rafErrorStatusText').textContent='تسجيل محلي مفعل. لا تُرسل الأخطاء لأي خدمة خارجية.';
 ['rafErrorSearch','rafErrorType','rafErrorLevel','rafErrorStatus','rafErrorFrom','rafErrorTo'].forEach(id=>$(id).addEventListener('input',render));
 $('rafErrorRows').addEventListener('click',event=>{const btn=event.target.closest('[data-error-action]');if(!btn)return;const id=btn.closest('[data-error-id]')?.dataset.errorId,row=rows.find(r=>r.id===id);if(!row)return;
 if(btn.dataset.errorAction==='copy'){const text=[row.time,row.type,row.message,row.source,'line '+row.line,'column '+row.column,row.stack].join('\n');navigator.clipboard?.writeText(text).then(()=>$('rafErrorStatusText').textContent='تم نسخ الخطأ.').catch(()=>$('rafErrorStatusText').textContent='المتصفح رفض النسخ.');return}
 if(btn.dataset.errorAction==='resolve')rows=C.resolve(rows,id);if(btn.dataset.errorAction==='delete')rows=rows.filter(r=>r.id!==id);persist();render()});
 $('rafErrorExportCSV').addEventListener('click',()=>exportText('\ufeff'+C.csv(C.filter(rows,filters())),'ala-raf-errors-'+(window.RAF_TEST_MODE?'TEST':'LIVE')+'.csv','text/csv;charset=utf-8'));
 $('rafErrorExportJSON').addEventListener('click',()=>exportText(JSON.stringify(C.filter(rows,filters()),null,2),'ala-raf-errors.json','application/json'));
 $('rafErrorResolveAll').addEventListener('click',()=>{rows=rows.map(r=>({...r,status:'resolved'}));persist();render()});
 $('rafErrorClear').addEventListener('click',()=>{if(!confirm('حذف سجل الأخطاء المحلي لهذا الحساب فقط؟'))return;rows=[];persist();render()});
 $('rafErrorTest').addEventListener('click',()=>add({type:'manual',level:'info',message:'اختبار مركز الأخطاء — حدث يدوي، وليس عطلًا حقيقيًا',source:'raf-error-center.js',line:0}));
 $('rafErrorRefresh').addEventListener('click',()=>{rows=read();render()});
 $('rafErrorDiagnostics').addEventListener('click',()=>{const report=window.RAF_ADMIN_STARTUP_ERRORS||[];const node=$('rafErrorStatusText');node.textContent=`أخطاء بدء الإدارة: ${report.length} · أخطاء الشبكة يمكن تتبعها من Resource Error · مهام واجهة طويلة مسجلة: ${longTasks}`});
 window.addEventListener('storage',event=>{if(event.key===key()){rows=read();render()}});
 try{if('PerformanceObserver' in window&&PerformanceObserver.supportedEntryTypes?.includes('longtask')){new PerformanceObserver(list=>{for(const entry of list.getEntries()){longTasks++;if(entry.duration>=250)add({type:'performance',level:'warning',source:'longtask',message:`تجمّد الواجهة ${Math.round(entry.duration)} ms`})}}).observe({entryTypes:['longtask']})}}catch(_){}
 }
window.addEventListener('error',event=>{if(!initialized)return;
 if(event.target instanceof Element&&event.target!==window){const target=event.target,raw=target.getAttribute('src')||target.getAttribute('href')||'',src=target.currentSrc||raw||'',details=[target.id?'#'+target.id:'',target.className&&typeof target.className==='string'?'.'+target.className.trim().split(/\s+/).join('.'):'' ].filter(Boolean).join('');add({type:'resource',level:'error',source:String(src).split('?')[0]||'مصدر غير محدد',message:'فشل تحميل '+target.tagName+(details?' '+details:'')+(raw&&raw!==src?' (المصدر الأصلي: '+String(raw).slice(0,130)+')':'' )});return}
 const err=event.error||{};add({type:'javascript',level:'error',message:event.message||err.message||'JavaScript error',source:event.filename||'',line:event.lineno,column:event.colno,stack:err.stack||''})},true);
window.addEventListener('unhandledrejection',event=>{if(!initialized)return;const e=event.reason||{};add({type:'promise',level:'error',message:e.message||String(e),stack:e.stack||''})});
window.addEventListener('raf:diagnostic',e=>add(e.detail||{}));
document.addEventListener('raf:admin-authenticated',()=>{initialized=false;init()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{if(!document.body.classList.contains('admin-locked'))init()});else if(!document.body.classList.contains('admin-locked'))init();
window.RAF_ERROR_CENTER={add,read:()=>rows.slice(),render};
})();
