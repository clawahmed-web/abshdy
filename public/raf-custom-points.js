/* Client-side policy prototype: custom items earn points but cannot be bought with points. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_CUSTOM_POINTS=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 function isCustom(product){const kind=String(product?.type||'')+' '+String(product?.category||'');return Boolean(product?.giftCardDetails?.customRequest||product?.customRequest||product?.isCustomized||product?.customDesign||product?.customization||product?.orderKind==='custom'||/custom|مخصص|مخصصة/i.test(kind)||product?.cartOnly&&product?.giftCardDetails)}
 function eligiblePrice(rows,lookup,price){return rows.reduce((sum,row)=>{const product=lookup(row.id);return sum+(isCustom(product)?0:Math.max(0,Number(price(product))||0)*Math.max(0,Number(row.quantity)||0))},0)}
 return Object.freeze({isCustom,eligiblePrice});
});