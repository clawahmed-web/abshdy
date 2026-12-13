(function(){'use strict';
/* Checkout: a small step bar (سلة ← عنوان ← دفع ← تأكيد) and a full review right
   above the confirm button — the actual items with their prices, every discount,
   the points used, the rental deposit and fees, then the name/phone/address,
   delivery and payment. Numbers come from RAF_CHECKOUT_REVIEW (same checkoutTotals
   the order uses) so the review can never disagree with the order. Reads only;
   nothing is saved. */
const form=document.getElementById('checkoutForm');if(!form)return;
const content=form.querySelector('.dialog-content')||form;
const submit=form.querySelector('button[type=submit]');
const style=document.createElement('style');
style.textContent='.raf-steps{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px;padding:0;list-style:none}.raf-steps li{flex:1 1 0;min-width:0;font-size:.7rem;line-height:1.35;text-align:center;padding:6px 2px;border:1px solid var(--line,#cdb996);border-radius:9px;background:#fffdf6;color:#526658;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.raf-steps li b{display:block;font-size:.8rem;font-weight:700}.raf-steps li[data-on="1"]{background:var(--accent,#31574b);border-color:var(--accent,#31574b);color:#fff}.raf-recap{margin:14px 0;padding:12px 14px;border:1px solid color-mix(in srgb,var(--gold,#c59a58) 45%,var(--line,#cdb996));border-radius:14px;background:color-mix(in srgb,var(--gold,#c59a58) 8%,var(--card,#fffdf7));color:var(--ink,#374247);font-size:.9rem}.raf-recap h3{margin:0;font-size:1rem;color:var(--ink,#374247)}.raf-recap .raf-recap-note{display:block;margin:4px 0 10px;font-size:.72rem;line-height:1.7;color:#54606a}.raf-recap-items{display:grid;gap:6px;margin:0 0 10px;padding:0;list-style:none}.raf-recap-items li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 10px;padding:7px 10px;border:1px solid color-mix(in srgb,var(--line,#cdb996) 75%,var(--card,#fffdf7));border-radius:9px;background:var(--card,#fffdf7)}.raf-recap-items li span{font-size:.78rem;font-weight:700;color:var(--ink,#374247);overflow-wrap:anywhere}.raf-recap-items li small{font-size:.68rem;color:#54606a}.raf-recap-items li b{grid-row:1/3;align-self:center;font-size:.8rem;font-variant-numeric:tabular-nums;color:var(--ink,#374247)}.raf-recap-items li.raf-recap-rental{border-color:color-mix(in srgb,var(--gold,#c59a58) 35%,var(--line,#cdb996))}.raf-recap dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:0}.raf-recap dl.raf-recap-money{padding-bottom:8px;border-bottom:1px dashed color-mix(in srgb,var(--line,#cdb996) 70%,var(--card,#fffdf7))}.raf-recap dl.raf-recap-meta{padding-top:8px}.raf-recap dt{color:#54606a}.raf-recap dd{margin:0;font-weight:600;overflow-wrap:anywhere}.raf-recap dl.raf-recap-money dt{font-size:.78rem}.raf-recap dl.raf-recap-money dd{font-variant-numeric:tabular-nums;text-align:left}.raf-recap dl.raf-recap-money .raf-recap-total{margin-top:2px;padding-top:8px;border-top:1px solid color-mix(in srgb,var(--gold,#c59a58) 45%,var(--line,#cdb996));font-weight:800;font-size:.95rem;color:var(--ink,#374247)}.raf-recap .raf-missing{color:#a33}';
document.head.append(style);
const steps=document.createElement('ol');steps.className='raf-steps';steps.setAttribute('aria-label','خطوات الطلب');
['السلة','العنوان','الدفع','التأكيد'].forEach((t,i)=>{const li=document.createElement('li');li.innerHTML='<b>'+(i+1)+'</b>'+t;steps.append(li)});
const head=content.querySelector('.panel-head');head?head.after(steps):content.prepend(steps);
const recap=document.createElement('section');recap.className='raf-recap';recap.setAttribute('aria-live','polite');
const summaryEl=form.querySelector('.checkout-summary');
const submitBtn=submit||content.querySelector('.button-primary');
if(summaryEl&&summaryEl.parentNode)summaryEl.parentNode.insertBefore(recap,summaryEl);
else if(submitBtn)submitBtn.before(recap);
else content.append(recap);
const val=id=>{const e=document.getElementById(id);return e?String(e.value||'').trim():''};
const opt=id=>{const e=document.getElementById(id);if(!e)return '';if(e.tagName==='SELECT')return e.selectedIndex>=0?String(e.options[e.selectedIndex].textContent||'').trim():'';return String(e.value||'').trim()};
const REQUIRED=['checkoutName','checkoutPhone','checkoutGovernorate','checkoutCity','checkoutArea','checkoutStreet','checkoutBuilding','checkoutFloor'];
const LABELS={checkoutName:'الاسم',checkoutPhone:'التليفون',checkoutGovernorate:'المحافظة',checkoutCity:'المدينة',checkoutArea:'المنطقة',checkoutStreet:'الشارع',checkoutBuilding:'رقم المبنى',checkoutFloor:'الدور'};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>Number(v||0).toLocaleString('en-US')+' ج.م';
/* A field only counts when it is actually on screen: a digital-only order has no
   address panel, so demanding it made complete orders read as incomplete. */
function onScreen(id){const e=document.getElementById(id);if(!e)return false;return Boolean(e.getClientRects().length)}
function addressText(){const parts=[opt('checkoutGovernorate'),opt('checkoutCity'),val('checkoutArea'),val('checkoutStreet'),val('checkoutBuilding')&&'مبنى '+val('checkoutBuilding'),val('checkoutFloor')&&'دور '+val('checkoutFloor'),val('checkoutApartment')&&'شقة '+val('checkoutApartment'),val('checkoutLandmark')].filter(Boolean);return parts.join('، ')}
function phoneText(){const cc=opt('checkoutCountryCode')||'';const n=val('checkoutPhone');return n?(cc.replace(/[^\d+]/g,'')+' '+n).trim():''}
const ADDRESS_IDS=['checkoutGovernorate','checkoutCity','checkoutArea','checkoutStreet','checkoutBuilding','checkoutFloor'];
/* Item 39/42: the address belongs to delivery. Pickup at the library and metro
   pickup need no home address, and asking for one blocked those orders. */
function needsAddress(){const e=document.getElementById('checkoutDelivery');const m=e?String(e.value||''):'';return !m||m==='توصيل'}
function reviewApi(){return window.RAF_CHECKOUT_REVIEW||null}
function itemsHtml(){
  const api=reviewApi();if(!api)return '';
  const rows=(api.items()||[]).filter(row=>row&&row.quantity>0);
  if(!rows.length)return '';
  const li=rows.map(row=>'<li'+(row.type==='استعارة'?' class="raf-recap-rental"':'')+'><span>'+esc(row.title)+'</span><small>'+row.quantity+' × '+money(row.unit)+(row.type==='استعارة'?' · تأمين مسترد':'')+'</small><b>'+money(row.unit*row.quantity)+'</b></li>').join('');
  return '<ul class="raf-recap-items">'+li+'</ul>';
}
/* The order summary right below already renders every price, discount and the
   total in the order's own wording; this adds what it never showed: the
   refundable rental deposit, the borrowing fee and the library-card discount. */
function extrasRows(){
  const api=reviewApi(),totals=api?api.totals():null;
  const out=[];
  if(!totals)return out;
  if(totals.rentalDepositBase){
    const net=Math.max(0,totals.rentalDepositBase-(totals.depositDiscount||0));
    out.push(['تأمين الاستعارة (مسترد)',money(net)]);
    const fee=(api.items()||[]).filter(row=>row.type==='استعارة').reduce((sum,row)=>sum+row.borrowFee*row.quantity,0);
    if(fee)out.push(['رسوم الاستعارة',money(fee)]);
  }
  if(totals.depositDiscount)out.push(['خصم تأمين كارت المكتبة','− '+money(totals.depositDiscount)]);
  return out;
}
function dl(pairs,cls){
  const node=document.createElement('dl');if(cls)node.className=cls;
  pairs.forEach(([label,value])=>{const dt=document.createElement('dt');dt.textContent=label;const dd=document.createElement('dd');dd.textContent=value;node.append(dt,dd)});
  return node;
}
/* A wall of "0 ج.م" discount rows hides the ones that actually apply. Hide the
   zero rows; the bundle keeps writing the real values, so a live discount shows
   again on the next render. */
function tidySummary(){
  const summary=form.querySelector('.checkout-summary');if(!summary)return;
  for(const row of summary.children){
    if(row.classList.contains('checkout-summary-final')){row.style.removeProperty('display');continue}
    const label=((row.querySelector('span')||row.querySelector('strong')||{}).textContent||'');
    const text=((row.querySelector('b,strong')||{}).textContent||'').trim();
    const zero=/^0\s*ج\.م$/.test(text)&&!/التوصيل/.test(label);
    if(zero)row.style.display='none';else row.style.removeProperty('display');
  }
}
function render(){
 tidySummary();
 /* the mixed dialog moves panels into the form above the summary; keep the
   review glued right above the summary so it always reads items → totals → confirm */
 const summaryNode=form.querySelector('.checkout-summary');
 if(summaryNode&&summaryNode.parentNode)summaryNode.parentNode.insertBefore(recap,summaryNode);
 const needAddr=needsAddress();
 const missing=REQUIRED.filter(id=>onScreen(id)&&!val(id)&&(needAddr||!ADDRESS_IDS.includes(id)));
 const step=document.getElementById('orderConfirmDialog')?.open?4:(missing.length?2:3);
 [...steps.children].forEach((li,i)=>li.dataset.on=(i+1===step)?'1':'0');
 const meta=[['الاسم',val('checkoutName')],['التليفون',phoneText()],['العنوان',addressText()||(needAddr?'لسه ما اتكتبش':'لا يحتاج عنوان — استلام من المكتبة')],['الاستلام',opt('checkoutDelivery')],['الدفع',opt('checkoutPayment')]];
 recap.innerHTML='';
 const h=document.createElement('h3');h.textContent='راجع طلبك قبل التأكيد';
 const note=document.createElement('small');note.className='raf-recap-note';note.textContent='دي الأصناف والأسعار والخصومات والنقاط والتأمين قبل ما تدوس تأكيد الطلب.';
 recap.append(h,note);
 const items=itemsHtml();
 if(items)recap.insertAdjacentHTML('beforeend',items);
 const extras=extrasRows();
 if(extras.length){
   const list=document.createElement('ul');list.className='raf-recap-items raf-recap-extras';
   extras.forEach(([label,value])=>{
     const li=document.createElement('li');li.className='raf-recap-rental';
     li.innerHTML='<span>'+esc(label)+'</span><small></small><b>'+esc(value)+'</b>';
     list.append(li);
   });
   recap.append(list);
 }
 recap.append(dl(meta,'raf-recap-meta'));
 if(missing.length){const p=document.createElement('p');p.className='raf-missing';p.textContent='ناقص: '+missing.map(id=>LABELS[id]||id).join('، ')+' — كمّل البيانات دي قبل التأكيد.';recap.append(p)}
}
form.addEventListener('input',render);form.addEventListener('change',render);
const dlg=document.getElementById('checkoutDialog');
if(dlg){new MutationObserver(render).observe(dlg,{attributes:true,attributeFilter:['open']});dlg.addEventListener('toggle',render)}
const cart=document.getElementById('cartDrawer');
if(cart){new MutationObserver(render).observe(cart,{attributes:true,attributeFilter:['hidden','class','open']})}
const confirmDlg=document.getElementById('orderConfirmDialog');
if(confirmDlg){new MutationObserver(render).observe(confirmDlg,{attributes:true,attributeFilter:['open']})}
render();setInterval(()=>{if(dlg&&dlg.open)render()},1500);
})();
