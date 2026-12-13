/* Book pricing: regular price plus optional lower sale price, with readable preview. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_BOOK_PRICES=api})(typeof globalThis==='undefined'?null:globalThis,function(){
  'use strict';
  function priceInput(baseRaw,saleRaw){
    const base=Number(baseRaw),raw=String(saleRaw??'').trim(),sale=raw===''?null:Number(raw);
    if(!Number.isFinite(base)||base<0)return {valid:false,error:'السعر الأساسي غير صحيح'};
    if(sale!==null&&(!Number.isFinite(sale)||sale<0||sale>=base))return {valid:false,error:'السعر بعد العرض لازم يكون أقل من السعر الأساسي'};
    return {valid:true,price:sale===null?base:sale,oldPrice:sale===null?0:base,discounted:sale!==null};
  }
  function read(product){const price=Math.max(0,Number(product?.price)||0),old=Math.max(0,Number(product?.oldPrice)||0);return {base:old>price?old:price,sale:old>price?price:null};}
  function preview(baseInput,saleInput,host){if(!host||!baseInput||!saleInput)return;const result=priceInput(baseInput.value,saleInput.value);host.replaceChildren();if(!result.valid){host.textContent=result.error;host.dataset.invalid='1';return}delete host.dataset.invalid;const span=document.createElement('strong');span.textContent='السعر الظاهر: '+result.price.toLocaleString('ar-EG')+' ج.م';host.append(span);if(result.discounted){const old=document.createElement('del');old.textContent=result.oldPrice.toLocaleString('ar-EG')+' ج.م';host.append(' ',old)}}
  return Object.freeze({priceInput,read,preview});
});
