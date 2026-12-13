(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_STOCK_WAITLIST=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const str=v=>String(v??'').trim();
 function validContact(channel,contact,accountId){
  if(channel==='inbox')return Boolean(str(accountId));
  if(channel==='email')return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(contact));
  if(channel==='phone')return /^\+?[0-9\s()\-]{8,20}$/.test(str(contact));
  return false;
 }
 function subscribe(waiting,record){
  const channel=str(record.channel||'email'),contact=str(record.contact||record.email),accountId=str(record.accountId);
  if(!str(record.productId)||!validContact(channel,contact,accountId))return {ok:false,reason:'اختار طريقة تنبيه صحيحة وأدخل وسيلة تواصل صالحة عند الحاجة.'};
  const rows=Array.isArray(waiting)?waiting.slice():[];
  if(rows.some(item=>item.productId===record.productId&&!item.notified&&(accountId&&item.accountId===accountId&&item.channel===channel||(!accountId&&item.channel===channel&&str(item.contact||item.email).toLowerCase()===contact.toLowerCase()))))return {ok:true,already:true,waiting:rows};
  const item={id:str(record.id)||'stock-alert-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),productId:str(record.productId),channel,contact:channel==='inbox'?'':contact,email:channel==='email'?contact.toLowerCase():'',phone:channel==='phone'?contact:'',accountId,createdAt:record.createdAt||new Date().toISOString(),notified:false};
  rows.push(item);return {ok:true,already:false,waiting:rows,item};
 }
 function restockForAccount(waiting,account,products){
  if(!account)return {waiting,account,changed:false};
  const rows=(waiting||[]).map(item=>({...item})),notices=Array.isArray(account.stockNotices)?account.stockNotices.slice():[],productsById=new Map((products||[]).map(p=>[String(p.id),p]));
  let changed=false;
  for(const item of rows){
   const owns=Boolean(item.accountId&&String(item.accountId)===String(account.id))||(!item.accountId&&!item.channel&&item.email&&String(item.email).toLowerCase()===String(account.email||'').toLowerCase());
   if(!owns||item.notified)continue;
   const product=productsById.get(String(item.productId));
   if(!product||!Number.isFinite(Number(product.stockQuantity))||Number(product.stockQuantity)<=0)continue;
   if(!notices.some(n=>n.waitlistId===item.id))notices.push({waitlistId:item.id,productId:item.productId,title:product.title,createdAt:new Date().toISOString()});
   item.notified=true;item.notifiedAt=new Date().toISOString();changed=true;
  }
  return {waiting:rows,account:changed?{...account,stockNotices:notices}:account,changed};
 }
 function pendingContacts(waiting,products){
  const byId=new Map((products||[]).map(p=>[String(p.id),p]));
  return (waiting||[]).filter(item=>!item.notified&&['email','phone'].includes(item.channel)).map(item=>({...item,available:Number(byId.get(String(item.productId))?.stockQuantity||0)>0,title:byId.get(String(item.productId))?.title||item.productId}));
 }
 function markContacted(waiting,id){return (waiting||[]).map(item=>item.id===id?{...item,notified:true,notifiedAt:new Date().toISOString()}:item);}
 return {validContact,subscribe,restockForAccount,pendingContacts,markContacted};
});
