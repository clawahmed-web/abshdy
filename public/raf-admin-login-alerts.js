(function(){'use strict';
/* 180 (admin half): show the owner the sign-ins from browsers an account has not
   used before. Read-only: it lists what the server recorded, it changes nothing. */
const ID='rafLoginAlertsCard';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const when=x=>{const t=Date.parse(x||'');return Number.isFinite(t)?new Date(t).toLocaleString('ar-EG',{timeZone:'Africa/Cairo'}):'—'};
async function load(box){
  const list=box.querySelector('[data-alerts]');
  list.textContent='جارٍ التحميل…';
  try{
    const r=await fetch('/api/b/admin/login-alerts',{credentials:'same-origin',cache:'no-store'});
    if(r.status===401||r.status===403){box.remove();return}
    const d=await r.json().catch(()=>({}));
    const rows=Array.isArray(d.alerts)?d.alerts:[];
    if(!rows.length){list.innerHTML='<p class="form-note">لا توجد عمليات دخول من متصفح جديد.</p>';return}
    list.innerHTML='<table><thead><tr><th>الوقت</th><th>الحساب</th><th>النوع</th><th>المتصفح</th><th>الشبكة</th></tr></thead><tbody>'+
      rows.slice(0,40).map(a=>'<tr><td>'+esc(when(a.created_at))+'</td><td dir="ltr">'+esc(a.customer_id||'')+'</td><td>'+esc(a.scope==='staff'?'فريق':'عميل')+'</td><td class="raf-ua">'+esc(a.ua||'')+'</td><td dir="ltr">'+esc(a.ip_masked||'—')+'</td></tr>').join('')+'</tbody></table>';
  }catch(e){list.innerHTML='<p class="form-note">تعذر تحميل التنبيهات.</p>'}
}
function mount(host){
  if(document.getElementById(ID))return;
  const sec=document.createElement('section');sec.className='admin-card';sec.id=ID;
  const t=document.createElement('div');t.className='admin-card-title';
  const h=document.createElement('h2');h.textContent='دخول من جهاز جديد';t.append(h);
  const b=document.createElement('button');b.type='button';b.className='admin-btn';b.textContent='تحديث';t.append(b);
  const note=document.createElement('p');note.className='form-note';note.textContent='البند 180: كل دخول من متصفح لم يُستخدم قبل كده على الحساب يظهر هنا. التنبيه بيستنّى أول دخول بس، وتغيير الشبكة لوحده مش تنبيه.';
  const list=document.createElement('div');list.setAttribute('data-alerts','');
  sec.append(t,note,list);host.append(sec);
  b.onclick=()=>load(sec);
  load(sec);
}
let n=0;const timer=setInterval(()=>{if(++n>40)return clearInterval(timer);
  const host=document.getElementById('loyaltyPanel')||document.querySelector('.admin-content')||document.querySelector('main');
  if(host){clearInterval(timer);mount(host)}},500);
})();
