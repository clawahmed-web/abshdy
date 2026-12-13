/* Patch 97: personal audio playlists within the local admin preview. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const form=$('rafStaffPlaylistForm');if(!form)return;
const sourceKey='raf-staff-playlist-v1:';
const media=window.EL3RAB_MEDIA;
const feedback=$('rafStaffPlaylistFeedback'),host=$('rafStaffPlaylistList');
const audio=$('rafStaffAudioPlayer'),dock=$('rafStaffAudioDock'),audioTitle=$('rafStaffAudioTitle');
const resumeKey='raf-public-music-resume-v1';let currentRow=null;
let lastSave=0;const save=event=>{if(!currentRow)return;if(event?.type==='timeupdate'&&Date.now()-lastSave<1000)return;lastSave=Date.now();try{const state={id:currentRow.id,source:currentRow.source,title:currentRow.title,time:audio.currentTime||0,playing:!audio.paused&&!audio.ended,volume:audio.volume,privateOwner:currentRow.privateOwner||'',at:Date.now()};localStorage.setItem(resumeKey,JSON.stringify(state));if(state.privateOwner)localStorage.setItem('raf-staff-last:'+state.privateOwner,JSON.stringify(state))}catch(_){}};
for(const event of ['play','pause','seeked','ended','volumechange','timeupdate'])audio.addEventListener(event,save);
window.addEventListener('pagehide',()=>save());

// Dock is outside the hidden-by-sidebar music panel, so playing audio survives
// switching between admin sections within this document.
document.body.appendChild(dock);
let blobUrl=null,loadedUser='',queue=[],queueOwner='';
const actor=()=>{
 const a=window.RAF_TEST_ADMIN_AUTH||null;
 if(!a||!['owner','employee'].includes(a.role))return '';
 return a.role==='employee'&&a.employeeId?'employee:'+String(a.employeeId):a.role==='owner'?'owner':'';
};
const get=()=>{const id=actor();if(!id)return [];try{const arr=JSON.parse(localStorage.getItem(sourceKey+id)||'[]');return Array.isArray(arr)?arr:[]}catch(_){return[]}};
const put=arr=>{const id=actor();if(!id){feedback.textContent='سجل دخولك قبل تعديل قائمة التشغيل.';return false}try{localStorage.setItem(sourceKey+id,JSON.stringify(arr));return true}catch(_){feedback.textContent='الحفظ فشل؛ مساحة المتصفح ممتلئة.';return false}};
const say=message=>{feedback.textContent=message};
const close=(keepQueue=false)=>{save();currentRow=null;audio.pause();audio.removeAttribute('src');audio.load();delete audio.dataset.trackId;dock.hidden=true;if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=null;if(!keepQueue){queue=[];queueOwner=''}};
$('rafStaffAudioClose').addEventListener('click',()=>close());
function render(){
 const rows=get();host.replaceChildren();
 if(!actor()){const p=document.createElement('p');p.textContent='سجل دخولك لعرض قوائمك الشخصية.';host.append(p);return;}
 if(!rows.length){const para=document.createElement('p');para.textContent='قوائمك الشخصية فارغة. أضف مقطعًا صوتيًا.';host.append(para);return}
 const groups=new Map();
 rows.forEach(row=>{const name=String(row.playlist||'قائمتي').slice(0,50);if(!groups.has(name))groups.set(name,[]);groups.get(name).push(row)});
 for(const [name,entries] of groups){
  const section=document.createElement('section');section.className='raf-track-group';
  const title=document.createElement('h3');title.textContent=name+' ('+entries.length+' مقطع)';
  const all=document.createElement('button');all.type='button';all.textContent='تشغيل القائمة';all.setAttribute('aria-label','تشغيل قائمة '+name);
  all.addEventListener('click',()=>{queue=entries.map(row=>row.id);queueOwner=actor();playTrack(entries[0],true)});
  section.append(title,all);
  for(const row of entries){
   const box=document.createElement('div');box.className='manage-row';
   const track=document.createElement('strong');track.textContent=row.title||'مقطع شخصي';
   const actions=document.createElement('div');actions.className='manage-actions';
   const play=document.createElement('button');play.type='button';play.textContent='تشغيل';
   play.addEventListener('click',()=>{queue=[];queueOwner='';playTrack(row)});
   const del=document.createElement('button');del.type='button';del.className='danger';del.textContent='حذف';
   del.addEventListener('click',async()=>{
    if(!confirm('حذف هذا المقطع من قائمة الموظف الخاصة؟'))return;
    const remaining=get().filter(t=>t.id!==row.id);
    if(!put(remaining))return;
    if(row.source?.startsWith('media:')){try{await media?.remove(row.source.slice(6))}catch(_){}}
    queue=queue.filter(id=>id!==row.id);
    if(audio.dataset.trackId===row.id)close();render();say('اتحذف المقطع من قائمتك فقط.');
   });
   actions.append(play,del);box.append(track,actions);section.append(box);
  }
  host.append(section);
 }
}
audio.addEventListener('ended',()=>{
 if(queueOwner!==actor()){close();return}
 const current=queue.indexOf(audio.dataset.trackId),next=queue[current+1];
 if(!next){close();return}
 const row=get().find(track=>track.id===next);
 if(!row){close();return}
 playTrack(row,true);
});
async function playTrack(row,keepQueue=false,resume=null){
 const who=actor();if(!who){say('سجل دخولك أولًا.');return}close(keepQueue);currentRow={...row,privateOwner:Object.hasOwn(row,'privateOwner')?row.privateOwner:who};
 try{
  if(row.source.startsWith('media:')){
   const file=await media?.get(row.source.slice(6));
   if(!file||who!==actor())throw new Error('الملف غير متاح للحساب الحالي.');
   blobUrl=URL.createObjectURL(file);audio.src=blobUrl;
  }else{
   if(!/^https:\/\//i.test(row.source))throw new Error('التشغيل يقبل رابط HTTPS مباشر.');
   audio.src=row.source;
  }
  audio.dataset.trackId=row.id;audioTitle.textContent=row.title;dock.hidden=false;
  audio.preload='auto';audio.load();
  if(resume){await new Promise(resolve=>{if(audio.readyState>=1)return resolve();audio.addEventListener('loadedmetadata',resolve,{once:true});audio.addEventListener('error',resolve,{once:true})});audio.currentTime=Number(resume.time)||0;audio.volume=Number(resume.volume??1)}
  if(!resume||resume.playing){try{await audio.play()}catch(_){say('اضغط تشغيل في المشغّل لبدء الصوت.')}}
 }catch(err){say('تعذر تشغيل المقطع: '+String(err.message||'المصدر غير مدعوم'))}
}
form.addEventListener('submit',async event=>{
 event.preventDefault();
 const title=$('rafStaffTrackTitle').value.trim()||'مقطع شخصي',playlist=String($('rafStaffPlaylistName').value||'').trim().slice(0,50)||'قائمتي',url=$('rafStaffTrackUrl').value.trim();
 const file=$('rafStaffTrackFile').files?.[0];
 if(!file&&!url){say('ارفع ملفًا صوتيًا أو أدخل رابط HTTPS مباشرًا.');return}
 if(url&&!/^https:\/\//i.test(url)){say('الرابط لازم يبدأ بـ https://');return}
 if(file&&(!file.type.startsWith('audio/')||file.size>30*1024*1024)){say('اختر ملفًا صوتيًا لا يتجاوز 30 ميجابايت.');return}
 const who=actor();if(!who){say('سجل دخولك قبل إضافة المقطع.');return}const id='staff-'+Date.now()+'-'+Math.random().toString(36).slice(2);
 let source=url;
 if(file){
  if(!media){say('حفظ الملفات غير مدعوم في هذا المتصفح.');return}
  try{await media.put(sourceKey+who+':'+id,file);source='media:'+sourceKey+who+':'+id}catch(_){say('تعذر حفظ الملف في التخزين المحلي.');return}
 }
 if(who!==actor()){say('تغير الحساب أثناء الرفع؛ أعد المحاولة.');return}
 const rows=get();rows.push({id,title,playlist,source,addedAt:new Date().toISOString()});
 if(!put(rows)){if(source.startsWith('media:'))media?.remove(source.slice(6)).catch(()=>{});return}
 form.reset();render();say('اتضاف المقطع إلى قائمة «'+playlist+'» لحسابك فقط.');
});
window.addEventListener('raf:admin-authenticated',()=>{if(actor()!==loadedUser){loadedUser=actor();close();render()}});
loadedUser=actor();render();
function restore(){try{let state=JSON.parse(localStorage.getItem(resumeKey)||'null');if(!actor())return;
 if(actor().startsWith('employee:')&&(!state||state.privateOwner!==actor())){const own=JSON.parse(localStorage.getItem('raf-staff-last:'+actor())||'null'),rows=get();const row=rows.find(t=>t.id===own?.id)||rows[0];if(row){playTrack(row,false,{...(own||{}),playing:false});return}}
 if(!state)return;if(state.privateOwner&&state.privateOwner!==actor())return;const row=state.privateOwner?get().find(t=>t.id===state.id):{id:state.id,source:state.source,title:state.title||'مشغل موسيقى المكتبة',privateOwner:''};if(row)playTrack(row,false,{...state,playing:false})
 }catch(_){}}
// Restore remains available only through a deliberate track selection.
// The admin Media button owns the floating player, so do not spawn another dock on load.
})();
