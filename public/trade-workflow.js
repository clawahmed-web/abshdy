/* Tasks 73-76: local, two-party barter confirmation; not an online escrow. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_TRADE_WORKFLOW=api})(typeof globalThis==='undefined'?null:globalThis,function(){
  'use strict';
  const DEFAULT_MINIMUM=200,DEFAULT_COST=100;
  const same=(a,b)=>String(a||'').toLowerCase()===String(b||'').toLowerCase();
  const points=a=>Number(a?.points||0);
  const activeListing=entry=>entry?.serviceKey==='trade'&&entry.approvalStatus==='approved'&&entry.status==='متاح للمقايضة';
  function begin({buyer,seller,listing,candidates,minimum=DEFAULT_MINIMUM,cost=DEFAULT_COST,at=new Date().toISOString()}){
    if(!buyer||!seller||!listing||same(buyer.username,seller.username))throw Error('Invalid participants');
    if(!activeListing(listing)||!same(listing.details?.ownerUsername,seller.username))throw Error('Target listing unavailable');
    if(points(buyer)<minimum||points(seller)<minimum||points(buyer)<cost||points(seller)<cost)throw Error('Both parties require the minimum points');
    const available=(Array.isArray(candidates)?candidates:[]).filter(x=>activeListing(x)&&same(x.details?.ownerUsername,buyer.username)&&x.id!==listing.id);
    if(!available.length)throw Error('Buyer needs at least one approved listed book');
    return {id:'trade-interest-'+Date.now()+'-'+Math.random().toString(36).slice(2,5),serviceKey:'trade-interest',type:'طلب مقايضة على كتاب',customer:buyer.displayName||buyer.username,username:buyer.username,phone:buyer.phone,listingId:listing.id,createdAt:at,status:'بانتظار قرار صاحب الكتاب',pointsCharged:0,pointsChargedBuyer:0,pointsChargedSeller:0,details:{offered:listing.details?.offered||'',wanted:listing.details?.wanted||'',listingOwner:seller.displayName||seller.username,listingOwnerPhone:seller.phone,listingOwnerUsername:seller.username,candidateListingIds:available.map(x=>x.id),candidateTitles:available.map(x=>x.details?.offered||'كتاب'),tradeCostPerParty:cost}};
  }
  function choose({request,sellerUsername,candidateListingId,listings,at=new Date().toISOString()}){
    if(!request||request.status!=='بانتظار قرار صاحب الكتاب'||!same(request.details?.listingOwnerUsername,sellerUsername))throw Error('Wrong trade owner/state');
    if(!request.details?.candidateListingIds?.includes(candidateListingId))throw Error('Candidate not offered');
    const chosen=(Array.isArray(listings)?listings:[]).find(x=>x.id===candidateListingId&&activeListing(x)&&same(x.details?.ownerUsername,request.username));
    if(!chosen)throw Error('Offered book no longer available');
    return {...request,ownerAcceptedAt:at,status:'بانتظار تأكيد مقدم الطلب',details:{...request.details,selectedOfferedListingId:chosen.id,selectedOfferedTitle:chosen.details?.offered||'كتاب'}};
  }
  function complete({request,actorUsername,requests,accounts,minimum=DEFAULT_MINIMUM,cost=DEFAULT_COST,at=new Date().toISOString()}){
    if(!request||request.status!=='بانتظار تأكيد مقدم الطلب'||!same(request.username,actorUsername)||request.pointsChargedBuyer||request.pointsChargedSeller)throw Error('Wrong requester or state');
    const list=Array.isArray(requests)?requests:[],clientList=Array.isArray(accounts)?accounts:[];
    const buyer=clientList.find(a=>same(a.username,request.username)),seller=clientList.find(a=>same(a.username,request.details?.listingOwnerUsername));
    if(!buyer||!seller||buyer.id===seller.id)throw Error('Missing trading accounts');
    if(points(buyer)<minimum||points(seller)<minimum||points(buyer)<cost||points(seller)<cost)throw Error('Minimum points not available for both accounts');
    const target=list.find(x=>x.id===request.listingId),offer=list.find(x=>x.id===request.details?.selectedOfferedListingId);
    if(!activeListing(target)||!activeListing(offer)||!same(target.details?.ownerUsername,seller.username)||!same(offer.details?.ownerUsername,buyer.username))throw Error('One or more books no longer available');
    const updatedAccounts=clientList.map(a=>same(a.id,buyer.id)?{...a,points:points(a)-cost}:same(a.id,seller.id)?{...a,points:points(a)-cost}:{...a});
    const updatedRequests=list.map(item=>item.id===request.id?{...request,status:'تم إكمال المقايضة',completedAt:at,pointsCharged:cost,pointsChargedBuyer:cost,pointsChargedSeller:cost}:item.id===target.id||item.id===offer.id?{...item,status:'تمت المقايضة',completedAt:at}:item);
    return {accounts:updatedAccounts,requests:updatedRequests,cost};
  }
  function reject(request,sellerUsername){if(!request||!same(request.details?.listingOwnerUsername,sellerUsername)||request.status!=='بانتظار قرار صاحب الكتاب')throw Error('Cannot reject');return {...request,status:'مرفوض من صاحب الكتاب',rejectedAt:new Date().toISOString()}}
  return Object.freeze({DEFAULT_MINIMUM,DEFAULT_COST,activeListing,begin,choose,complete,reject});
});
