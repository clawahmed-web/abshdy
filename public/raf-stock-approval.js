(function(root,factory){
  const api=factory();
  if(typeof module==='object' && module.exports)module.exports=api;
  if(root)root.RAF_STOCK_APPROVAL=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const approvedStatuses=new Set(['تم التأكيد','جاري الشحن','تم التسليم','مكتمل']);
  const completedOrShipped=new Set(['جاري الشحن','تم التسليم','مكتمل']);
  const cancellationStatuses=new Set(['ملغي','مرفوض']);
  function numberOf(item){return Number(item?.quantity)||1}
  function buildItems(order){
    const units=new Map();
    for(const row of order.items||[]){
      const id=String(row.id||'');if(!id)continue;
      units.set(id,(units.get(id)||0)+Math.max(1,Math.floor(numberOf(row))));
    }
    return units;
  }
  // Task 62 correction: reserve when checkout completes, not when an admin approves.
  // A single browser-origin lock serializes checkout attempts; production requires
  // a transactional shared server for different devices/origins.
  function reserve(order,sourceProducts,at){
    const products=(sourceProducts||[]).map(row=>({...row}));
    const items=buildItems(order),byId=new Map(products.map((row,i)=>[String(row.id),i]));
    if(!items.size)return {ok:false,reason:'السلة فارغة.'};
    for(const [id,quantity] of items){
      const index=byId.get(id);
      if(index==null)return {ok:false,reason:'منتج في السلة غير موجود بالمخزون. حدّث السلة وحاول تاني.'};
      const product=products[index];
      if(product.stockUnlimited===true||product.stockQuantity==null||product.stockQuantity==='')continue;
      const available=Number(product.stockQuantity);
      if(!Number.isFinite(available)||available<quantity)return {ok:false,reason:'الكمية المتاحة من «'+String(product.title||id)+'» نفدت أو أقل من المطلوب. لا يمكن إتمام الطلب.'};
    }
    for(const [id,quantity] of items){
      const product=products[byId.get(id)];
      if(product.stockUnlimited===true||product.stockQuantity==null||product.stockQuantity==='')continue;
      product.stockQuantity=Number(product.stockQuantity)-quantity;
    }
    return {ok:true,changed:true,products,order:{...order,inventoryMode:'checkout-v1',inventoryState:'committed',inventoryCommittedAt:String(at||new Date().toISOString())}};
  }
  function transition(order,nextStatus,sourceProducts,at){
    const previous=String(order?.status||'جديد'),next=String(nextStatus||previous);
    const products=(sourceProducts||[]).map(row=>({...row}));
    const updated={...order};
    // Orders created by older versions were already debited during checkout.
    // Their history cannot reliably be reconstructed: NEVER charge them again.
    if(!['approval-v1','checkout-v1'].includes(order?.inventoryMode))return {ok:true,changed:false,legacy:true,order:updated,products};
    const state=String(order.inventoryState||'pending');
    if(state==='cancelled'&&approvedStatuses.has(next))return {ok:false,reason:'الطلب ملغي؛ لا يمكن إعادة اعتماده. أنشئ طلبًا جديدًا.'};
    if(state==='released'&&approvedStatuses.has(next))return {ok:false,reason:'تمت إعادة كمية الطلب للمخزون؛ أنشئ طلبًا جديدًا بدل إعادة اعتماده.'};
    if(state==='committed'&&next==='جديد')return {ok:false,reason:'لا يمكن إرجاع طلب معتمد إلى جديد دون إلغائه.'};
    if(state==='committed'&&cancellationStatuses.has(next)&&completedOrShipped.has(previous))return {ok:false,reason:'الطلب في الشحن أو سُلّم بالفعل؛ استخدم دورة المرتجعات بدل إعادة المخزون مباشرة.'};
    const items=buildItems(order),byId=new Map(products.map((row,i)=>[String(row.id),i]));
    if(order.inventoryMode==='approval-v1'&&state==='pending'&&approvedStatuses.has(next)){
      for(const [id,quantity] of items){
        const index=byId.get(id);
        if(index==null)return {ok:false,reason:'منتج في الطلب لم يعد موجودًا؛ راجع الطلب قبل الاعتماد.'};
        const product=products[index];
        if(product.stockUnlimited===true||product.stockQuantity==null||product.stockQuantity==='')continue;
        const available=Number(product.stockQuantity);
        if(!Number.isFinite(available)||available<quantity)return {ok:false,reason:'المخزون المتاح من «'+String(product.title||id)+'» أقل من '+quantity+' نسخة.'};
      }
      for(const [id,quantity] of items){
        const product=products[byId.get(id)];
        if(product.stockUnlimited===true||product.stockQuantity==null||product.stockQuantity==='')continue;
        product.stockQuantity=Number(product.stockQuantity)-quantity;
      }
      updated.inventoryState='committed';updated.inventoryCommittedAt=String(at||new Date().toISOString());
      return {ok:true,changed:items.size>0,order:updated,products};
    }
    if(state==='pending'&&cancellationStatuses.has(next)){
      updated.inventoryState='cancelled';updated.inventoryCancelledAt=String(at||new Date().toISOString());
      return {ok:true,changed:false,order:updated,products};
    }
    if(state==='committed'&&cancellationStatuses.has(next)){
      for(const [id,quantity] of items){
        const index=byId.get(id);if(index==null)continue;
        const product=products[index];
        if(product.stockUnlimited===true||product.stockQuantity==null||product.stockQuantity==='')continue;
        product.stockQuantity=Math.max(0,Number(product.stockQuantity)||0)+quantity;
      }
      updated.inventoryState='released';updated.inventoryReleasedAt=String(at||new Date().toISOString());
      return {ok:true,changed:items.size>0,order:updated,products};
    }
    return {ok:true,changed:false,order:updated,products};
  }
  return {reserve,transition,approvedStatuses};
});
