/* Local owner-facing Library Card controls. Not a production authorization layer. */
(()=>{'use strict';
const $=s=>document.querySelector(s),core=window.RAF_LIBRARY_PROGRAM;if(!core)return;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const owner=()=>sessionStorage.getItem('el3rab-v2-owner-authenticated')==='1';
let selected='';
const panel=$('#godLibraryPanel');if(!panel)return;
const controls=$('#godLibraryConfig');
function config(){const s=core.settings();controls.elements.price.value=s.price??'';controls.elements.validDays.value=s.validDays;controls.elements.depositPercent.value=s.depositDiscountPercent;controls.elements.stamps.value=s.stampsPerCycle;controls.elements.warningDays.value=s.expiryWarningDays;controls.querySelectorAll('[data-reward-index]').forEach(row=>{const r=s.rewardSchedule[Number(row.dataset.rewardIndex)]||{};row.querySelector('select').value=r.type||'percent';row.querySelector('input').value=r.code||r.value||''});}
function render(){if(!selected)return;const s=core.status(selected);core.sync(selected);const latest=core.status(selected);$('#godLibrarySummary').innerHTML=latest.card?'<div class="raf-library-card"><strong>كارت المكتبة</strong><p>الكود: <b>'+esc(latest.card.code)+'</b></p><p>الصلاحية: '+esc(latest.card.expiresAt.slice(0,10))+'</p></div>':'<p>لم يُصدر كارت لهذا العميل.</p>';
if(latest.card&&window.RAF_LIBRARY_CARD_TEMPLATE&&window.RAF_LIBRARY_STOCK){const design=window.RAF_LIBRARY_STOCK.read().designs.find(x=>x.id===latest.card.designId);if(design)$('#godLibrarySummary').insertAdjacentHTML('afterbegin','<div class="raf-card88-issued">'+window.RAF_LIBRARY_CARD_TEMPLATE.markup(design,{name:latest.card.holderName,phone:latest.card.phone,issuedAt:latest.card.issuedAt,code:latest.card.code,photo:latest.card.portraitSrc},{issued:true})+'</div>');}
$('#godLibrarySummary').innerHTML+='<p>الأختام: '+latest.progress+'/'+latest.required+' · الدورات المكتملة: '+latest.cycles+'</p><details><summary>سجل الأختام ('+latest.entries.length+')</summary><ol>'+latest.entries.slice().reverse().map(x=>'<li>'+esc(x.orderNumber)+' · '+esc(x.at.slice(0,10))+'</li>').join('')+'</ol></details>';
$('#godIssueLibrary').disabled=!owner()||Boolean(latest.card&&latest.valid);}
window.addEventListener('raf-god-customer',e=>{selected=e.detail.id;panel.hidden=false;render()});
$('#godIssueLibrary').addEventListener('click',()=>{if(!owner()){alert('إصدار الكارت متاح للمالك فقط في وضع TEST.');return}try{const result=core.issue(selected,'owner');render();alert('صدر الكارت: '+result.code+' (محلي تجريبي)')}catch(e){alert(e.message)}});
if(controls) controls.addEventListener('submit',e=>{e.preventDefault();if(!owner()){alert('التعديل متاح للمالك فقط');return}const f=controls.elements;const parseVal=(s)=>String(s||'').trim();const rewardSchedule=Array.from(controls.querySelectorAll('[data-reward-index]')).map(row=>{const type=row.querySelector('select').value,value=parseVal(row.querySelector('input').value);return type==='voucher'?{type,code:value}:{type,value:Math.max(0,Number(value)||0)}});core.saveSettings({price:f.price.value===''?null:Math.max(0,Number(f.price.value)),validDays:Number(f.validDays.value),depositDiscountPercent:Number(f.depositPercent.value),stampsPerCycle:Number(f.stamps.value),expiryWarningDays:Number(f.warningDays.value),rewardSchedule});config();if(selected)render();alert('تم حفظ إعدادات كارت المكتبة محليًا')});
if(controls)config();
})();
