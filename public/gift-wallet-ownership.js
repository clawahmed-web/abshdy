/* Wallet ownership is account-scoped. A gift code can be claimed once locally.
   Neither this nor the local preview is a secure financial ledger. */
(function (root, factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.RAF_GIFT_WALLET=api;
})(typeof globalThis!=='undefined'?globalThis:this,()=>{
  'use strict';
  const same=(a,b)=>String(a||'').trim().toLowerCase()!==''&&String(a||'').trim().toLowerCase()===String(b||'').trim().toLowerCase();
  const samePhone=(a,b)=>String(a||'').replace(/\D/g,'').length>0&&String(a||'').replace(/\D/g,'')===String(b||'').replace(/\D/g,'');
  function belongs(card,account){
    if(!card||!account||!account.id)return false;
    if(card.claimedByAccountId)return same(card.claimedByAccountId,account.id);
    return same(card.accountId,account.id)||same(card.accountUsername,account.username)||samePhone(card.recipientPhone,account.phone);
  }
  function claim(card,account,date=new Date().toISOString()) {
    if(!card||!account||!account.id)throw Error('account_required');
    if(card.claimedByAccountId&&!same(card.claimedByAccountId,account.id))throw Error('already_claimed');
    if(card.active===false)throw Error('gift_card_inactive');
    return {...card,claimedByAccountId:account.id,claimedAt:card.claimedAt||date};
  }
  return {belongs,claim};
});
