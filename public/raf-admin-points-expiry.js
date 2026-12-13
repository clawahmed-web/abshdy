(function(){'use strict';
/* Admin: points expiry control (item 82). Off by default; saving only writes the
   setting, nothing is deducted anywhere. */
const ID='rafPointsExpiryCard';
async function role(){try{const r=await fetch('/api/access/me',{credentials:'same-origin',cache:'no-store'});const d=await r.json();return d.role}catch{return null}}
async function api(method,body){
 const r=await fetch('/api/admin/settings',{method,credentials:'same-origin',cache:'no-store',headers:body?{'content-type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});
 return {status:r.status,data:await r.json().catch(()=>({}))};
}
function card(host,rev,val){
 document.getElementById(ID)?.remove();
 const sec=document.createElement('section');sec.className='admin-card';sec.id=ID;
 const t=document.createElement('div');t.className='admin-card-title';const h=document.createElement('h2');h.textContent='صلاحية النقاط';t.append(h);
 const note=document.createElement('p');note.className='form-note';note.textContent='البند 82: النقاط بتنتهي بعد المدة المحددة مع تنبيه قبلها. الإعداد ده بيوقف/يشغّل التنبيه بس؛ مفيش خصم تلقائي لأي رصيد من هنا.';
 const form=document.createElement('form');form.className='form-actions';
 const mk=(label,type,attrs)=>{const l=document.createElement('label');l.textContent=label;const i=document.createElement('input');i.type=type;Object.entries(attrs||{}).forEach(([k,v])=>i.setAttribute(k,v));l.append(i);return [l,i]};
 const [le,en]=mk('تشغيل التنبيه','checkbox',{});en.checked=!!val.enabled;
 const [lm,mo]=mk('المدة بالأشهر','number',{min:'1',max:'60',step:'1'});mo.value=val.months||12;
 const [ln,no]=mk('التنبيه قبل الانتهاء (أيام)','number',{min:'0',max:'120',step:'1'});no.value=val.noticeDays==null?30:val.noticeDays;
 const save=document.createElement('button');save.type='submit';save.className='apply-color';save.textContent='حفظ إعداد الصلاحية';
 const st=document.createElement('p');st.className='form-note';st.setAttribute('role','status');st.textContent=val.enabled?'الحالي: مفعّل':'الحالي: متوقف';
 form.append(le,lm,ln,save);
 form.onsubmit=async e=>{e.preventDefault();save.disabled=true;st.textContent='جاري الحفظ...';
  const value={enabled:!!en.checked,months:Number(mo.value),noticeDays:Number(no.value)};
  const r=await api('POST',{group:'pointsExpiry',expectedRevision:rev,value});
  save.disabled=false;
  if(r.status===200&&r.data.ok){const g=r.data.groups&&r.data.groups.pointsExpiry;if(g)rev=g.revision;st.textContent='تم الحفظ: '+(value.enabled?'مفعّل':'متوقف')+' · '+value.months+' شهر · تنبيه '+value.noticeDays+' يوم'}
  else st.textContent=r.status===409?'الإعدادات اتغيرت من مكان تاني؛ حدّث الصفحة وحاول تاني.':'تعذر الحفظ ('+((r.data&&r.data.error)||r.status)+').'};
 sec.append(t,note,form,st);host.append(sec);
}
async function boot(){
 const r=await role();if(r!=='owner')return;
 const host=document.getElementById('loyaltyPanel')||document.querySelector('.admin-content')||document.querySelector('main');
 if(!host)return;
 const s=await api('GET');
 const g=s.data&&s.data.groups&&s.data.groups.pointsExpiry;
 card(host,g?g.revision:'',g?g.value:{enabled:false,months:12,noticeDays:30});
}
let n=0;const t=setInterval(()=>{if(++n>40)return clearInterval(t);if(document.getElementById('loyaltyPanel')||document.querySelector('.admin-panel')){clearInterval(t);boot()}},500);
})();
