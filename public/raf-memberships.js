/* Patch 93 — Library subscription plans. LOCAL preview only, not a payments backend. */
(()=>{'use strict';
  const PLAN_KEY='el3rab-v2-membership-plans',REQUEST_KEY='el3rab-v2-service-requests',ACTIVE_KEY='el3rab-v2-active-subscriptions',SESSION_KEY='el3rab-v2-customer-session',NOTICE_KEY='el3rab-v2-membership-notices';
  const read=(key,otherwise)=>{try{const value=JSON.parse(localStorage.getItem(key)||'null');return value===null?otherwise:value}catch(_){return otherwise}};
  const items=key=>{const value=read(key,[]);return Array.isArray(value)?value:[]};
  const save=(key,value)=>{const json=JSON.stringify(value);localStorage.setItem(key,json);if(localStorage.getItem(key)!==json)throw Error('Storage did not confirm save');window.dispatchEvent(new CustomEvent('raf:membership-update'))};
  const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const english=()=>String(document.documentElement.lang||'ar').startsWith('en');
  const money=n=>Number(n||0).toLocaleString('en-US')+' ج.م';
  const customerId=()=>localStorage.getItem(SESSION_KEY)||'';
  const findPlan=id=>items(PLAN_KEY).find(row=>row.id===id);
  const status=()=>document.getElementById('rafMembershipClientStatus');
  // Card code identifies the library card; a paid plan is checked by account and verified active-plan ledger.
  const cardFromCode=(code,accountId)=>window.RAF_LIBRARY_PROGRAM?.verifyForAccount(String(code||'').trim(),accountId)||null;
  const activePlansFor=(accountId)=>items(ACTIVE_KEY).filter(row=>row.accountId===accountId&&row.status==='active'&&Date.parse(row.expiresAt)>Date.now());
  function notify(accountId,message){const rows=items(NOTICE_KEY);rows.push({id:'membership-notice-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),accountId,message,at:new Date().toISOString(),read:false});save(NOTICE_KEY,rows.slice(-1000))}
  function plansUI(){
    const host=document.getElementById('rafMembershipGrid'),section=document.getElementById('memberships');if(!host||!section)return;
    const activePlans=items(PLAN_KEY).slice().sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0)).filter(row=>row.enabled&&row.nameAr&&Number.isFinite(Number(row.price))&&Number(row.price)>=0);
    section.hidden=false;const account=customerId(),current=items(ACTIVE_KEY).filter(row=>row.accountId===account&&Date.parse(row.expiresAt)>Date.now());
    const card=account&&window.RAF_LIBRARY_PROGRAM?.cardFor(account);
    const pending=items(REQUEST_KEY).filter(row=>row.serviceKey==='membership-plan'&&row.accountId===account&&!['مرفوض','ملغي'].includes(row.status)&&row.approvalStatus!=='active');
    host.innerHTML=activePlans.length?'<div class="raf-membership-table-wrap"><table class="raf-membership-table"><caption>باقات المكتبة · الأسعار والمميزات من الإدارة</caption><thead><tr><th>الباقة</th><th>السعر / المدة</th><th>المميزات</th><th>طلب الاشتراك</th></tr></thead><tbody>'+activePlans.map(row=>'<tr><th scope="row">'+safe(english()?row.nameEn||row.nameAr:row.nameAr)+'</th><td>'+(row.test?'TEST · بلا دفع':money(row.price)+' / '+Number(row.months)+' شهر')+'</td><td><ul>'+String(english()?row.featuresEn||row.featuresAr:row.featuresAr||'').split(/\n+/).filter(Boolean).map(x=>'<li>'+safe(x)+'</li>').join('')+'</ul></td><td><label class="raf-plan-code-entry">كود كارت المكتبة<input data-raf-membership-card-input="'+safe(row.id)+'" maxlength="64" autocomplete="off" placeholder="CODE-00001" value="'+safe(card&&window.RAF_LIBRARY_PROGRAM?.isValid(card)?card.code:'')+'"></label><button type="button" data-raf-membership-request="'+safe(row.id)+'">طلب الاشتراك</button></td></tr>').join('')+'</tbody></table></div>':'<p>لا توجد باقات منشورة بعد. يحدد المالك الأسعار والمميزات من الإدارة.</p>';
    const summary=document.getElementById('rafMembershipClientStatus');if(summary){
      const activeText=current.map(row=>'<p>اشتراك نشط: '+safe(row.planName)+' — حتى '+safe(row.expiresAt.slice(0,10))+'</p>').join('');
      const pendingText=pending.map(row=>'<div class="raf-membership-pending"><strong>'+safe(row.details?.planName||'اشتراك')+'</strong> · '+safe(row.status||'جديد')+(row.approvalStatus==='approved'&&!row.details?.proofSource?'<label>أرفق إيصال الدفع بعد موافقة الإدارة<input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" data-raf-membership-proof="'+safe(row.id)+'"></label>':'')+'</div>').join('');
      summary.innerHTML=activeText+pendingText;
    }
  }
  function adminPlans(){const host=document.getElementById('rafMembershipPlanList');if(!host)return;const plans=items(PLAN_KEY);
    host.innerHTML=plans.length?plans.map(row=>'<article class="raf-membership-admin-row"><strong>'+safe(row.nameAr)+'</strong> · '+(row.test?'TEST · بلا دفع':money(row.price))+' · '+Number(row.months)+' شهر · '+(row.enabled?'منشورة':'مخفية')+'<div><button type="button" data-raf-plan-edit="'+safe(row.id)+'">تعديل</button><button type="button" data-raf-plan-remove="'+safe(row.id)+'">حذف</button></div></article>').join(''):'<p>لا توجد باقات حتى الآن. أضف أول باقة بالسعر والمميزات التي تختارها.</p>';
  }
  function adminRequests(){const host=document.getElementById('rafMembershipRequests');if(!host)return;
    const requests=items(REQUEST_KEY).filter(row=>row.serviceKey==='membership-plan').slice(-80).reverse();
    host.innerHTML=requests.length?requests.map(row=>'<article class="raf-membership-admin-row"><strong>'+safe(row.details?.planName||'اشتراك')+'</strong> · '+safe(row.accountUsername||row.accountId||'عميل')+' · '+safe(row.status||'جديد')+'<small>الطلب '+safe(row.id)+'</small><div>'+(row.approvalStatus==='pending'?'<button type="button" data-raf-membership-approve="'+safe(row.id)+'">الموافقة على الطلب</button><button type="button" data-raf-membership-reject="'+safe(row.id)+'">رفض</button>':'')+(row.approvalStatus==='approved'&&row.details?.proofSource?'<button type="button" data-raf-membership-payment="'+safe(row.id)+'">مراجعة وتأكيد الإيصال يدويًا (معاينة محلية)</button>':'')+'</div></article>').join(''):'<p>لا توجد طلبات اشتراك.</p>';
  }
  function adminFeedback(message,error=false){const node=document.getElementById('rafMembershipAdminStatus');if(node){node.textContent=message;node.dataset.error=String(error)}}
  function render(){plansUI();adminPlans();adminRequests();window.dispatchEvent(new CustomEvent('raf:plan-cards-update'))}
  function submitPlan(event){event.preventDefault();const form=event.target,values=new FormData(form),nameAr=String(values.get('nameAr')||'').trim(),nameEn=String(values.get('nameEn')||'').trim(),price=Number(values.get('price')),months=Number(values.get('months'));
    if(!nameAr||!Number.isFinite(price)||price<0||!Number.isInteger(months)||months<1||months>120){adminFeedback('اكتب اسم الباقة وسعرًا صالحًا ومدة بين 1 و120 شهرًا.',true);return}
    const entries=items(PLAN_KEY),id=String(values.get('id')||'')||'plan-'+Date.now()+'-'+Math.random().toString(36).slice(2,6);
    const tierFields=['gamesDailyPointCap','gamesDailyPlayLimit','gamesPerGameDailyLimit','rentalDepositDiscountPercent'];
    const limits={};for(const field of tierFields){const raw=String(values.get(field)??'').trim();if(!raw){limits[field]=null;continue}const n=Number(raw),max=field==='rentalDepositDiscountPercent'?100:field==='gamesDailyPointCap'?5000:10000;if(!Number.isInteger(n)||n<0||n>max){adminFeedback('راجع حدود ألعاب الباقة؛ الأرقام لازم تكون صحيحة وغير سالبة.',true);return}limits[field]=n}
    const row={...limits,id,order:Number(values.get('order'))||0,test:entries.find(item=>item.id===id)?.test||false,nameAr:nameAr.slice(0,90),nameEn:nameEn.slice(0,90),price,months,featuresAr:String(values.get('featuresAr')||'').trim().slice(0,2000),featuresEn:String(values.get('featuresEn')||'').trim().slice(0,2000),enabled:values.has('enabled')};
    const index=entries.findIndex(item=>item.id===id);if(index>=0)entries[index]=row;else entries.push(row);
    try{save(PLAN_KEY,entries);form.reset();form.elements.id.value='';adminFeedback('تم حفظ الباقة: '+nameAr);render()}
    catch(_){adminFeedback('تعذر حفظ الباقة. راجع مساحة تخزين المتصفح.',true)}
  }
  function initAdmin(){const form=document.getElementById('rafMembershipAdminForm'),list=document.getElementById('rafMembershipPlanList'),requests=document.getElementById('rafMembershipRequests');if(!form)return;
    form.addEventListener('submit',submitPlan);
    document.getElementById('rafMembershipReset')?.addEventListener('click',()=>{form.reset();form.elements.id.value='';adminFeedback('تم إلغاء التعديل الحالي من غير حذف الباقة.')});
    list?.addEventListener('click',event=>{const edit=event.target.closest('[data-raf-plan-edit]'),remove=event.target.closest('[data-raf-plan-remove]');if(edit){const row=findPlan(edit.dataset.rafPlanEdit);if(!row)return;for(const key of ['id','nameAr','nameEn','price','months','order','featuresAr','featuresEn','gamesDailyPointCap','gamesDailyPlayLimit','gamesPerGameDailyLimit','rentalDepositDiscountPercent'])form.elements[key].value=row[key]??'';form.elements.enabled.checked=row.enabled;form.scrollIntoView({behavior:'smooth',block:'nearest'});adminFeedback('بتعدّل الباقة '+row.nameAr);return}
      if(remove){const entries=items(PLAN_KEY),next=entries.filter(row=>row.id!==remove.dataset.rafPlanRemove);if(next.length===entries.length)return;try{save(PLAN_KEY,next);adminFeedback('تم حذف الباقة من العرض؛ طلبات العملاء السابقة محفوظة.');render()}catch(_){adminFeedback('تعذر الحذف؛ لم تتغير البيانات.',true)}}});
    requests?.addEventListener('click',event=>{const action=event.target.closest('[data-raf-membership-approve],[data-raf-membership-reject],[data-raf-membership-payment]');if(!action)return;
      const id=action.dataset.rafMembershipApprove||action.dataset.rafMembershipReject||action.dataset.rafMembershipPayment,rows=items(REQUEST_KEY),request=rows.find(row=>row.id===id);
      if(!request)return;
      const kind=action.hasAttribute('data-raf-membership-approve')?'approve':action.hasAttribute('data-raf-membership-reject')?'reject':'payment';
      if(kind!=='reject'&&!cardFromCode(request.details?.libraryCardCode,request.accountId)){adminFeedback('الكارت غير ساري أو ليس مربوطًا بصاحب الطلب؛ لا يمكن اعتماد الباقة.',true);return}
      if(kind==='approve'&&request.approvalStatus==='pending'){request.approvalStatus='approved';request.status='تمت موافقة الإدارة — بانتظار إثبات الدفع';request.approvedAt=new Date().toISOString();}
      else if(kind==='reject'&&request.approvalStatus==='pending'){request.approvalStatus='rejected';request.status='مرفوض';}
      else if(kind==='payment'&&request.approvalStatus==='approved'&&request.details?.proofSource){
        const stamp=new Date(),until=new Date(stamp);until.setUTCMonth(until.getUTCMonth()+Math.max(1,Number(request.details.months)||1));
        request.approvalStatus='active';request.status='اشتراك مُفعّل (اعتماد يدوي في المعاينة المحلية)';request.paymentStatus='تمت مراجعة إثبات الدفع يدويًا';request.paymentReviewedAt=stamp.toISOString();
        const active=items(ACTIVE_KEY);if(!active.some(row=>row.sourceRequestId===id)){
          active.push({id:'membership-'+id,sourceRequestId:id,accountId:request.accountId,planId:request.details.planId,planName:request.details.planName,startedAt:stamp.toISOString(),expiresAt:until.toISOString(),status:'active'});
          try{save(ACTIVE_KEY,active)}catch(_){adminFeedback('تعذر تسجيل العضوية؛ لم يُعتمد الدفع.',true);return}
        }
      }else{adminFeedback('هذا الإجراء غير متاح في حالة الطلب الحالية.',true);return}
      try{save(REQUEST_KEY,rows);notify(request.accountId,'تحديث اشتراك '+request.details?.planName+': '+request.status);adminFeedback('تم تحديث الطلب وحفظ حالته في المعاينة المحلية.');render()}
      catch(_){adminFeedback('تعذر حفظ حالة الطلب. تحقق من التخزين.',true)}
    });
    render();
  }
  async function clientChange(event){const apply=event.target.closest('[data-raf-membership-request]');const proof=event.target.closest('[data-raf-membership-proof]');
    if(apply){event.preventDefault();const plan=findPlan(apply.dataset.rafMembershipRequest),id=customerId();if(!plan||!plan.enabled)return;if(plan.test){if(status())status().textContent='هذه باقة TEST للعرض فقط، بدون تسجيل اشتراك أو دفع.';return;}
      if(!id){const auth=document.getElementById('authDialog');if(auth?.showModal)auth.showModal();if(status())status().textContent='سجل دخولك أولًا لطلب الباقة.';return}
      const accounts=items('el3rab-v2-customer-accounts'),account=accounts.find(row=>row.id===id&&!row.blocked);if(!account){if(status())status().textContent='حسابك غير متاح لهذا الطلب.';return}
      const cardInput=apply.closest('tr,.raf-membership-card')?.querySelector('[data-raf-membership-card-input]');
      const typedCode=String(cardInput?.value||'').trim().toUpperCase();
      const checkedCard=cardFromCode(typedCode,id);
      if(!checkedCard){if(status())status().textContent='أدخل كود كارت مكتبة ساري يخص حسابك قبل طلب الباقة.';cardInput?.focus();return}
      const requests=items(REQUEST_KEY);if(requests.some(row=>row.serviceKey==='membership-plan'&&row.accountId===id&&row.details?.planId===plan.id&&['pending','approved'].includes(row.approvalStatus))){if(status())status().textContent='عندك طلب سابق للباقة دي؛ تابعه قبل طلب جديد.';return}
      const request={id:'membership-request-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),serviceKey:'membership-plan',type:'طلب اشتراك مكتبة',accountId:id,accountUsername:account.username||'',name:account.displayName||account.username||'',createdAt:new Date().toISOString(),status:'بانتظار موافقة الإدارة',approvalStatus:'pending',paymentStatus:'لم يتم الدفع',details:{planId:plan.id,planName:plan.nameAr,price:plan.price,months:plan.months,features:plan.featuresAr,libraryCardId:checkedCard.id,libraryCardCode:checkedCard.code}};
      try{requests.push(request);save(REQUEST_KEY,requests);if(status())status().textContent='تم تسجيل طلب الاشتراك. لن يطلب منك الدفع قبل موافقة الإدارة.';render()}
      catch(_){if(status())status().textContent='تعذر حفظ الطلب محليًا.'}
    }
    if(proof){const file=proof.files?.[0],id=customerId();if(!file)return;const requests=items(REQUEST_KEY),request=requests.find(row=>row.id===proof.dataset.rafMembershipProof&&row.accountId===id&&row.approvalStatus==='approved');if(!request)return;
      if(!['image/png','image/jpeg','image/webp','application/pdf'].includes(file.type)||file.size>8*1024*1024){if(status())status().textContent='ارفع إيصال PNG أو JPG أو WebP أو PDF حتى 8 ميجابايت.';return}
      if(!window.EL3RAB_MEDIA?.put){if(status())status().textContent='حفظ الإيصال غير متاح في هذا المتصفح.';return}
      const mediaId='membership-proof-'+request.id;
      try{await window.EL3RAB_MEDIA.put(mediaId,file);const stored=await window.EL3RAB_MEDIA.get(mediaId);if(!stored||stored.size!==file.size)throw Error('media was not saved');
        request.details.proofSource='media:'+mediaId;request.details.proofName=file.name;request.status='تم رفع إثبات الدفع — بانتظار مراجعة الإدارة';request.paymentStatus='بانتظار المراجعة';save(REQUEST_KEY,requests);if(status())status().textContent='تم حفظ الإيصال للمراجعة في هذه المعاينة المحلية؛ ليس تأكيدًا بوصول مبلغ فعلي.';render();}
      catch(_){if(status())status().textContent='تعذر حفظ الإيصال، ولم تتغير حالة الطلب.'}
    }
  }
  const init=()=>{initAdmin();document.getElementById('rafMembershipGrid')?.addEventListener('click',clientChange);document.getElementById('rafMembershipClientStatus')?.addEventListener('change',clientChange);
    window.addEventListener('raf:membership-update',render);window.addEventListener('storage',event=>{if([PLAN_KEY,REQUEST_KEY,ACTIVE_KEY,SESSION_KEY].includes(event.key))render()});document.addEventListener('el3rab-language-change',render);render()};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  // No paid tier = no rental deposit discount. Valid library card still keeps Punch rewards.
  const rentalBenefitFor=(accountId,code)=>{if(!cardFromCode(code,accountId))return{percent:0,plan:null};const active=activePlansFor(accountId).sort((a,b)=>Date.parse(b.startedAt||0)-Date.parse(a.startedAt||0));for(const subscription of active){const plan=findPlan(subscription.planId);if(!plan)continue;const raw=plan.rentalDepositDiscountPercent;const fallback=window.RAF_LIBRARY_PROGRAM?.settings().depositDiscountPercent??50;return{percent:raw===null||raw===undefined||raw===''?fallback:Math.max(0,Math.min(100,Number(raw)||0)),plan}}return{percent:0,plan:null}};
  window.RAF_MEMBERSHIPS={keys:{plans:PLAN_KEY,requests:REQUEST_KEY,active:ACTIVE_KEY},readPlans:()=>items(PLAN_KEY),rentalBenefitFor};
})();
