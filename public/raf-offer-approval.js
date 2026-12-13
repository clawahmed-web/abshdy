/* Local TEST: check redemption caps when admin confirms a pending order.
 * Order pricing was locked at checkout; we must refuse over-limit confirmation,
 * not silently alter a paid amount. Real LIVE requires a server transaction.
 */
(function(root,factory){
 const api=factory(root&&root.RAF_OFFER_USAGE);
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./raf-offer-usage.js'));
 if(root)root.RAF_OFFER_APPROVAL=api;
})(typeof window!=='undefined'?window:globalThis,function(USAGE){
 'use strict';
 const key=v=>String(v??'').trim();
 const customer=order=>key(order.accountId||order.accountUsername||order.phone||order.customerId);
 const limit=n=>Math.max(1,Math.floor(Number(n)||1));
 function check(record,orders=[],offers=[]){
   const applied=Array.isArray(record?.appliedOffers)?record.appliedOffers:[];
   if(!applied.length)return {ok:true};
   for(const entry of applied){
     const id=key(entry.offerId),offer=offers.find(o=>key(o.id)===id);
     // A historical order still retains its agreed price even if the draft
     // has since been deleted, paused or expired.
     if(!offer)continue;
     const prior=(orders||[]).filter(order=>key(order.number||order.id)!==key(record.number||record.id)
       &&USAGE.confirmed(order)
       &&Array.isArray(order.appliedOffers)
       &&order.appliedOffers.some(row=>key(row.offerId)===id));
     if(!offer.unlimitedTotal&&prior.length>=limit(offer.maxTotalUses))
       return {ok:false,reason:'العرض «'+key(offer.name)+'» وصل للحد الإجمالي للاستخدامات المؤكدة. لا تعتمد الطلب بالسعر القديم؛ راجع العميل.'};
     const who=customer(record);
     if(who&&!offer.unlimitedPerCustomer){
       const used=prior.filter(order=>customer(order)===who).length;
       if(used>=limit(offer.maxUsesPerCustomer))
         return {ok:false,reason:'العميل وصل لحد استخدام العرض «'+key(offer.name)+'». راجع الطلب قبل اعتماده.'};
     }
   }
   return {ok:true};
 }
 return Object.freeze({check});
});
