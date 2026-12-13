(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_OFFER_70=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const toNumber=v=>Math.max(0,Number(v)||0);
 function preview({cart=[],products=[],scope,now=new Date().toISOString(),usedByCustomer=0,usedTotal=0,offer={}}){
  if(offer.startAt&&now<new Date(offer.startAt).toISOString())return {ok:false,status:'not-started',reason:'العرض لم يبدأ'};
  if(!offer.unlimitedDuration&&offer.endAt&&now>new Date(offer.endAt).toISOString())return {ok:false,status:'expired',reason:'العرض انتهى'};
  const max=offer.unlimitedPerCustomer===true?0:Math.max(1,Math.floor(Number(offer.maxUsesPerCustomer)||1));
  if(max>0&&usedByCustomer>=max)return {ok:false,status:'limit-reached',reason:'وصل العميل لحد الاستفادة'};
  const totalLimit=offer.unlimitedTotal===true?0:Math.max(1,Math.floor(Number(offer.maxTotalUses)||Number.MAX_SAFE_INTEGER));
  if(totalLimit>0&&usedTotal>=totalLimit)return {ok:false,status:'total-limit-reached',reason:'وصل العرض للحد الإجمالي للاستخدامات'};
  const match=typeof scope?.matches==='function'?scope.matches:()=>false;
  const productsById=new Map(products.map(p=>[String(p.id),p]));
  const eligible=[];
  for(const item of cart){
   const p=productsById.get(String(item.id));if(!p||!match(p))continue;
   const count=Math.floor(toNumber(item.quantity));
   if(count>10000)return {ok:false,status:'too-many',reason:'العدد كبير للمراجعة'};
   for(let i=0;i<count;i++)eligible.push({id:p.id,title:p.title,price:toNumber(p.priceAfterOffer??p.salePrice??p.price),unitIndex:i,unitKey:String(p.id)+':'+i});
  }
  if(eligible.length<3)return {ok:false,status:'not-enough',eligibleCount:eligible.length,reason:'يلزم 3 قطع مؤهلة'};
  const policy=String(offer.extraUnitsPolicy||'manual-review');
  if(eligible.length>3&&!['single-highest-three','repeat-three'].includes(policy))return {ok:false,status:'needs-selection',eligibleCount:eligible.length,reason:'حدد من الإدارة طريقة انتقاء المجموعات عند وجود أكثر من 3 قطع مؤهلة'};
  eligible.sort((a,b)=>b.price-a.price);
  const groupCount=policy==='repeat-three'?Math.min(Math.floor(eligible.length/3),Math.max(1,Math.floor(Number(offer.maxGroupsPerOrder)||1))):1;
  const groups=[];
  for(let g=0;g<groupCount;g++){
   const members=eligible.slice(g*3,g*3+3);
   if(members.length!==3)break;
   groups.push({paid:[members[0],members[1]],free:members[2],items:members,discount:members[2].price});
  }
  const originalTotal=Math.round(eligible.reduce((sum,item)=>sum+item.price,0)*100)/100;
  const discount=Math.round(groups.reduce((sum,g)=>sum+g.discount,0)*100)/100;
  return {ok:true,status:'preview-only',eligibleCount:eligible.length,groups,paid:groups[0].paid,free:groups[0].free,discount,paidTotal:Math.max(0,Math.round((originalTotal-discount)*100)/100),originalTotal,discountedUnits:groups.map(g=>g.free),units:eligible,applied:false};
 }
 return {preview};
});
