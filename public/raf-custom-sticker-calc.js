(function(root){'use strict';
 const FIRST_CM=4,LAST_CM=15,STARTING_PRICE=10;
 const finite=v=>typeof v==='number'&&Number.isFinite(v)?v:(typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v))?Number(v):0);
 function parseSquare(label){const m=String(label||'').replace(/,/g,'.').match(/^\s*(\d+(?:\.\d+)?)\s*[×xX*]\s*(\d+(?:\.\d+)?)\s*(?:سم|cm)?\s*$/i);
   if(!m||Number(m[1])!==Number(m[2])||!Number.isInteger(Number(m[1]))||Number(m[1])<FIRST_CM||Number(m[1])>LAST_CM)return null;return Number(m[1]);}
 function defaultSizes(){return Array.from({length:LAST_CM-FIRST_CM+1},(_,i)=>{const cm=FIRST_CM+i;return {id:'square-'+cm,label:cm+' × '+cm+' سم',widthCm:cm,heightCm:cm,unitPrice:STARTING_PRICE};});}
 function defaultSettings(){return {sizeProfile:'square-4-15',sizes:defaultSizes(),designGroupSize:1,designGroupPrice:15,partialMode:'round-up'};}
 function normalizeSettings(raw){const c=raw&&typeof raw==='object'?raw:{},legacy=c.sizeProfile!=='square-4-15';
   const found=new Map();if(!legacy&&Array.isArray(c.sizes))for(const item of c.sizes){const cm=parseSquare(item?.label);if(cm&&!found.has(cm)&&Number.isFinite(Number(item.unitPrice))&&Number(item.unitPrice)>=0&&Number(item.unitPrice)<=1000000)found.set(cm,Number(item.unitPrice));}
   const sizes=defaultSizes().map(row=>({...row,unitPrice:found.has(row.widthCm)?found.get(row.widthCm):STARTING_PRICE}));
   return {sizeProfile:'square-4-15',sizes,designGroupSize:Math.max(1,Math.min(1000,Math.floor(finite(c.designGroupSize)||1))),designGroupPrice:Math.max(0,Math.min(1000000,c.designGroupPrice==null?15:finite(c.designGroupPrice))),partialMode:c.partialMode==='proportional'?'proportional':'round-up'};
 }
 function quote(config,quantities,designCount){const c=normalizeSettings(config),q=quantities||{};
   const rows=c.sizes.map(row=>({...row,quantity:Math.max(0,Math.min(10000,Math.floor(finite(q[row.id]))))})).filter(row=>row.quantity>0);
   const count=Math.max(0,Math.min(1000,Math.floor(finite(designCount))));const stickerSubtotal=rows.reduce((sum,row)=>sum+row.unitPrice*row.quantity,0);
   const fee=count===0?0:(c.partialMode==='proportional'?count/c.designGroupSize:Math.ceil(count/c.designGroupSize))*c.designGroupPrice;
   return {rows,totalPieces:rows.reduce((sum,row)=>sum+row.quantity,0),designCount:count,stickerSubtotal:Math.round(stickerSubtotal*100)/100,designFee:Math.round(fee*100)/100,total:Math.round((stickerSubtotal+fee)*100)/100};
 }
 function validateOrder(config,order){const c=normalizeSettings(config);
   if(!order||!Number.isSafeInteger(order.totalPieces)||order.totalPieces<1)return {ok:false,reason:'اختر قطعة واحدة على الأقل من المقاسات المتاحة.'};
   if(!Number.isSafeInteger(order.designCount)||order.designCount<1)return {ok:false,reason:'حدد عدد التصميمات المختلفة المطلوبة.'};
   if(!Array.isArray(order.rows)||order.rows.some(row=>!c.sizes.some(s=>s.id===row.id&&s.unitPrice===row.unitPrice&&s.widthCm===row.widthCm)))return {ok:false,reason:'تغير أحد مقاسات الاستيكر أو أسعاره؛ راجع التكلفة وحاول مرة أخرى.'};
   return {ok:true};
 }
 root.RAF_CUSTOM_STICKER={defaultSettings,normalizeSettings,quote,validateOrder,parseSquare,defaultSizes};
 if(typeof module==='object'&&module.exports)module.exports=root.RAF_CUSTOM_STICKER;
})(typeof window!=='undefined'?window:globalThis);
