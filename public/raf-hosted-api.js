/* Hosted operation transport. No local success fallback and no blind retries. */
(()=>{'use strict';
  class HostedError extends Error{constructor(code,status,detail){super(code);this.code=code;this.status=status;this.detail=detail}}
  async function request(path,{method='GET',body,timeout=20000}={}){
    if(!/^\/api\//.test(path)||path.startsWith('//'))throw new HostedError('invalid_path',0);
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
    try{
      const response=await fetch(path,{method,credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{accept:'application/json',...(body===undefined?{}:{'content-type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})});
      let data;try{data=await response.json()}catch{throw new HostedError('invalid_response',response.status)}
      if(!response.ok||data?.ok===false)throw new HostedError(data?.error||'request_failed',response.status,data);
      return data;
    }catch(error){if(error instanceof HostedError)throw error;throw new HostedError(error?.name==='AbortError'?'outcome_unknown':'network_error',0)}finally{clearTimeout(timer)}
  }
  function key(){return crypto.randomUUID()}
  function intentKey(intent){
    const text=JSON.stringify(intent),slot='raf-hosted-checkout-pending-v1';
    let saved;try{saved=JSON.parse(sessionStorage.getItem(slot)||'null')}catch{}
    if(saved?.intent===text&&typeof saved.key==='string')return saved.key;
    const id=key();sessionStorage.setItem(slot,JSON.stringify({intent:text,key:id}));return id;
  }
  function clearIntentKey(){sessionStorage.removeItem('raf-hosted-checkout-pending-v1')}
  const messages={
    rental_docs_required:'ارفع صورة بطاقة المستعير وصورة بطاقة الضامن قبل تأكيد الطلب.',
    rental_doc_unavailable:'صورة البطاقة مش متاحة للربط بالطلب؛ ارفعها تاني.',
    rental_doc_too_large:'صورة البطاقة أكبر من 10 ميجابايت.',
    rental_doc_type:'الصورة لازم تكون PNG أو JPEG أو WebP.',settings_fields:'راجع قيم الإعدادات. لم يؤكد الخادم الحفظ.',settings_conflict:'الإعدادات تغيرت على جهاز آخر. حدّث الصفحة وراجعها قبل إعادة الحفظ.',staff_conflict:'حسابات الموظفين تغيرت على جهاز آخر. حدّث الصفحة قبل إعادة الحفظ.',staff_fields:'راجع الاسم واسم المستخدم وكلمة المرور والصلاحيات.',username_taken:'اسم المستخدم محجوز لموظف آخر.',staff_avatar_pending:'رفع صور الموظفين غير متاح بعد.',missing_private_receipt:'جهّز إيصالًا اصطناعيًا للاختبار قبل التأكيد.',receipt_too_large:'حجم إيصال الاختبار أكبر من512كيلوبايت.',receipt_unavailable:'الإيصال غير متاح لهذه الجلسة أو مستخدم في طلب آخر.',receipt_capacity:'وصل تخزين إيصالات الاختبار للحد المسموح.',receipt_rate_limit:'وصلت لحد رفع إيصالات الاختبار لهذه الساعة.',unsupported_receipt:'استخدم صورة إيصال اختبار صحيحة PNG أو JPEG أو WebP.',catalog_conflict:'الكتالوج اتغير من جهاز آخر. حدّث الصفحة قبل إعادة التعديل؛ لم نحفظ نسخة قديمة.',stock_conflict:'المخزون تغير بسبب طلب أو تعديل آخر. حدّث الصفحة وراجع الكمية.',local_media_not_shared:'المنتج يحتوي ملفًا محليًا غير مشترك. رفع الملفات إلى الخادم في باتش منفصل.',private_media_pending:'تسليم الملفات الرقمية الخاصة لم يُربط بعد؛ لم يُحفظ هذا التغيير.',stock_mode_has_orders:'هناك طلبات نشطة لهذا المنتج؛ لا يمكن تغيير وضع المخزون الآن.',bad_stock:'المخزون يجب أن يكون عددًا صحيحًا غير سالب.',auth_invalid:'الجلسة انتهت أو لم تعد صالحة. سجّل الخروج ثم ادخل مرة أخرى.',bad_quantity:'الكمية يجب أن تكون عددًا صحيحًا بين1و99.',idempotency_mismatch:'تغيرت تفاصيل السلة أثناء الإرسال. راجعها قبل إنشاء طلب جديد.',staff_cannot_checkout:'أنت في حساب المالك أو الموظف. سجّل الخروج للتجربة كزائر أو ادخل بحساب عميل.',test_payment_not_allowed:'محاكي البطاقة يعمل داخل غرفةTEST فقط؛ لا يسجل دفعًا في طلبات الموقع.',unknown_product:'هذا المنتج غير مسجل في كتالوج الخادم بعد. لم يُسجل الطلب.',outcome_unknown:'لم يصل تأكيد الخادم. احتفظنا بالسلة؛ أعد المحاولة بنفس الطلب للتحقق دون تكراره.',network_error:'تعذر الاتصال بالخادم. السلة لم تُمسح ولم نعلن نجاح الطلب.',auth_required:'سجّل الدخول لإكمال هذه العملية.',insufficient_stock:'الكمية لم تعد متاحة. راجع السلة.',points_insufficient:'رصيد النقاط تغير. راجع الإجمالي.',commerce_changed:'السعر أو العرض تغير أثناء العملية. راجع الإجمالي وأعد المحاولة.',total_mismatch:'إجمالي الخادم يختلف عن المعروض. راجع السعر قبل التأكيد.',unverifiable_discount:'هذا الخصم لم يُربط بسجل الخادم بعد؛ لم نسجّل الطلب.',forbidden:'هذا الحساب لا يملك صلاحية هذه العملية.'};
  window.RAF_HOSTED_API={request,intentKey,clearIntentKey,HostedError,message:error=>messages[error?.code]||'لم يؤكد الخادم العملية. راجع البيانات وحاول مرة أخرى.'};
})();
