/* Task 74: reusable local-date/minute window validation; no network calls. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_OFFER_TIME=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  function validate({startAt='',endAt='',unlimitedDuration=false}={}){
    const re=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
    const valid=raw=>!raw||(re.test(raw)&&Number.isFinite(new Date(raw).getTime()));
    if(!valid(startAt)||!valid(endAt))return {ok:false,reason:'تاريخ العرض يجب أن يشمل الساعة والدقيقة'};
    if(!unlimitedDuration&&startAt&&endAt&&endAt<=startAt)return {ok:false,reason:'نهاية العرض يجب أن تكون بعد البداية'};
    return {ok:true};
  }
  function state(offer,now=new Date()){
    if(offer.active===false)return 'disabled';
    const time=now instanceof Date?now:new Date(now);
    if(offer.startAt&&new Date(offer.startAt)>time)return 'scheduled';
    if(!offer.unlimitedDuration&&offer.endAt&&new Date(offer.endAt)<time)return 'expired';
    return 'active';
  }
  function remaining(offer,now=new Date()){
    const time=now instanceof Date?now:new Date(now),endpoint=offer.unlimitedDuration?'':String(offer.endAt||'');
    if(!endpoint)return offer.unlimitedDuration?'غير محدود':'لم تُحدد نهاية';
    const delta=new Date(endpoint).getTime()-time.getTime();
    if(!Number.isFinite(delta))return 'تاريخ غير صالح';
    if(delta<=0)return 'انتهت المدة';
    const minutes=Math.ceil(delta/60000),days=Math.floor(minutes/1440),hours=Math.floor((minutes%1440)/60),mins=minutes%60;
    return (days?days+' يوم ':'')+hours+' ساعة '+mins+' دقيقة';
  }
  function label(offer,now=new Date()){
    if(offer.financiallyEnabled!==true)return 'مسودة غير مفعلة ماليًا';
    return ({active:'ساري',scheduled:'مجدول',expired:'منتهٍ',disabled:'متوقف'})[state(offer,now)]||'غير معروف';
  }
  return {validate,state,remaining,label};
});
