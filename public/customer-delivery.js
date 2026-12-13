/* Shared local delivery routing for account-owned bookmarks and gift cards.
   Account identity is checked before publishing a file or a gift balance.
   This is NOT a cross-device delivery backend or an authorization server. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.RAF_CUSTOMER_DELIVERY=api;
})(typeof globalThis!=='undefined'?globalThis:this,()=>{
  'use strict';
  const key=value=>String(value||'').trim().toLowerCase();
  function phone(value){
    let v=String(value||'').replace(/\D/g,'');
    if(v.startsWith('0020'))v=v.slice(2);
    if(v.startsWith('20')&&v.length===12)v='0'+v.slice(2);
    if(v.length===10&&v.startsWith('1'))v='0'+v;
    return v.length===11&&v.startsWith('01')?v:'';
  }
  function resolve(accounts,criteria={}){
    const list=Array.isArray(accounts)?accounts.filter(a=>a&&a.id):[];
    const picked=key(criteria.selectedAccountId);
    if(picked)return list.find(a=>key(a.id)===picked)||null;
    const accountId=key(criteria.accountId);
    if(accountId)return list.find(a=>key(a.id)===accountId)||null;
    const username=key(criteria.accountUsername);
    if(username)return list.find(a=>key(a.username)===username)||null;
    const number=phone(criteria.phone);
    if(!number)return null;
    const matches=list.filter(a=>phone(a.phone)===number);
    return matches.length===1?matches[0]:null;
  }
  function bookmarkBelongs(request,account,accounts){
    if(!request||!account||!account.id||request.serviceKey!=='custom-bookmark')return false;
    if(request.deliveredToAccountId)return key(request.deliveredToAccountId)===key(account.id);
    if(request.accountId)return key(request.accountId)===key(account.id);
    if(request.accountUsername)return key(request.accountUsername)===key(account.username);
    if(!phone(request.phone)||phone(request.phone)!==phone(account.phone))return false;
    // Legacy guest requests are visible by phone ONLY when it identifies exactly one account.
    return resolve(accounts||[account],{phone:request.phone})?.id===account.id;
  }
  function assignBookmark(request,account,now=new Date().toISOString()){
    if(!request||request.serviceKey!=='custom-bookmark'||!account?.id)throw Error('recipient_required');
    return {...request,deliveredToAccountId:account.id,deliveredToUsername:account.username||'',deliveredAt:now};
  }
  function assignGift(card,account,now=new Date().toISOString()){
    if(!card||!account?.id)throw Error('recipient_required');
    return {...card,accountId:account.id,accountUsername:account.username||'',recipientAccountId:account.id,recipientPhone:account.phone||'',deliveredAt:now,claimedByAccountId:account.id,claimedAt:now};
  }
  return{phone,resolve,bookmarkBelongs,assignBookmark,assignGift};
});
