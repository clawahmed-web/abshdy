/* P39 — consistent local phone normalization for registration and checkout. */
(function(root){'use strict';
  const normalize=value=>String(value??'').replace(/[٠-٩]/g,ch=>String(ch.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,ch=>String(ch.charCodeAt(0)-0x6f0)).replace(/[^0-9]/g,'');
  const isValidEgyptNational=value=>/^01[0-9]{9}$/.test(normalize(value));
  const isValidOptionalEgyptNational=value=>!normalize(value)||isValidEgyptNational(value);
  const international=value=>isValidEgyptNational(value)?'+20'+normalize(value).slice(1):'';
  root.RAF_EG_PHONE={normalize,isValidEgyptNational,isValidOptionalEgyptNational,international};
  if(typeof document==='undefined')return;
  const attach=()=>{
    ['#registerForm input[name="phone"]','#registerForm input[name="secondaryPhone"]','#checkoutPhone','#checkoutSecondaryPhone','#accountSecondaryPhone'].forEach(selector=>{
      const field=document.querySelector(selector);if(!field||field.dataset.rafPhoneBound)return;
      field.dataset.rafPhoneBound='1';field.addEventListener('input',()=>{field.value=normalize(field.value).slice(0,11)});
    });
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach();
})(typeof window!=='undefined'?window:globalThis);
