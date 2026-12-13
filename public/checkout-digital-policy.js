/* Task 54/55: real mixed paper + digital checkout policy. Local prototype only. */
(function(root, build){
  const api=build();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.RAF_CHECKOUT_DIGITAL=api;
})(typeof globalThis==='undefined'?null:globalThis,function(){
  'use strict';
  const digitalTypes=new Set(['pdf','صوتي','كتاب صوتي','audiobook','audio','library card']);
  const isDigital=type=>digitalTypes.has(String(type||'').toLocaleLowerCase('en-US').trim());
  function describeCart(products){
    const rows=Array.isArray(products)?products.filter(Boolean):[];
    const digital=rows.filter(row=>isDigital(row.type));
    const physical=rows.filter(row=>!isDigital(row.type));
    return {
      digital,physical,containsDigital:digital.length>0,
      digitalOnly:digital.length>0&&physical.length===0,
      mixed:digital.length>0&&physical.length>0,
      requiresEmail:digital.length>0,
      allowsCashOnDelivery:digital.length===0
    };
  }
  return Object.freeze({isDigital,describeCart});
});
