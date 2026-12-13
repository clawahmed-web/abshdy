/* Ala Al Raf library membership / punch ledger (local TEST implementation).
   All mutations are idempotent per order ID. Do not use this browser storage as
   authoritative entitlement, money, or identity verification on LIVE. */
((root) => {
  "use strict";
  const CARD_KEY='el3rab-v2-library-cards';
  const LEDGER_KEY='el3rab-v2-library-punch-ledger';
  const NOTICES_KEY='el3rab-v2-library-notices';
  const ACCOUNTS_KEY='el3rab-v2-customer-accounts';
  const ORDERS_KEY='el3rab-v2-orders';
  const SITE_KEY='el3rab-v2-site-data';
  const NUMBER_RE=/^01[0-9]{9}$/;
  const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const read=(key,fallback)=>{try{const result=JSON.parse(root.localStorage?.getItem(key)||'null');return result===null?fallback:result}catch(_){return fallback}};
  const write=(key,val)=>root.localStorage.setItem(key,JSON.stringify(val));
  const clone=x=>JSON.parse(JSON.stringify(x));
  const matches=(a,b)=>String(a||'').trim()===String(b||'').trim();
  const eligibleStatus=s=>['تم التأكيد','مؤكد','مكتمل','تم التسليم','تم الشحن','confirmed','completed','delivered'].includes(String(s||'').trim().toLowerCase());
  const defaults={price:null,validDays:365,depositDiscountPercent:50,stampsPerCycle:5,expiryWarningDays:7,rewardSchedule:[{type:'percent',value:0},{type:'fixed',value:0},{type:'percent',value:0},{type:'voucher',code:''},{type:'percent',value:0}]};
  function settings(){const site=read(SITE_KEY,{});const custom=site?.settings?.libraryCard||{};const stock=read('el3rab-v2-library-stock',{});const stockPrice=Number(stock.price);const activePrice=Number.isFinite(stockPrice)&&stockPrice>=0?stockPrice:10;return {...defaults,...custom,price:activePrice,stampsPerCycle:Math.max(1,Math.min(50,Number(custom.stampsPerCycle)||5)),validDays:Math.max(1,Math.min(3650,Number(custom.validDays)||365)),expiryWarningDays:Math.max(0,Math.min(90,Number(custom.expiryWarningDays ?? 7))),depositDiscountPercent:Math.max(0,Math.min(100,Number(custom.depositDiscountPercent ?? 50))),rewardSchedule:Array.isArray(custom.rewardSchedule)&&custom.rewardSchedule.length?custom.rewardSchedule:defaults.rewardSchedule};}
  function saveSettings(config){const site=read(SITE_KEY,{});site.settings=site.settings||{};site.settings.libraryCard={...settings(),...config};write(SITE_KEY,site);
    if(config.price!==undefined&&config.price!==null&&Number.isFinite(Number(config.price))&&Number(config.price)>=0){const stock=read('el3rab-v2-library-stock',{});stock.price=Number(config.price);write('el3rab-v2-library-stock',stock);root.dispatchEvent?.(new Event('raf:library-stock-updated'));}
    return settings()}
  function cardFor(accountId){return read(CARD_KEY,[]).find(card=>card.accountId===accountId&&card.status==='active')||null}
  function byCode(code){return read(CARD_KEY,[]).find(card=>card.code===String(code||'').trim().toUpperCase())||null}
  function isValid(card,now=Date.now()){return !!card&&card.status==='active'&&Number.isFinite(Date.parse(card.expiresAt))&&Date.parse(card.expiresAt)>now}
  function accountFor(id){return read(ACCOUNTS_KEY,[]).find(a=>a.id===id)||null}
  function pushNotice(accountId,kind,message,ref){const notices=read(NOTICES_KEY,[]);const id=String(accountId)+'|'+String(kind)+'|'+String(ref||'');if(notices.some(n=>n.id===id))return false;notices.push({id,accountId,kind,message,ref,createdAt:new Date().toISOString(),read:false});write(NOTICES_KEY,notices.slice(-5000));return true}
  function issue(accountId,issuedBy='owner',now=new Date(),details={}){
    const account=accountFor(accountId);if(!account)throw new Error('الحساب غير موجود');
    const current=cardFor(accountId);if(current&&isValid(current,now.getTime()))throw new Error('للعميل كارت ساري بالفعل');
    const serials=read(CARD_KEY,[]);if(current){const old=serials.find(c=>c.id===current.id);if(old)old.status='expired';}const serial=serials.reduce((n,c)=>Math.max(n,Number(c.serial)||0),0)+1;
    const prefix=String(account.displayName||account.username||'MEMBER').trim().split(/\s+/)[0].normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'').slice(0,16).toUpperCase()||'MEMBER';
    const expires=new Date(now.getTime());if(settings().validDays===365)expires.setUTCFullYear(expires.getUTCFullYear()+1);else expires.setTime(expires.getTime()+settings().validDays*86400000);
    const card={id:'library-card-'+serial,serial,code:prefix+'-'+String(serial).padStart(5,'0'),accountId,holderName:String(details.holderName||account.displayName||account.username).slice(0,80),phone:String(details.phone||account.phone||'').slice(0,20),issuedAt:now.toISOString(),expiresAt:expires.toISOString(),status:'active',issuedBy,stampSource:'images',stampId:'',designId:String(details.designId||'green'),portraitSrc:String(details.photo||''),sourceOrderNumber:String(details.sourceOrderNumber||'')};
    serials.push(card);write(CARD_KEY,serials);pushNotice(accountId,'issued','تم إصدار كارت المكتبة. كودك: '+card.code,card.id);return clone(card);
  }
  /* Only called after BOTH payment review and order confirmation. A draft card
     never receives a code. Repeated approval is idempotent by order number. */
  function issueFromOrder(order,issuedBy='admin',now=new Date()){
    if(!order||!String(order.number||''))throw new Error('رقم الطلب غير صالح');
    const existing=read(CARD_KEY,[]).find(card=>card.sourceOrderNumber===String(order.number));
    if(existing)return clone(existing);
    if(!['تم التأكيد','مكتمل','تم التسليم','جاري الشحن','confirmed','completed','delivered','shipping'].includes(String(order.status||'')))throw new Error('الطلب لم يتم تأكيده بعد');
    const paid=Boolean(order.paymentVerifiedAt)||(order.testPaymentResult==='success'&&String(order.payment||'').includes('TEST'));
    if(!paid)throw new Error('لا يمكن إصدار كود الكارت قبل اعتماد الدفع');
    const products=(order.items||[]).filter(item=>String(item.type||'').toLowerCase()==='library card');
    if(products.length!==1||Number(products[0].quantity)!==1)throw new Error('طلب كارت المكتبة يجب أن يحتوي كارتًا واحدًا');
    if(!order.accountId||!accountFor(order.accountId))throw new Error('يلزم وجود حساب عميل لإصدار كارت المكتبة');
    const details=products[0].libraryCardDetails||{};
    if(!details.designId||!String(details.holderName||'').trim()||!NUMBER_RE.test(String(details.phone||'')))throw new Error('بيانات كارت المكتبة غير مكتملة');
    const card=issue(order.accountId,issuedBy,now,{...details,sourceOrderNumber:order.number});
    pushNotice(order.accountId,'library-card-activated','تم اعتماد دفع كارت المكتبة وإصدار العضوية. كودك '+card.code,order.number);
    return card;
  }
  function verifyForAccount(code,accountId,now=Date.now()){
    const card=byCode(code);return isValid(card,now)&&String(card.accountId)===String(accountId)?card:null;
  }
  function renderInbox(accountId){const host=root.document?.getElementById('accountNotifications');if(!host||!accountId)return;const notes=read(NOTICES_KEY,[]).filter(n=>n.accountId===accountId).slice(-30).reverse();const old=host.querySelector('#libraryProgramInbox');if(old)old.remove();if(!notes.length)return;const section=root.document.createElement('section');section.id='libraryProgramInbox';section.className='raf-status-inbox';section.innerHTML='<h3>إشعارات كارت المكتبة والكنوز</h3>'+notes.map(n=>'<article class="raf-order-notice"><strong>'+safe(n.message)+'</strong><small>'+safe(n.createdAt.slice(0,10))+'</small></article>').join('');host.prepend(section)}
  function updateStamp(accountId,source,id){const cards=read(CARD_KEY,[]),card=cards.find(c=>c.accountId===accountId&&c.status==='active');if(!card)throw new Error('لا يوجد كارت ساري');if(!['images','virtual'].includes(source))throw new Error('مصدر الختم غير صحيح');card.stampSource=source;card.stampId=String(id||'').slice(0,100);write(CARD_KEY,cards);return clone(card)}
  function orderForAccount(order,account){if(!order||!account)return false;
    if(order.accountId)return matches(order.accountId,account.id);
    if(order.accountUsername)return matches(order.accountUsername,account.username);
    return !!(order.phone&&account.phone&&String(order.phone).replace(/\D/g,'')===String(account.phone).replace(/\D/g,''));
  }
  function ledgerFor(accountId){return read(LEDGER_KEY,[]).filter(r=>r.accountId===accountId)}
  function sync(accountId,orders=read(ORDERS_KEY,[]),now=new Date()){
    const account=accountFor(accountId),card=cardFor(accountId);let all=read(LEDGER_KEY,[]);if(!account||!card)return{added:0,cycles:0};
    // Cancelled/returned orders cannot retain an earned punch after reversal.
    const cancelled=new Set((orders||[]).filter(o=>['ملغي','cancelled','returned'].includes(String(o.status||'').toLowerCase())).map(o=>String(o.id||o.number||'')));
    if(cancelled.size){const reduced=all.filter(row=>!(row.accountId===accountId&&cancelled.has(String(row.orderId))));if(reduced.length!==all.length){all=reduced;write(LEDGER_KEY,all)}}
    const existing=new Set(all.filter(r=>r.accountId===accountId).map(r=>r.orderId));
    const until=Math.min(now.getTime(),Date.parse(card.expiresAt));let added=0;
    const candidates=orders.filter(o=>orderForAccount(o,account)&&eligibleStatus(o.status)).sort((a,b)=>String(a.confirmedAt||a.createdAt||'').localeCompare(String(b.confirmedAt||b.createdAt||'')));
    for(const order of candidates){
      const orderId=String(order.id||order.number||'');if(!orderId||existing.has(orderId))continue;
      const confirmedAt=order.confirmedAt||([...(order.statusHistory||[])].reverse().find(s=>eligibleStatus(s.to))?.at)||order.updatedAt||order.createdAt;
      const when=Date.parse(confirmedAt||'');if(!Number.isFinite(when)||when<Date.parse(card.issuedAt)||when>until)continue;
      if(!Array.isArray(order.items)||!order.items.length||order.punchReward?.cardId===card.id)continue;
      all.push({accountId,cardId:card.id,orderId,orderNumber:String(order.number||order.id),at:new Date(when).toISOString(),kind:'stamp'});existing.add(orderId);added++;
    }
    if(added)write(LEDGER_KEY,all);
    const total=all.filter(r=>r.accountId===accountId&&r.cardId===card.id).length,completed=Math.floor(total/settings().stampsPerCycle);
    for(let cycle=1;cycle<=completed;cycle++){
      const stage=(cycle-1)%settings().rewardSchedule.length,choice=settings().rewardSchedule[stage]||{};
      pushNotice(accountId,'punch-completed','اكتملت بطاقة Punch Card رقم '+cycle+'! مكافأتك متاحة حسب إعدادات الإدارة.',card.id+'|'+cycle);
    }
    if(isValid(card,now.getTime())&&Date.parse(card.expiresAt)-now.getTime()<=settings().expiryWarningDays*86400000){pushNotice(accountId,'expiry-warning','كارت المكتبة سينتهي يوم '+card.expiresAt.slice(0,10),card.id)}
    return{added,cycles:completed,total,progress:total%settings().stampsPerCycle};
  }
  function availableReward(accountId,orders=read(ORDERS_KEY,[]),now=new Date()){
    const card=cardFor(accountId);if(!card||!isValid(card,now.getTime()))return null;
    sync(accountId,orders,now);
    const total=ledgerFor(accountId).filter(x=>x.cardId===card.id).length;
    const completed=Math.floor(total/settings().stampsPerCycle);
    const voidStatuses=new Set(['ملغي','مرفوض','تم الرفض','مرتجع','cancelled','canceled','rejected','returned']);
    const reserved=new Set((orders||[]).filter(o=>o.accountId===accountId&&o.punchReward?.cardId===card.id&&!voidStatuses.has(String(o.status||'').trim().toLowerCase())).map(o=>Number(o.punchReward.cycle)));
    for(let cycle=1;cycle<=completed;cycle++){
      if(reserved.has(cycle))continue;
      const schedule=settings().rewardSchedule,entry=schedule[(cycle-1)%schedule.length]||{};
      return {cycle,cardId:card.id,type:entry.type||'percent',value:Math.max(0,Number(entry.value)||0),code:String(entry.code||'')};
    }
    return null;
  }
  function status(accountId,now=new Date()){const card=cardFor(accountId),entries=ledgerFor(accountId).filter(x=>x.cardId===card?.id),size=settings().stampsPerCycle,cycles=Math.floor(entries.length/size),schedule=settings().rewardSchedule;return{card,valid:isValid(card,now.getTime()),entries,cycles,lifetimeCycles:Math.floor(ledgerFor(accountId).length/size),progress:entries.length%size,required:size,nextReward:availableReward(accountId)||null,notices:read(NOTICES_KEY,[]).filter(n=>n.accountId===accountId).reverse()}}
  function display(accountId){const host=root.document?.getElementById('libraryCardSection');if(!host)return;const a=accountFor(accountId);if(!a){host.innerHTML='<h3>كارت المكتبة</h3><p>سجّل الدخول لعرض كارت المكتبة.</p>';return}
    sync(accountId);const s=status(accountId),c=s.card;
    const stampPool=c?.stampSource==='virtual'?read('el3rab-v2-virtual-mascots',[]):read('el3rab-v2-punch-stickers',[]);
    const stampImage=stampPool.find(x=>x.id===c?.stampId)?.image||'';
    const stamps=Array.from({length:s.required},(_,i)=>'<span class="raf-punch-slot '+(i<s.progress?'is-filled':'')+'">'+(i<s.progress?(stampImage?'<img src="'+safe(stampImage)+'" alt="ختم" loading="lazy">':'✕'):'○')+'</span>').join('');
    host.innerHTML='<h3>كارت المكتبة · Library Card</h3>'+(c?'<div class="raf-card88-issued">'+(root.RAF_LIBRARY_CARD_TEMPLATE&&root.RAF_LIBRARY_STOCK?root.RAF_LIBRARY_CARD_TEMPLATE.markup(root.RAF_LIBRARY_STOCK.read().designs.find(d=>d.id===c.designId)||root.RAF_LIBRARY_STOCK.read().designs[0],{name:c.holderName,phone:c.phone,photo:c.portraitSrc,issuedAt:c.issuedAt,code:c.code},{issued:true}):'')+'</div><div class="raf-library-card"><strong>على الرف — كارت المكتبة</strong><p><span>الاسم:</span> '+safe(c.holderName)+'</p><p><span>الهاتف:</span> '+safe(c.phone)+'</p><p><span>الصلاحية:</span> '+safe(c.expiresAt.slice(0,10))+'</p><p><span>الكود:</span> <b dir="ltr">'+safe(c.code)+'</b> <button type="button" data-raf-card-qr="'+safe(c.code)+'" aria-expanded="false">Generate QR</button></p><div data-raf-card-qr-result hidden></div></div><p>'+(!s.valid?'انتهت صلاحية الكارت، اطلب التجديد من الإدارة.':'الكارت ساري للاستخدام في الاستعارة وفق شروط المكتبة.')+'</p>':'<p>ليس لديك كارت مكتبة صادر بعد. يمكن طلبه من الإدارة أو شراؤه بعد تحديد سعره.</p>')+
    '<div class="raf-punch-meter" aria-label="عدد الأختام الحالية">'+stamps+'</div><strong>الدورات المكتملة: '+s.cycles+' | الخانات الحالية: '+s.progress+' / '+s.required+'</strong>'+
    (s.nextReward?'<p class="raf-library-earned-reward">مكافأة الدورة '+s.nextReward.cycle+' جاهزة للاستخدام في الطلب التالي: '+safe(s.nextReward.type==='percent'?s.nextReward.value+'% خصم':s.nextReward.type==='fixed'?s.nextReward.value+' جنيه خصم':'Voucher: '+s.nextReward.code)+'</p>':'')+
    '<details><summary>سجل العمليات والأختام</summary>'+(s.entries.length?'<ol>'+s.entries.slice().reverse().map(x=>'<li>طلب '+safe(x.orderNumber)+' · '+safe(x.at.slice(0,10))+'</li>').join('')+'</ol>':'<p>لا توجد أختام من طلبات مؤكدة بعد.</p>')+'</details>'+
    '<details><summary>إشعارات الكارت والمكافآت</summary>'+(s.notices.length?'<ul>'+s.notices.slice(0,25).map(n=>'<li>'+safe(n.message)+' · '+safe(n.createdAt.slice(0,10))+'</li>').join('')+'</ul>':'<p>لا توجد إشعارات.</p>')+'</details>'+
    (c?'<label>مصدر شكل الختم<select id="libraryStampSource"><option value="images">الاستيكرز والصور</option><option value="virtual">الشخصيات الافتراضية</option></select></label><label>الشخصية أو الاستيكر<select id="libraryStampChoice"><option value="">اختر شكل الختم</option></select></label><img id="libraryStampPreview" class="raf-library-stamp-preview" alt="معاينة صورة الختم المختار" hidden><button type="button" id="libraryStampSave">حفظ شكل الختم</button>':'');
    if(c){const source=host.querySelector('#libraryStampSource'),choice=host.querySelector('#libraryStampChoice');source.value=c.stampSource||'images';function fill(){const pool=source.value==='virtual'?read('el3rab-v2-virtual-mascots',[]):read('el3rab-v2-punch-stickers',[]);choice.innerHTML='<option value="">اختر شكل الختم</option>'+pool.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name||x.title)+'</option>').join('');choice.value=c.stampId||'';preview();}function preview(){const pool=source.value==='virtual'?read('el3rab-v2-virtual-mascots',[]):read('el3rab-v2-punch-stickers',[]),image=pool.find(x=>x.id===choice.value)?.image||'',output=host.querySelector('#libraryStampPreview');if(output){output.hidden=!image;if(image)output.src=image}}source.addEventListener('change',fill);choice.addEventListener('change',preview);fill();host.querySelector('#libraryStampSave').addEventListener('click',()=>{try{updateStamp(accountId,source.value,choice.value);display(accountId)}catch(error){root.alert(error.message)}})}
  }
  function init(){const host=root.document?.getElementById('libraryCardSection');if(!host)return;const session=root.localStorage.getItem('el3rab-v2-customer-session');display(session)}
  const api={settings,saveSettings,issue,issueFromOrder,verifyForAccount,availableReward,cardFor,byCode,isValid,sync,status,updateStamp,display,renderInbox,init,keys:{CARD_KEY,LEDGER_KEY,NOTICES_KEY}};
  root.RAF_LIBRARY_PROGRAM=api;
  if(root.document){if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',init);else init();}
})(typeof window!=='undefined'?window:globalThis);
