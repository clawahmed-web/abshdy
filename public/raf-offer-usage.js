/* Task76: read-only report from CONFIRMED actual order discount records. Never derive redemption from cart previews. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_OFFER_USAGE=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const val=v=>String(v??'').trim();
 function confirmed(order){const status=val(order.status).toLowerCase();if(['ملغي','ملغى','ملغية','ملغاة','cancelled','canceled','rejected','مرفوض','refunded','مسترجع','failed'].includes(status))return false;return !!(order.confirmedAt||order.paymentConfirmedAt||order.adminApprovedAt||order.paymentApprovedAt||['تم التأكيد','تم الدفع','مكتمل','confirmed','completed','paid'].includes(status))}
 function report(orders,offers,{from='',to=''}={}){
   const names=new Map((offers||[]).map(o=>[val(o.id),val(o.name)||val(o.id)]));
   const rows=[];
   for(const order of orders||[]){
    if(!confirmed(order))continue;
    const iso=val(order.confirmedAt||order.paymentConfirmedAt||order.adminApprovedAt||order.paymentApprovedAt||order.createdAt||order.date).slice(0,10);
    if(from&&(!iso||iso<from)||to&&(!iso||iso>to))continue;
    const ledger=Array.isArray(order.appliedOffers)?order.appliedOffers:Array.isArray(order.offerApplications)?order.offerApplications:[];
    for(const usage of ledger){
      const id=val(usage.offerId||usage.id),amount=Number(usage.discountAmount||usage.discount)||0;
      if(!id||!names.has(id)||!Number.isFinite(amount)||amount<0)continue;
      const entries=Array.isArray(usage.items)?usage.items:[];
      rows.push({offerId:id,offerName:names.get(id),orderId:val(order.number||order.id),customerId:val(order.accountId||order.accountUsername||order.phone),date:iso,discountAmount:amount,quantity:entries.reduce((n,item)=>n+Math.max(0,Number(item.quantity)||0),0),categories:[...new Set(entries.map(e=>val(e.department||e.category)).filter(Boolean))],products:[...new Set(entries.map(e=>val(e.sku||e.productId)).filter(Boolean))],totalBefore:Number(usage.totalBefore)||0,totalAfter:Number(usage.totalAfter)||0});
    }
   }
   return [...names].map(([id,name])=>{const matches=rows.filter(r=>r.offerId===id);return {offerId:id,offerName:name,distinctCustomers:new Set(matches.map(r=>r.customerId).filter(Boolean)).size,orderCount:new Set(matches.map(r=>r.orderId).filter(Boolean)).size,units:matches.reduce((v,r)=>v+r.quantity,0),discountAmount:Math.round(matches.reduce((v,r)=>v+r.discountAmount,0)*100)/100,products:[...new Set(matches.flatMap(r=>r.products))],categories:[...new Set(matches.flatMap(r=>r.categories))],totalBefore:matches.reduce((v,r)=>v+r.totalBefore,0),totalAfter:matches.reduce((v,r)=>v+r.totalAfter,0)};});
 }
 function csv(rows){const headers=['offerName','distinctCustomers','orderCount','units','discountAmount','totalBefore','totalAfter','categories','products'];const cell=v=>'"'+String(Array.isArray(v)?v.join('; '):v??'').replace(/"/g,'""')+'"';return [headers.join(','),...rows.map(row=>headers.map(k=>cell(row[k])).join(','))].join('\r\n')}
 return {confirmed,report,csv};
});
