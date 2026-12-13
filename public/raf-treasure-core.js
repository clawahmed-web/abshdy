/* Offline Treasure Hunt engine; LIVE redemption must be made atomic on the server. */
((root)=>{'use strict';
const K={campaigns:'el3rab-v2-treasure-campaigns',attempts:'el3rab-v2-treasure-attempts',claims:'el3rab-v2-treasure-claims',virtual:'el3rab-v2-virtual-mascots',accounts:'el3rab-v2-customer-accounts',site:'el3rab-v2-site-data',notices:'el3rab-v2-library-notices'};
const read=(k,fallback=[])=>{try{return JSON.parse(root.localStorage.getItem(k)||'null')??fallback}catch(_){return fallback}};
const write=(k,v)=>root.localStorage.setItem(k,JSON.stringify(v));
const millis=v=>Date.parse(String(v||''));
const max=(n,limit=99999)=>Math.max(0,Math.min(limit,Number(n)||0));
function validate(c){if(!c.name||!c.startsAt||!c.endsAt||!(millis(c.endsAt)>millis(c.startsAt)))throw new Error('حدد اسم الحملة ووقت بداية ونهاية صحيحين');if(!(c.count>=1&&c.count<=30)||!Array.isArray(c.mascots)||c.count!==c.mascots.length||new Set(c.mascots.map(x=>x.id)).size!==c.mascots.length)throw new Error('عدد الشخصيات المحددة لا يطابق العدد المطلوب');const available=read(K.virtual);if(c.mascots.some(x=>!available.some(a=>a.id===x.id)))throw new Error('إحدى الشخصيات غير موجودة في إدارة الموظفين');if(!(c.attemptMinutes>0&&c.attemptMinutes<=1440))throw new Error('مدة اللعبة غير صالحة');if(!['voucher','giftCard'].includes(c.prizeType)||!String(c.prizeCode||'').trim())throw new Error('حدد نوع الجائزة وكود موجودًا');if(!(Number(c.maxWinners)>0))throw new Error('حدد عدد الفائزين');const site=read(K.site,{}),codes=String(c.prizeCode).toUpperCase().split(/[\s,;]+/).filter(Boolean);if(c.prizeType==='giftCard'){const available=(site.commerce?.giftCards||[]).filter(x=>codes.includes(String(x.code||'').toUpperCase())&&!x.accountId&&!x.accountUsername);if(available.length<Number(c.maxWinners))throw new Error('عدد بطاقات Gift Card غير المخصصة أقل من عدد الفائزين؛ اختر أكوادًا كافية')}else if(!codes.every(code=>(site.commerce?.vouchers||[]).some(v=>String(v.code||'').toUpperCase()===code)))throw new Error('أحد أكواد الـVoucher غير موجود في النظام');return true}
function saveCampaign(record){const campaigns=read(K.campaigns),c={...record,id:record.id||'treasure-'+Date.now(),count:Number(record.count),attemptMinutes:Number(record.attemptMinutes),bonusSeconds:max(record.bonusSeconds,600),maxWinners:Number(record.maxWinners),showHome:record.showHome!==false,enabled:record.enabled!==false};validate(c);const i=campaigns.findIndex(x=>x.id===c.id);if(i>=0)campaigns[i]=c;else campaigns.push(c);write(K.campaigns,campaigns);return c}
/** Generate a promotional test prize and persist it locally.  The browser is not an
 *  authoritative payment/claim server; deploy a transactional backend for LIVE. */
function generatePrize(type,{amount,expiry='',winners=1}={}){
  if(!['giftCard','voucher'].includes(type))throw new Error('نوع الجائزة غير صحيح');
  const value=Number(amount),count=Number(winners);
  if(!Number.isSafeInteger(value)||value<1||value>100000)throw new Error('حدد قيمة صحيحة من 1 إلى 100000 جنيه');
  if(!Number.isSafeInteger(count)||count<1||count>100)throw new Error('عدد الفائزين يجب أن يكون بين 1 و100');
  if(expiry&&(!/^\d{4}-\d{2}-\d{2}$/.test(expiry)||!Number.isFinite(Date.parse(expiry))))throw new Error('تاريخ انتهاء الجائزة غير صحيح');
  if(!root.crypto||typeof root.crypto.getRandomValues!=='function')throw new Error('توليد الأكواد الآمن يتطلب localhost أو اتصال HTTPS');
  const site=read(K.site,{}),commerce=site.commerce||{};
  commerce.giftCards=Array.isArray(commerce.giftCards)?commerce.giftCards:[];
  commerce.vouchers=Array.isArray(commerce.vouchers)?commerce.vouchers:[];
  const all=new Set([...commerce.giftCards,...commerce.vouchers].map(item=>String(item.code||'').toUpperCase()));
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const makeCode=prefix=>{
    for(let tries=0;tries<120;tries++){
      const bytes=new Uint8Array(12);root.crypto.getRandomValues(bytes);
      const letters=Array.from(bytes,b=>alphabet[b%alphabet.length]).join('');
      const code=prefix+'-'+letters.slice(0,6)+'-'+letters.slice(6);
      if(!all.has(code)){all.add(code);return code}
    }
    throw new Error('تعذر توليد كود غير مكرر');
  };
  const now=new Date().toISOString(),items=[];
  if(type==='giftCard'){
    for(let i=0;i<count;i++)items.push({id:'gift-treasure-'+now+'-'+i,code:makeCode('GIFT'),recipient:'جائزة Treasure Hunt',origin:'promotional',source:'treasure-hunt',amount:value,balance:value,uses:0,remaining:0,usageCount:0,usedBy:[],usageHistory:[],expiry,active:true,createdAt:now,issuedAt:now});
    commerce.giftCards.push(...items);
  }else{
    items.push({code:makeCode('READ'),type:'amount',value,uses:count,remaining:count,expiry,active:true,origin:'promotional',source:'treasure-hunt',usageCount:0,usedBy:[],usageHistory:[],createdAt:now});
    commerce.vouchers.push(...items);
  }
  site.commerce=commerce;
  write(K.site,site); // If storage is full the exception propagates and UI reports failure.
  if(typeof root.dispatchEvent==='function'&&typeof root.CustomEvent==='function')root.dispatchEvent(new root.CustomEvent('raf:treasure-prizes-created',{detail:{type,items}}));
  return{type,items,codes:items.map(item=>item.code)};
}
function availability(c,now=Date.now()){if(!c?.enabled)return'disabled';if(now<millis(c.startsAt))return'upcoming';if(now>millis(c.endsAt))return'ended';if(read(K.claims).filter(x=>x.campaignId===c.id).length>=c.maxWinners)return'full';return'active'}
function attemptKey(campaignId,accountId){return campaignId+'|'+accountId}
function getAttempt(campaignId,accountId){return read(K.attempts).find(x=>x.key===attemptKey(campaignId,accountId))||null}
function getState(c,accountId,now=Date.now()){const a=getAttempt(c.id,accountId),time=availability(c,now);if(!a)return{attempt:null,status:time,remainingMs:0,elapsedMs:0,found:0};const bonus=(a.found||[]).reduce((sum,id)=>sum+c.bonusSeconds*1000,0);const completedAt=a.completedAt?millis(a.completedAt):null;const stoppedAt=completedAt||a.failedAt&&millis(a.failedAt)||null;const moment=stoppedAt||now;
const deadline=Math.min(millis(c.endsAt),millis(a.startedAt)+c.attemptMinutes*60000+bonus);let status=a.completedAt?'won':a.failedAt?'lost':moment>deadline||time==='ended'?'lost':'playing';return{attempt:a,status,remainingMs:Math.max(0,deadline-moment),elapsedMs:Math.max(0,moment-millis(a.startedAt)),found:(a.found||[]).length,deadline};}
function start(c,accountId,now=Date.now()){if(!accountId)throw new Error('سجّل الدخول قبل بدء البحث');if(availability(c,now)!=='active')throw new Error('الحملة ليست متاحة الآن');const existing=getAttempt(c.id,accountId);if(existing)return existing;const rows=read(K.attempts),attempt={key:attemptKey(c.id,accountId),accountId,campaignId:c.id,startedAt:new Date(now).toISOString(),found:[]};rows.push(attempt);write(K.attempts,rows);return attempt}
function find(c,accountId,mascotId,now=Date.now()){const state=getState(c,accountId,now);if(state.status!=='playing')throw new Error('المحاولة انتهت أو لم تبدأ');if(!c.mascots.some(x=>x.id===mascotId))throw new Error('الشخصية ليست ضمن اللعبة');const rows=read(K.attempts),a=rows.find(x=>x.key===attemptKey(c.id,accountId));if(a.found.includes(mascotId))return getState(c,accountId,now);a.found.push(mascotId);if(a.found.length===c.count)a.completedAt=new Date(now).toISOString();write(K.attempts,rows);return getState(c,accountId,now)}
function failExpired(c,accountId,now=Date.now()){const state=getState(c,accountId,now);if(!state.attempt||state.status!=='lost'||state.attempt.failedAt||state.attempt.completedAt)return state;const rows=read(K.attempts),a=rows.find(x=>x.key===attemptKey(c.id,accountId));if(a){a.failedAt=new Date(now).toISOString();write(K.attempts,rows)}return getState(c,accountId,now)}
function claim(c,accountId,now=Date.now()){
const a=getState(c,accountId,now);if(a.status!=='won'||!(millis(a.attempt.completedAt)<=millis(c.endsAt)))throw new Error('يجب إكمال جميع الشخصيات قبل انتهاء الحملة');const all=read(K.claims);if(all.some(x=>x.campaignId===c.id&&x.accountId===accountId))return all.find(x=>x.campaignId===c.id&&x.accountId===accountId);
if(all.filter(x=>x.campaignId===c.id).length>=c.maxWinners)throw new Error('نفدت الجوائز؛ لا يمكن تسليم جائزة إضافية');const site=read(K.site,{}),commerce=site.commerce||{},accounts=read(K.accounts),account=accounts.find(x=>x.id===accountId);if(!account)throw new Error('الحساب غير موجود');const possible=String(c.prizeCode).toUpperCase().split(/[\s,;]+/).filter(Boolean);const gift=c.prizeType==='giftCard'?(commerce.giftCards||[]).find(g=>possible.includes(String(g.code||'').toUpperCase())&&!g.accountId&&!g.accountUsername):null;const code=c.prizeType==='giftCard'?String(gift?.code||'').toUpperCase():possible[0];
if(c.prizeType==='giftCard'){if(!gift)throw new Error('نفدت بطاقات الهدية غير المخصصة للصرف');gift.accountId=account.id;gift.accountUsername=account.username;gift.issuedAt=new Date(now).toISOString();gift.issuedFromTreasure=c.id;gift.origin='promotional';gift.prizeCampaignId=c.id;write(K.site,site)}
else{const coupon=(commerce.vouchers||[]).find(x=>String(x.code||'').toUpperCase()===code);if(!coupon)throw new Error('الـVoucher غير موجود ضمن نظام القسائم');account.vouchers=Array.isArray(account.vouchers)?account.vouchers:[];if(!account.vouchers.includes(code))account.vouchers.push(code);write(K.accounts,accounts)}
const result={id:'treasure-claim-'+Date.now(),campaignId:c.id,accountId,prizeType:c.prizeType,prizeCode:code,claimedAt:new Date(now).toISOString(),total:0};all.push(result);write(K.claims,all);const notices=read(K.notices);notices.push({id:'treasure|'+result.id,accountId,kind:'treasure-won',message:'مبروك! حصلت على جائزة البحث عن الكنز: '+code,ref:c.id,createdAt:result.claimedAt,read:false});write(K.notices,notices);return result;
}
root.RAF_TREASURE_CORE={read,write,K,validate,saveCampaign,generatePrize,availability,getAttempt,getState,start,find,failExpired,claim};
})(typeof window!=='undefined'?window:globalThis);
