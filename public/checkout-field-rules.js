(function(){
  'use strict';
  const TYPES=[['paper','نسخة ورقية'],['digital','PDF / صوتي'],['rental','استعارة'],['mixed','طلب مختلط']];
  const FIELDS=[['checkoutName','الاسم'],['checkoutPhone','رقم الهاتف'],['checkoutEmail','البريد الإلكتروني'],['checkoutGovernorate','المحافظة'],['checkoutCity','المدينة'],['checkoutArea','المنطقة'],['checkoutStreet','الشارع'],['checkoutBuilding','المبنى'],['checkoutFloor','الدور'],['checkoutApartment','الشقة'],['checkoutLandmark','علامة مميزة']];
  const VALID=['required','optional','hidden'];
  const LOCKED=new Set(['checkoutName','checkoutPhone']);
  function policy(rule,type,field){
    if(LOCKED.has(field)||((type==='digital'||type==='mixed')&&field==='checkoutEmail'))return 'required';
    const value=rule&&rule[type]&&rule[type][field];return VALID.includes(value)?value:'';
  }
  function apply(root,rules,type,deliveryDisabled){
    if(!root)return;
    for(const [id] of FIELDS){const input=root.getElementById(id);if(!input)continue;
      const label=input.closest('label'),value=policy(rules,type,id);
      const conditional=id.startsWith('checkout')&&['checkoutGovernorate','checkoutCity','checkoutArea','checkoutStreet','checkoutBuilding','checkoutFloor','checkoutApartment','checkoutLandmark'].includes(id);
      if(!label)continue;
      const defaultDisabled=conditional&&(deliveryDisabled===true||(!!deliveryDisabled?.metro&&id!=='checkoutGovernorate'));
      label.hidden=value==='hidden'||defaultDisabled;
      input.disabled=value==='hidden'||defaultDisabled;
      if(value==='required')input.required=!defaultDisabled;
      if(value==='optional'||value==='hidden')input.required=false;
    }
  }
  window.RAF_CHECKOUT_FIELDS={TYPES,FIELDS,VALID,policy,apply};
})();
