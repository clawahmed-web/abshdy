(function(){'use strict';
/* Admin: referral program settings (item 34). Owner only.
   Every number here is the owner's to set; the code ships with no default values. */
const ID='rafReferralsCard';
async function role(){try{const r=await fetch('/api/access/me',{credentials:'same-origin',cache:'no-store'});const d=await r.json();return d.role}catch{return null}}
async function api(method,body){
 const r=await fetch('/api/admin/settings',{method,credentials:'same-origin',cache:'no-store',headers:body?{'content-type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});
 return {status:r.status,data:await r.json().catch(()=>({}))};
}
function field(label,type,attrs,value,placeholder){
 const l=document.createElement('label');l.textContent=label;
 const i=document.createElement('input');i.type=type;
 Object.entries(attrs||{}).forEach(([k,v])=>i.setAttribute(k,v));
 if(value!==undefined&&value!==null&&value!=='')i.value=String(value);
 if(placeholder)i.placeholder=placeholder;
 l.append(i);return [l,i];
}
function card(host,rev,val){
 document.getElementById(ID)?.remove();
 const sec=document.createElement('section');sec.className='admin-card';sec.id=ID;
 const t=document.createElement('div');t.className='admin-card-title';const h=document.createElement('h2');h.textContent='برنامج دعوة الأصدقاء';t.append(h);
 const note=document.createElement('p');note.className='form-note';note.textContent='البند 34: القارئ بياخد كود خاص بيه، وصاحبه بيسجّل بيه، والنقاط بتتحسب لصاحب الكود لما أول عملية مؤهلة للصاحب تتأكد. كل الأرقام هنا إعدادات المكتبة — مفيش أي رقم محدد مقدمًا.';
 const form=document.createElement('form');form.className='form-actions';
 const [le,en]=field('تشغيل البرنامج','checkbox',{});en.checked=val.enabled===true;
 const [lp,pe]=field('نسبة النقاط من قيمة الطلب (%)','number',{min:'0',max:'100',step:'1'},val.percent,'لسه ما اتحددتش');
 const [lm,mo]=field('الحد المالي للطلب المؤهل (ج.م)','number',{min:'0',step:'1'},val.minOrderTotal,'لسه ما اتحددش');
 const [lx,mx]=field('أقصى عدد عمليات مؤهلة لكل صديق (0 = بلا حد)','number',{min:'0',max:'1000',step:'1'},val.maxOrders,'لسه ما اتحددش');
 const save=document.createElement('button');save.type='submit';save.className='apply-color';save.textContent='حفظ إعداد الدعوات';
 const st=document.createElement('p');st.className='form-note';st.setAttribute('role','status');
 st.textContent=val.enabled===true?'الحالي: مفعّل':'الحالي: متوقف';
 form.append(le,lp,lm,lx,save);
 form.onsubmit=async e=>{
  e.preventDefault();
  const need=[['نسبة النقاط',pe.value],['الحد المالي',mo.value],['عدد العمليات',mx.value]];
  const empty=need.filter(([,v])=>String(v).trim()==='').map(([k])=>k);
  if(empty.length){st.textContent='لسه محتاج تحدد: '+empty.join(' · ');return}
  save.disabled=true;st.textContent='جاري الحفظ...';
  const value={enabled:!!en.checked,percent:Number(pe.value),minOrderTotal:Number(mo.value),maxOrders:Number(mx.value)};
  const r=await api('POST',{group:'referrals',expectedRevision:rev,value});
  save.disabled=false;
  if(r.status===200&&r.data.ok){
   const g=r.data.groups&&r.data.groups.referrals;if(g)rev=g.revision;
   st.textContent='تم الحفظ: '+(value.enabled?'مفعّل':'متوقف')+' · '+value.percent+'% · حد أدنى '+value.minOrderTotal+' ج.م · '+(value.maxOrders?('أول '+value.maxOrders+' عملية'):'بلا حد للعمليات');
  } else st.textContent=r.status===409?'الإعدادات اتغيرت من مكان تاني؛ حدّث الصفحة وحاول تاني.':'تعذر الحفظ ('+((r.data&&r.data.error)||r.status)+').';
 };
 sec.append(t,note,form,st);host.append(sec);
}
async function boot(){
 const r=await role();if(r!=='owner')return;
 const host=document.getElementById('loyaltyPanel')||document.querySelector('.admin-content')||document.querySelector('main');
 if(!host)return;
 const s=await api('GET');
 const g=s.data&&s.data.groups&&s.data.groups.referrals;
 card(host,g?g.revision:'',g?(g.value||{}):{});
}
let n=0;const t=setInterval(()=>{if(++n>40)return clearInterval(t);if(document.getElementById('loyaltyPanel')||document.querySelector('.admin-panel')){clearInterval(t);boot()}},500);
})();
