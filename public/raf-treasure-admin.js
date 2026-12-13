(()=>{
'use strict';
const $=selector=>document.querySelector(selector);
const core=window.RAF_TREASURE_CORE,form=$('#treasureCampaignForm');
if(!form||!core)return;
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const owner=()=>sessionStorage.getItem('el3rab-v2-owner-authenticated')==='1';
const status=$('#treasurePrizeStatus'),chips=$('#treasureGeneratedCodes'),manual=$('#treasureExistingCode');
const setStatus=(message,isError=false)=>{status.textContent=message;status.dataset.error=String(isError)};
const setCodes=(codes)=>{form.elements.prizeCode.value=codes.join(',');chips.replaceChildren();codes.forEach(code=>{const span=document.createElement('code');span.textContent=code;chips.append(span)})};
function refresh(){
  const items=core.read(core.K.virtual),checked=Array.from(form.querySelectorAll('[data-treasure-mascot]:checked')).map(input=>input.value);
  const host=$('#treasureMascotChoices');
  host.innerHTML=items.length?items.map(m=>'<label class="raf-treasure-choice"><input data-treasure-mascot type="checkbox" value="'+esc(m.id)+'" '+(checked.includes(m.id)?'checked':'')+'><img src="'+esc(m.image)+'" alt=""><strong>'+esc(m.name)+'</strong><span>صفحة <select data-page="'+esc(m.id)+'"><option value="home">الرئيسية</option><option value="catalog">الكتب</option><option value="services">الخدمات</option><option value="borrowBooks">الاستعارة</option><option value="giftCards">Gift Card</option><option value="games">الألعاب</option><option value="stickers">الاستيكرز</option><option value="series">السلاسل</option></select></span></label>').join(''):'<p>أضف شخصيات افتراضية بصورها من قسم الموظفين أولًا.</p>';
  updateCount();
}
function updateCount(){
  $('#treasureChoiceCount').textContent=form.querySelectorAll('[data-treasure-mascot]:checked').length+' من '+form.elements.count.value;
}
function generate(type){
  if(!owner()){setStatus('إنشاء أكواد المسابقة متاح للمالك بعد تسجيل الدخول فقط.',true);return}
  try{
    const result=core.generatePrize(type,{amount:$('#treasurePrizeAmount').value,expiry:$('#treasurePrizeExpiry').value,winners:form.elements.maxWinners.value});
    form.elements.prizeType.value=type;
    manual.value='';setCodes(result.codes);
    setStatus('تم إنشاء '+result.codes.length+' كود '+(type==='giftCard'?'Gift Card':'Voucher')+' محليًا. احفظ الحملة لربط الأكواد بالفائزين. لا تُسجل Gift Loss عند الإنشاء.');
  }catch(error){setStatus(error.message||'تعذر توليد الأكواد.',true)}
}
$('#treasureGenerateGift').addEventListener('click',()=>generate('giftCard'));
$('#treasureGenerateVoucher').addEventListener('click',()=>generate('voucher'));
manual.addEventListener('input',()=>{setCodes(String(manual.value||'').split(/[\s,;]+/).map(v=>v.trim().toUpperCase()).filter(Boolean));setStatus('استخدام كود موجود؛ راجع نوعه وصلاحيته قبل الحفظ.')});
form.elements.prizeType.addEventListener('change',()=>{setCodes([]);manual.value='';setStatus('اختر توليد كود '+(form.elements.prizeType.value==='giftCard'?'Gift Card':'Voucher')+' أو أدخل كودًا موجودًا.')});
form.addEventListener('change',event=>{if(event.target.matches('[data-treasure-mascot]'))updateCount()});
form.elements.count.addEventListener('input',updateCount);
form.addEventListener('submit',event=>{
  event.preventDefault();
  if(!owner()){setStatus('إنشاء الحملات متاح للمالك فقط.',true);return}
  const f=form.elements,ids=Array.from(form.querySelectorAll('[data-treasure-mascot]:checked')).map(x=>x.value);
  const placements=window.RAF_TRIGGER_HUNT_PLACEMENT;
  const missing=ids.filter(id=>!placements?.get(id));
  if(missing.length){setStatus('حدد أماكن إخفاء الشخصيات من المعاينة LIVE: '+missing.length+' موضع ناقص.',true);return}
  const mascots=ids.map(id=>({id,...placements.get(id),page:form.querySelector('[data-page="'+CSS.escape(id)+'"]')?.value||placements.get(id).page||'home'}));
  try{
    const campaign=core.saveCampaign({name:f.name.value.trim(),startsAt:f.startsAt.value,endsAt:f.endsAt.value,attemptMinutes:Number(f.attemptMinutes.value),bonusSeconds:Number(f.bonusSeconds.value),count:Number(f.count.value),mascots,maxWinners:Number(f.maxWinners.value),prizeType:f.prizeType.value,prizeCode:f.prizeCode.value,showHome:f.showHome.checked,enabled:f.enabled.checked});
    setStatus('حُفظت حملة '+campaign.name+' وربطت بالأكواد المحددة (TEST محلي).');list();
  }catch(error){setStatus(error.message||'تعذر حفظ الحملة.',true)}
});
function list(){
  const host=$('#treasureCampaignList');
  host.innerHTML=core.read(core.K.campaigns).map(c=>'<article class="manage-row"><strong>'+esc(c.name)+'</strong><small>'+esc(c.startsAt)+' إلى '+esc(c.endsAt)+' · '+Number(c.count)+' شخصيات · '+core.read(core.K.claims).filter(x=>x.campaignId===c.id).length+'/'+Number(c.maxWinners)+' فائزين</small><button type="button" data-treasure-toggle="'+esc(c.id)+'">'+(c.enabled?'إيقاف':'تفعيل')+'</button></article>').join('')||'<p>لا توجد حملات بعد.</p>';
}
$('#treasureCampaignList').addEventListener('click',event=>{
  const button=event.target.closest('[data-treasure-toggle]');if(!button||!owner())return;
  const items=core.read(core.K.campaigns),campaign=items.find(x=>x.id===button.dataset.treasureToggle);if(!campaign)return;
  campaign.enabled=!campaign.enabled;core.write(core.K.campaigns,items);list();
});
window.addEventListener('raf:virtual-mascots-updated',refresh);
refresh();list();setStatus('Generate Gift Card أو Generate Voucher ينشئ الجائزة مباشرة بدون مربع اختيار متعدد.');
})();
