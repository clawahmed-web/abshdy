/* Local TEST checkout offer engine — tasks 70–79.
 * Apply separately activated offers only to non-overlapping UNIT groups.
 * Cart/checkout uses this pure model; multi-device LIVE needs a transaction-safe backend.
 */
(function(root,factory){
 const api=factory(
   root&&root.RAF_OFFER_70,root&&root.RAF_MULTI_BUY,
   root&&root.RAF_PROMOTION_SCOPE,root&&root.RAF_OFFER_CONFLICTS,
   root&&root.RAF_OFFER_USAGE
 );
 if(typeof module==='object'&&module.exports)module.exports=factory(
   require('./raf-offer70.js'),require('./raf-multi-buy.js'),
   require('./raf-promotion-scope.js'),require('./raf-offer-conflicts.js'),
   require('./raf-offer-usage.js')
 );
 if(root)root.RAF_LIVE_OFFERS=api;
})(typeof window!=='undefined'?window:globalThis,function(O70,MULTI,SCOPE,CONFLICT,USAGE){
 'use strict';
 const money=x=>Math.max(0,Math.round((Number(x)||0)*100)/100);
 const key=x=>String(x??'').trim();
 const unitKey=u=>key(u.unitKey||`${u.productId||u.id}:${u.unitIndex??0}`);
 const buyer=order=>key(order.accountId||order.accountUsername||order.phone||order.customerId);
 function countUsage(offerId,orders=[],customerId=''){
   let customer=0,total=0;
   for(const order of orders){
     if(!USAGE.confirmed(order))continue;
     const entries=Array.isArray(order.appliedOffers)?order.appliedOffers:[];
     if(!entries.some(entry=>key(entry.offerId)===key(offerId)))continue;
     total++;
     if(customerId&&buyer(order)===customerId)customer++;
   }
   return {customer,total};
 }
 function preview({cart=[],products=[],offers=[],scopes=[],orders=[],customerId='',now=new Date()}={}){
   const when=now instanceof Date?now:new Date(now);
   if(!Number.isFinite(when.getTime()))return {ok:false,reason:'تاريخ الحساب غير صالح',discount:0,selected:null,applied:[]};
   const stock=products.map(p=>({...p,stockUnlimited:p.stockUnlimited===true||p.stockQuantity===null||p.stockQuantity===undefined||p.stockQuantity==='',stockQuantity:Number(p.stockQuantity)}));
   const candidates=[];
   for(const offer of offers){
     if(!offer||!offer.active||offer.paused||offer.financiallyEnabled!==true)continue;
     const scope=scopes.find(s=>key(s.id)===key(offer.scopeId));
     if(!scope||!Array.isArray(scope.groups)||!scope.groups.length)continue;
     const usage=countUsage(offer.id,orders,customerId);
     const match={matches:p=>SCOPE.matches(p,scope)};
     let result;
     if(offer.kind==='buy2free1'){
       if(!MULTI.eligibility(offer,usage.customer,usage.total,when).ok)continue;
       result=O70.preview({cart,products,scope:match,offer,now:when.toISOString(),usedByCustomer:usage.customer,usedTotal:usage.total});
     }else if(['secondPercent','secondDiscount','buyxgety'].includes(offer.kind)){
       result=MULTI.preview({cart,products,scope:match,offer,usedByCustomer:usage.customer,totalUses:usage.total,now:when,ignoreActivation:false});
     }else continue;
     if(!result?.ok||!Array.isArray(result.groups)||!result.groups.length)continue;
     for(let groupIndex=0;groupIndex<result.groups.length;groupIndex++){
       const group=result.groups[groupIndex];
       const units=Array.isArray(group.items)?group.items:[];
       const discounted=Array.isArray(group.free)&&group.free.length?group.free:
         (group.free&&!Array.isArray(group.free)?[group.free]:
           (Array.isArray(group.discounted)?group.discounted:[]));
       const discount=money(group.discount);
       if(!units.length||discount<=0||!discounted.length)continue;
       const check=CONFLICT.detect([{offerId:offer.id,units,discountedUnits:discounted}],stock);
       if(!check.ok)continue;
       candidates.push({offerId:key(offer.id),name:key(offer.name)||'عرض',kind:offer.kind,groupIndex,
         discount,units,discountedUnits:discounted,consumed:units.map(unitKey)});
     }
   }
   // No product unit may participate twice, even as a paid unit in one offer.
   // For typical small carts, choose the combination with maximum total saving,
   // rather than the locally largest offer that could block two better ones.
   candidates.sort((a,b)=>b.discount-a.discount||a.offerId.localeCompare(b.offerId)||a.groupIndex-b.groupIndex);
   let accepted=[];
   if(candidates.length<=18){
     const suffix=Array(candidates.length+1).fill(0);
     for(let i=candidates.length-1;i>=0;i--)suffix[i]=suffix[i+1]+candidates[i].discount;
     let best=-1;
     const walk=(i,current,used,amount)=>{
       if(amount+suffix[i]<best-0.0001)return;
       if(i===candidates.length){
         if(amount>best+0.0001){best=amount;accepted=current.slice()}
         return;
       }
       const candidate=candidates[i];
       if(!candidate.consumed.some(id=>used.has(id))){
         candidate.consumed.forEach(id=>used.add(id));current.push(candidate);
         walk(i+1,current,used,amount+candidate.discount);
         current.pop();candidate.consumed.forEach(id=>used.delete(id));
       }
       walk(i+1,current,used,amount);
     };
     walk(0,[],new Set(),0);
   }else{
     // Predictable bounded fallback for unusually large carts/configurations.
     const used=new Set();
     for(const candidate of candidates){
       if(candidate.consumed.some(id=>used.has(id)))continue;
       candidate.consumed.forEach(id=>used.add(id));accepted.push(candidate);
     }
   }
   const byOffer=new Map();
   for(const group of accepted){
     let aggregate=byOffer.get(group.offerId);
     if(!aggregate){aggregate={offerId:group.offerId,name:group.name,kind:group.kind,
       discount:0,items:[],totalBefore:0,totalAfter:0,groupCount:0,unitKeys:[]};byOffer.set(group.offerId,aggregate)}
     aggregate.discount=money(aggregate.discount+group.discount);
     aggregate.groupCount++;
     aggregate.unitKeys.push(...group.consumed);
     const before=money(group.units.reduce((n,u)=>n+money(u.price),0));
     aggregate.totalBefore=money(aggregate.totalBefore+before);
     aggregate.totalAfter=money(aggregate.totalAfter+before-group.discount);
     const productCounts=new Map();
     for(const unit of group.units){
       const id=key(unit.id||unit.productId);
       const prior=productCounts.get(id)||{productId:id,sku:unit.sku||products.find(p=>key(p.id)===id)?.sku||'',category:products.find(p=>key(p.id)===id)?.category||'',quantity:0};
       prior.quantity++;productCounts.set(id,prior);
     }
     for(const record of productCounts.values()){
       const existing=aggregate.items.find(item=>item.productId===record.productId);
       if(existing)existing.quantity+=record.quantity;
       else aggregate.items.push(record);
     }
   }
   const applied=[...byOffer.values()];
   const discount=money(applied.reduce((sum,entry)=>sum+entry.discount,0));
   return {ok:true,discount,selected:applied[0]||null,applied,eligibleOffers:new Set(candidates.map(row=>row.offerId)).size};
 }
 return Object.freeze({preview,countUsage});
});
