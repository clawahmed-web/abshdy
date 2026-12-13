/* 195: bundle pricing, configurable and empty by default.
   No price, discount or bundle name is invented here: with no rules configured the API
   returns null and nothing is shown. Rules come from the library settings (admin side). */
(function(){
  'use strict';
  var STORE='el3rab-v2-bundle-pricing';
  var rules=[];   /* [{id, title, minItems, maxItems, discountPercent, fixedPrice}] */
  function clean(list){
    if(!Array.isArray(list))return [];
    return list.filter(function(r){
      if(!r||typeof r!=='object')return false;
      var okCount=(typeof r.minItems==='number'&&r.minItems>0)||(typeof r.maxItems==='number'&&r.maxItems>0);
      var okValue=(typeof r.discountPercent==='number'&&r.discountPercent>0)||(typeof r.fixedPrice==='number'&&r.fixedPrice>0);
      return okCount&&okValue;
    }).map(function(r){
      return {id:String(r.id||('rule-'+Math.random().toString(36).slice(2,7))),title:String(r.title||''),
        minItems:Number(r.minItems)||0,maxItems:Number(r.maxItems)||0,
        discountPercent:Number(r.discountPercent)||0,fixedPrice:Number(r.fixedPrice)||0};
    });
  }
  function load(){
    try{rules=clean(JSON.parse(localStorage.getItem(STORE)||'[]'))}catch(_){rules=[]}
    return rules;
  }
  function matching(count){
    return rules.filter(function(r){
      if(r.minItems&&count<r.minItems)return false;
      if(r.maxItems&&count>r.maxItems)return false;
      return true;
    }).sort(function(a,b){
      var av=a.discountPercent||0, bv=b.discountPercent||0;
      if(av!==bv)return bv-av;
      return (b.minItems||0)-(a.minItems||0);
    })[0]||null;
  }
  function quote(items){
    var list=Array.isArray(items)?items:[];
    var count=list.reduce(function(n,r){return n+(Number(r&&r.quantity)||0)},0);
    var subtotal=list.reduce(function(s,r){return s+(Number(r&&r.price)||0)*(Number(r&&r.quantity)||0)},0);
    var rule=matching(count);
    if(!rule)return {ok:true,configured:false,count:count,subtotal:subtotal,total:subtotal,saving:0,rule:null};
    var total=rule.fixedPrice>0?rule.fixedPrice:subtotal-(subtotal*(rule.discountPercent/100));
    total=Math.max(0,Math.round(total*100)/100);
    return {ok:true,configured:true,count:count,subtotal:subtotal,total:total,saving:Math.round((subtotal-total)*100)/100,rule:rule};
  }
  window.RAF_BUNDLE_PRICING={
    load:load,
    list:function(){return rules.slice()},
    set:function(list){rules=clean(list);try{localStorage.setItem(STORE,JSON.stringify(rules))}catch(_){}return rules.slice()},
    quote:quote
  };
  load();
})();
