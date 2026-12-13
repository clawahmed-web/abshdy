/* Server order adapter. Enabled only by the server's hostedOrders context. */
(()=>{'use strict';
  const ctx=window.__RAF_CTX__||{},transport=()=>window.RAF_HOSTED_API;
  let reconciling=false;
  const ORDERS='el3rab-v2-orders',CAPS='raf-guest-order-capabilities-v1';
  const read=key=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}};
  function normalize(view,accountId){
    const invoice=view.invoice||{};
    return {...view,...invoice,serverOrderId:view.id,serverOwned:true,accountId:accountId||'',guest:!accountId,total:invoice.total??view.total??0,subtotal:invoice.subtotal??view.subtotal??0,usedPoints:invoice.usedPoints??view.usedPoints??0,earnedPoints:invoice.pointsEarned??view.pointsEarned??0,pointsCredited:Boolean(view.effectsApplied),createdAt:view.createdAt||'',...(invoice.giftWrapFee?{giftWrap:{fee:invoice.giftWrapFee}}:{}),items:(view.items||[]).map(x=>({...x}))};
  }
  async function create(draft){
    const api=transport();if(!api)throw Error('hosted_transport_missing');
    const intent={privateReceiptId:draft.privateReceiptId,items:draft.items.map(x=>({id:x.id,quantity:x.quantity})),customer:draft.customer,phone:draft.phone,secondaryPhone:draft.secondaryPhone,email:draft.email,phoneCountryCode:draft.phoneCountryCode,delivery:draft.delivery,address:draft.address,addressDetails:draft.addressDetails,payment:draft.payment,voucherCode:draft.voucherCode,giftCardCode:draft.giftCardCode,usedPoints:draft.usedPoints,giftWrap:draft.giftWrap?{note:draft.giftWrap.note}:null,rentalDocs:draft.rentalDocs||null,kind:draft.kind,expectedTotal:draft.total,libraryCardCode:draft.libraryCardCode,libraryCardDepositDiscount:draft.libraryCardDepositDiscount,punchDiscount:draft.punchDiscount,punchReward:draft.punchReward};
    await api.request('/api/p3/checkout-session');
    const response=await api.request('/api/p3/orders',{method:'POST',body:{...intent,idempotencyKey:api.intentKey(intent)}});
    if(!response.order?.id||!response.order.number)throw new api.HostedError('invalid_response',0);
    if(response.guestToken){const caps=read(CAPS).filter(x=>x.id!==response.id);caps.push({id:response.id,number:response.number,token:response.guestToken});localStorage.setItem(CAPS,JSON.stringify(caps.slice(-50)))}
    const accountId=response.guestToken?'':localStorage.getItem('el3rab-v2-customer-session')||'';
    const order=normalize(response.order,accountId);
    const cache=read(ORDERS).filter(x=>x.serverOwned&&x.accountId===accountId&&x.serverOrderId!==order.serverOrderId);cache.push(order);localStorage.setItem(ORDERS,JSON.stringify(cache));
    api.clearIntentKey();
    return {order,snapshot:response.snapshot,replay:response.replay};
  }
  function replaceCache(rows){
    reconciling=true;try{localStorage.setItem(ORDERS,JSON.stringify(rows))}finally{reconciling=false}
    window.dispatchEvent(new StorageEvent('storage',{key:ORDERS,newValue:JSON.stringify(rows)}));
    window.dispatchEvent(new Event('raf:hosted-orders-updated'));
  }
  async function refreshAdmin(){
    const data=await transport().request('/api/p3/orders');
    const rows=(data.orders||[]).map(x=>normalize(x,x.accountId||''));replaceCache(rows);return rows;
  }
  async function command(id,action,body){
    if(!Number.isSafeInteger(Number(id))||Number(id)<1)throw Error('missing_server_order_id');
    const result=await transport().request('/api/p3/orders/'+Number(id)+'/'+action,{method:'POST',body});
    await refreshAdmin();return result;
  }
  let refreshPromise=null;
  async function refreshInternal(){
    if(!ctx.hostedOrders)return;
    if(ctx.admin)return refreshAdmin();
    const api=transport();if(!api)return;
    const access=await api.request('/api/access/me').catch(()=>null);
    if(access?.role==='owner'||access?.role==='employee')return [];
    if(access?.role!=='customer'){localStorage.setItem(ORDERS,'[]');return []}
    const data=await api.request('/api/p3/my/orders');
    const rows=(data.orders||[]).map(x=>normalize(x,access.account?.id||access.customerId||localStorage.getItem('el3rab-v2-customer-session')));
    replaceCache(rows);return rows;
  }
  function refresh(){if(refreshPromise)return refreshPromise;refreshPromise=refreshInternal().finally(()=>{refreshPromise=null});return refreshPromise}
  async function tracking(number){
    const code=String(number||'').trim().toUpperCase(),api=transport();
    await refresh();
    const own=read(ORDERS).find(x=>String(x.number||'').toUpperCase()===code);
    if(own)return own;
    const capability=read(CAPS).find(x=>String(x.number||'').toUpperCase()===code);
    if(!capability)return null;
    const response=await api.request('/api/p3/orders/'+Number(capability.id)+'?guestToken='+encodeURIComponent(capability.token));
    return normalize(response.order,'');
  }
  window.RAF_HOSTED_ORDERS={enabled:ctx.hostedOrders===true,create,normalize,refresh,command,tracking};
  // Item 52: after the admin confirms an order, the customer's shelf must open
  // without them refreshing. Polls only while the tab is visible, and only
  // reloads when no digital player is in use.
  const NOTICE_KEY='raf-order-status-notice';
  function showNotice(text){
    try{
      let el=document.getElementById('rafOrderStatusNotice');
      if(!el){el=document.createElement('div');el.id='rafOrderStatusNotice';
        el.style.cssText='position:fixed;inset-inline:16px;bottom:18px;z-index:99999;background:#1f3b34;color:#fff;padding:14px 16px;border-radius:14px;font:600 14px/1.7 system-ui,"Segoe UI",Tahoma,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.28);direction:rtl;text-align:center';
        document.body.appendChild(el);}
      el.textContent=text;el.hidden=false;
      clearTimeout(showNotice._t);showNotice._t=setTimeout(function(){el.hidden=true},9000);
    }catch(_){}
  }
  const sigMap=rows=>{const m={};rows.forEach(r=>{m[String(r.number||'')]=String(r.status||'')+'|'+String(r.paymentStatus||'')});return m};
  let lastMap=null;
  async function pollOnce(){
    if(!ctx.hostedOrders||ctx.admin)return;
    if(document.visibilityState!=='visible')return;
    const rows=await refresh().catch(()=>null);
    if(!rows)return;
    const now=sigMap(rows);
    if(lastMap){
      const changed=Object.keys(now).filter(k=>lastMap[k]!==now[k]);
      if(changed.length){
        const msg='تم تحديث حالة طلبك '+changed.join('، ')+' — رفّك اتحدّث.';
        const onAccount=/[?&]page=account(?:&|$)/.test(location.search);
        const playing=Array.prototype.some.call(document.querySelectorAll('[data-purchased-digital] audio'),a=>!a.paused);
        if(onAccount&&!playing){try{sessionStorage.setItem(NOTICE_KEY,msg)}catch(_){};location.reload();return}
        showNotice(msg);
      }
    }
    lastMap=now;
  }
  if(ctx.hostedOrders){
    const init=async()=>{await refresh().catch(()=>{});lastMap=sigMap(read(ORDERS))};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
    window.addEventListener('load',init,{once:true});
    document.addEventListener('raf:customer-session-changed',init);
    window.addEventListener('pageshow',init);
    try{const pending=sessionStorage.getItem(NOTICE_KEY);if(pending){sessionStorage.removeItem(NOTICE_KEY);setTimeout(()=>showNotice(pending),1200)}}catch(_){}
    setInterval(()=>{pollOnce().catch(()=>{})},45000);
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pollOnce().catch(()=>{})});
  }
})();
