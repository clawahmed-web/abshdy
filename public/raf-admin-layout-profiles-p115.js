/* Patch 115: protected classic layout + named, removable per-admin custom layouts.
   Templates store structural controls only; original admin pages are never replaced. */
(()=>{'use strict';
 const root=document.getElementById('rafControlBuilder');if(!root)return;
 const env=(window.RAF_TEST_MODE||new URLSearchParams(location.search).has('raf_test'))?'TEST':'LIVE';
 const actor=()=>{const auth=window.RAF_TEST_ADMIN_AUTH;return auth?.role==='employee'?'employee:'+String(auth.employeeId||'unknown').slice(0,64):'owner'};
 const baseKey=()=>`raf-admin-control-builder-v2:${env}:${actor()}`;
 const collectionKey=()=>`raf-admin-layout-profiles-p115:${env}:${actor()}`;
 const parse=(s,f)=>{try{return JSON.parse(s)||f}catch{return f}};
 const collection=()=>{const v=parse(localStorage.getItem(collectionKey()),null);return v&&Array.isArray(v.list)?v:{active:'base',list:[]}};
 let profile=collection();
 const legacy=parse(localStorage.getItem(baseKey()),null);
 if(legacy?.sections?.length&&!profile.list.length){const id='legacy-custom';profile.list=[{id,name:'تصميمي السابق',layout:legacy}];profile.active=id;try{localStorage.setItem(collectionKey(),JSON.stringify(profile))}catch(_){}}
 const bar=document.createElement('div');bar.className='raf-builder-profile-bar';bar.innerHTML=`<strong>التصميم الأساسي محفوظ ولا يمكن حذفه</strong><label>اختار تصميم الإدارة<select id="rafProfileSelect"></select></label><label>اسم التصميم الشخصي<input id="rafProfileName" maxlength="60" placeholder="تنظيم المبيعات والكتب"></label><button type="button" id="rafProfileSaveAs">حفظ كتصميم جديد</button><button type="button" id="rafProfileRename">تعديل الاسم</button><button type="button" id="rafProfileDelete">حذف التصميم الشخصي</button><span id="rafProfileMsg" role="status"></span>`;
 root.querySelector('.raf-builder-header')?.after(bar);
 const $=s=>bar.querySelector(s),say=t=>{$('#rafProfileMsg').textContent=t};
 const persist=()=>{try{localStorage.setItem(collectionKey(),JSON.stringify(profile));return true}catch{say('مساحة الحفظ ممتلئة');return false}};
 function paint(){const select=$('#rafProfileSelect');select.replaceChildren();const base=document.createElement('option');base.value='base';base.textContent='الأساسي الأصلي (محمي)';select.append(base);
 for(const p of profile.list){const opt=document.createElement('option');opt.value=p.id;opt.textContent=p.name;select.append(opt)}select.value=profile.active||'base';const item=profile.list.find(p=>p.id===profile.active);$('#rafProfileName').value=item?.name||'';$('#rafProfileDelete').disabled=!item;$('#rafProfileRename').disabled=!item;}
 function activate(id){if(id!=='base'&&!profile.list.some(x=>x.id===id))return;profile.active=id;persist();
 const active=profile.list.find(x=>x.id===id);try{if(active)localStorage.setItem(baseKey(),JSON.stringify(active.layout));else localStorage.removeItem(baseKey())}catch{say('تعذر تغيير التصميم');return}
 location.reload();}
 $('#rafProfileSelect').onchange=ev=>activate(ev.target.value);
 $('#rafProfileSaveAs').onclick=()=>{const layout=parse(localStorage.getItem(baseKey()),null);if(!layout?.sections?.length){say('احفظ التقسيم من «حفظ التصميم بالكامل» أولًا.');return}const name=$('#rafProfileName').value.trim().slice(0,60)||'تصميم شخصي '+(profile.list.length+1);
 if(profile.list.length>=40){say('الحد الأقصى 40 تصميمًا محليًا.');return}const id='layout-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);profile.list.push({id,name,layout});profile.active=id;persist();paint();say('اتحفظ تصميم مستقل. التصميم الأصلي محمي.');};
 $('#rafProfileRename').onclick=()=>{const item=profile.list.find(x=>x.id===profile.active);if(!item)return;const n=$('#rafProfileName').value.trim().slice(0,60);if(!n)return say('اكتب اسمًا للتصميم');item.name=n;persist();paint();say('اتغير الاسم.');};
 $('#rafProfileDelete').onclick=()=>{const item=profile.list.find(x=>x.id===profile.active);if(!item)return; if(!confirm('حذف التصميم «'+item.name+'»؟ مش هيتأثر التصميم الأساسي أو بيانات الموقع.'))return;profile.list=profile.list.filter(x=>x.id!==item.id);profile.active='base';persist();localStorage.removeItem(baseKey());location.reload();};
 // The builder emits this event after verifying localStorage, for both drag autosave and manual save.
 // An edit on the protected classic view automatically becomes a new PERSONAL layout.
 window.addEventListener('raf:builder-layout-saved',event=>{
  const layout=event.detail?.layout;if(!layout||!Array.isArray(layout.sections))return;
  let item=profile.list.find(x=>x.id===profile.active);
  if(!item){if(profile.list.length>=40){say('الحد الأقصى 40 تصميمًا شخصيًا؛ احذف واحدًا قبل حفظ تصميم جديد.');return;}
   const id='layout-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
   item={id,name:'تصميم شخصي '+(profile.list.length+1),layout};profile.list.push(item);profile.active=id;
  }else item.layout=layout;
  if(persist()){paint();say('تم حفظ التقسيم تلقائيًا في تصميمك الشخصي. الأصل محمي.');}
 });
 const fileImport=root.querySelector('#rafBuilderImport');fileImport?.addEventListener('change',()=>say('التصميم المستورد مسودة؛ احفظه أولًا ثم احفظه كتصميم شخصي، مش كبديل للأصل.'));
 // Restore active layout at startup if previous session was interrupted.
 paint();
})();
