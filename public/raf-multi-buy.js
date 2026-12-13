/* Pure price calculator for previews and owner-activated local TEST offers, tasks 71-73. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_MULTI_BUY=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const n=v=>Number.isFinite(Number(v))?Number(v):0;
  const integer=(v,fallback)=>Number.isSafeInteger(Number(v))&&Number(v)>0?Number(v):fallback;
  const money=value=>Math.round((Math.max(0,n(value))+Number.EPSILON)*100)/100;
  function eligibility(offer,usedByCustomer=0,totalUses=0,now=new Date()){
    if(offer.active===false)return {ok:false,status:'inactive',reason:'العرض غير مفعل (مسودة)'};
    const current=now instanceof Date?now:new Date(now);
    if(!Number.isFinite(current.getTime()))return {ok:false,status:'invalid-now',reason:'تاريخ غير صالح'};
    const start=offer.startAt?new Date(offer.startAt):null;
    const end=!offer.unlimitedDuration&&offer.endAt?new Date(offer.endAt):null;
    if(start&&!Number.isFinite(start.getTime()))return {ok:false,status:'invalid-start',reason:'تاريخ بدء غير صالح'};
    if(end&&!Number.isFinite(end.getTime()))return {ok:false,status:'invalid-end',reason:'تاريخ نهاية غير صالح'};
    if(start&&current<start)return {ok:false,status:'not-started',reason:'العرض لم يبدأ بعد'};
    if(end&&current>end)return {ok:false,status:'expired',reason:'انتهت مدة العرض'};
    if(!offer.unlimitedPerCustomer&&n(usedByCustomer)>=integer(offer.maxUsesPerCustomer,1))return {ok:false,status:'customer-limit',reason:'العميل وصل لحد الاستخدام'};
    if(!offer.unlimitedTotal&&n(totalUses)>=integer(offer.maxTotalUses,1))return {ok:false,status:'total-limit',reason:'الحد الإجمالي لاستخدام العرض انتهى'};
    return {ok:true};
  }
  function preview({cart=[],products=[],scope,offer={},usedByCustomer=0,totalUses=0,now=new Date(),ignoreActivation=true}={}){
    const gate=eligibility({...offer,active:ignoreActivation?true:offer.active},usedByCustomer,totalUses,now);
    if(!gate.ok)return {...gate,applied:false};
    const match=typeof scope?.matches==='function'?scope.matches:()=>false;
    const byId=new Map((products||[]).map(p=>[String(p.id),p]));
    const units=[];
    for(const row of cart){
      const product=byId.get(String(row.id));if(!product||!match(product))continue;
      const count=Math.floor(n(row.quantity));
      if(count<0||count>10000||units.length+count>10000)return {ok:false,status:'invalid-quantity',reason:'العدد غير صالح',applied:false};
      for(let i=0;i<count;i++)units.push({id:product.id,productId:product.id,unitIndex:i,unitKey:String(product.id)+':'+i,title:product.title||'',sku:product.sku||'',price:money(product.priceAfterOffer??product.salePrice??product.price)});
    }
    const priority=offer.selectionPriority==='cheapest-first'?'cheapest-first':'expensive-first';
    units.sort((a,b)=>priority==='cheapest-first'?a.price-b.price:b.price-a.price);
    let x,y,percentage=null,discountValue=null;
    if(offer.kind==='buyxgety'){
      x=integer(offer.buyQuantity,0);y=integer(offer.freeQuantity,0);
      if(!x||!y||x+y>10000)return {ok:false,status:'invalid-terms',reason:'عدد الباقة غير صالح',applied:false};
    }else if(offer.kind==='secondPercent'||offer.kind==='secondDiscount'){
      x=1;y=1;
      if(offer.discountKind==='amount'){discountValue=money(offer.discountValue);if(discountValue<=0)return {ok:false,status:'invalid-terms',reason:'مبلغ الخصم غير صالح',applied:false}}
      else{percentage=n(offer.discountValue??15);if(!(percentage>0&&percentage<=100))return {ok:false,status:'invalid-terms',reason:'نسبة الخصم خارج 1–100',applied:false}}
    }else return {ok:false,status:'unknown-kind',reason:'نوع العرض غير مدعوم',applied:false};
    const size=x+y;
    if(units.length<size)return {ok:false,status:'not-enough',reason:'الكمية المؤهلة غير كافية',eligibleCount:units.length,needed:size,applied:false};
    const maxGroups=integer(offer.maxGroupsPerOrder,1);
    const groups=[];
    for(let start=0;start+size<=units.length&&groups.length<maxGroups;start+=size){
      const members=units.slice(start,start+size);
      let free=[],groupDiscount=0,discounted=[];
      if(offer.kind==='buyxgety'){
        // Highest priced units paid; the Y cheapest in each selected group are free.
        const priced=members.slice().sort((a,b)=>a.price-b.price);
        free=priced.slice(0,y);groupDiscount=money(free.reduce((sum,u)=>sum+u.price,0));
      }else{
        const sorted=members.slice().sort((a,b)=>a.price-b.price);
        const target=offer.discountTarget==='higher'?sorted.at(-1):sorted[0];
        const amount=discountValue===null?target.price*percentage/100:discountValue;
        groupDiscount=money(Math.min(target.price,amount));discounted=[{...target,discount:groupDiscount}];
      }
      groups.push({items:members,free,discounted,discount:groupDiscount});
    }
    const discount=money(groups.reduce((sum,g)=>sum+g.discount,0));
    const eligibleTotal=money(units.reduce((sum,u)=>sum+u.price,0));
    const discountedUnits=groups.flatMap(g=>g.free.length?g.free:g.discounted.map(d=>({...d,unitKey:d.unitKey||String(d.id)+':'+d.unitIndex})));
    return {ok:true,status:'preview-only',eligibleCount:units.length,groups,discount,eligibleTotal,paidTotal:money(eligibleTotal-discount),remainingCount:units.length-groups.length*size,units,discountedUnits,applied:false};
  }
  return {preview,eligibility};
});
