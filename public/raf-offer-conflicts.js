/* Task 77 shared local validation: detect overlapping unit benefits and stock shortages. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_OFFER_CONFLICTS=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const ref=u=>String(u?.unitKey??`${u?.productId||u?.id||u?.sku||''}:${u?.unitIndex??0}`);
 function detect(plans=[],stock=[]){
  const seen=new Map(),conflicts=[];
  for(const plan of plans){for(const unit of plan.discountedUnits||[]){const key=ref(unit);if(seen.has(key))conflicts.push({unit:key,offers:[seen.get(key),plan.offerId]});else seen.set(key,plan.offerId)}}
  const required=new Map();
  for(const plan of plans){for(const unit of plan.units||[]){const id=String(unit.productId||unit.id||unit.sku||'');if(!id)continue;required.set(id,Math.max(required.get(id)||0,Number(unit.unitIndex??0)+1))}}
  const missing=[];
  for(const [id,qty]of required){const row=stock.find(p=>String(p.id||p.sku)===id);if(row&&row.stockUnlimited!==true&&Number.isFinite(Number(row.stockQuantity))&&qty>Number(row.stockQuantity))missing.push({id,requested:qty,available:Number(row.stockQuantity)})}
  return {ok:!conflicts.length&&!missing.length,conflicts,stockShortage:missing};
 }
 function safeSelect(plans=[],stock=[],policy='reject-overlap'){
   if(policy==='reject-overlap'){const check=detect(plans,stock);return {...check,selected:check.ok?plans:[],applied:false}}
   if(policy!=='best-discount')return {ok:false,reason:'سياسة تداخل غير معروفة',selected:[],applied:false};
   const sorted=plans.slice().sort((a,b)=>(Number(b.discount)||0)-(Number(a.discount)||0));const selected=[];
   for(const plan of sorted){if(detect([...selected,plan],stock).ok)selected.push(plan)}
   return {...detect(selected,stock),selected,applied:false};
 }
 return {detect,safeSelect};
});
