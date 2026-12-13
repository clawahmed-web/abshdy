/* Task 42: points reversal for full and partial returns (local-only preview). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_RETURN_POINTS=api})(typeof globalThis==='undefined'?null:globalThis,function(){
  'use strict';
  const integer=value=>Math.max(0,Math.floor(Number(value)||0));
  const eligible=item=>!/gift\s?card|بطاقة هدية/i.test(String(item?.type||''));
  const amount=(item,q)=>Math.max(0,Number(item?.price)||0)*q;
  function pointsForReturn(order,request,priorReversed=0){
    if(!order||!request||!order.pointsCredited)return 0;
    const credited=integer(order.earnedPoints),remaining=Math.max(0,credited-integer(priorReversed));
    if(!remaining)return 0;
    const lines=Array.isArray(order.items)?order.items:[];
    const entire=lines.reduce((sum,item)=>sum+(eligible(item)?amount(item,integer(item.quantity||1)):0),0);
    if(!entire)return 0;
    const selected=Array.isArray(request.returnItems)&&request.returnItems.length?request.returnItems:null;
    const returned=selected?selected.reduce((sum,part)=>{
      const original=lines[integer(part.index)];
      if(!original||!eligible(original)||String(original.id)!==String(part.id))return sum;
      return sum+amount(original,Math.min(integer(original.quantity||1),integer(part.quantity)));
    },0):entire;
    if(!returned)return 0;
    return Math.min(remaining,integer(Math.round(credited*Math.min(1,returned/entire))));
  }
  return Object.freeze({pointsForReturn});
});
