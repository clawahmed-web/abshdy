/* Payment review in the LOCAL preview. This is not real bank verification. */
(function (root,factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.RAF_PAYMENT_REVIEW=api;
})(typeof globalThis!=='undefined'?globalThis:this,()=>{
  'use strict';
  const approved=new Set(['تم تأكيد الدفع بواسطة الإدارة','تم تأكيد الدفع']);
  const positiveStatuses=new Set(['تم التأكيد','جاري الشحن','تم التسليم','مكتمل']);
  const online=order=>String(order?.payment||'')!=='الدفع عند الاستلام';
  const verified=order=>!online(order)?false:Boolean(order?.paymentVerifiedAt||approved.has(order?.paymentStatus));
  const canApprove=order=>!online(order)||verified(order);
  const canReleaseDigital=order=>online(order)&&positiveStatuses.has(order?.status)&&verified(order)&&!order?.paymentRejectedAt;
  function decide(order,decision,actor,at,reason='') {
    if(!order||!online(order)||!order.paymentProof)throw Error('requires_online_proof');
    if(!['approve','reject'].includes(decision))throw Error('invalid_decision');
    if(decision==='reject'&&positiveStatuses.has(order.status))throw Error('cannot_reject_confirmed_order');
    const result={...order};
    const entry={action:decision,actor:String(actor||'الإدارة'),at:String(at||new Date().toISOString()),reason:String(reason||'').slice(0,500)};
    result.paymentReviewHistory=[...(Array.isArray(order.paymentReviewHistory)?order.paymentReviewHistory:[]),entry].slice(-100);
    if(decision==='approve') {
      result.paymentStatus='تم تأكيد الدفع بواسطة الإدارة';result.paymentVerifiedAt=entry.at;result.paymentReviewedBy=entry.actor;
      delete result.paymentRejectedAt;
    } else {
      result.paymentStatus='تم رفض الإيصال — أعد الرفع';result.paymentRejectedAt=entry.at;
      delete result.paymentVerifiedAt;delete result.paymentReviewedBy;
    }
    return result;
  }
  function resubmit(order,proof,name,at) {
    if(!online(order)||!String(order.paymentStatus||'').startsWith('تم رفض الإيصال'))throw Error('resubmission_not_available');
    if(!String(proof||'').startsWith('media:'))throw Error('missing_proof');
    const date=String(at||new Date().toISOString());
    return {...order,paymentProof:proof,paymentProofName:String(name||'إيصال بديل').slice(0,200),paymentStatus:'بانتظار مراجعة إيصال الدفع',paymentResubmittedAt:date,paymentReviewHistory:[...(Array.isArray(order.paymentReviewHistory)?order.paymentReviewHistory:[]),{action:'resubmit',actor:'العميل',at:date,reason:'إيصال بديل'}].slice(-100),paymentRejectedAt:null,paymentVerifiedAt:null,paymentReviewedBy:null};
  }
  return {online,verified,canApprove,canReleaseDigital,decide,resubmit};
});
