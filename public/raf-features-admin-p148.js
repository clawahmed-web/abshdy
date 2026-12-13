/* Admin card for 49/71/80/83/101. Saves only when the owner presses save. All off by default. */
(function(){
  'use strict';
  var anchor=document.getElementById('rafTextsCard')||document.getElementById('rafSeasonCard');if(!anchor||document.getElementById('rafFeaturesCard'))return;
  var c=document.createElement('section');c.id='rafFeaturesCard';c.className='admin-card';c.style.cssText='margin:1rem 0;padding:1rem;display:grid;gap:.5rem';
  c.innerHTML='<h2>ميزات إضافية (مقفولة افتراضيًا)</h2>'
   +'<fieldset><legend>تحدي القراءة الشهري (80)</legend><label><input type="checkbox" id="rfxCh"> تشغيل</label> <label>عدد الكتب <input type="number" min="0" id="rfxChB"></label> <label>النقاط <input type="number" min="0" id="rfxChP"></label><small>النقاط بتتمنح يدويًا بعد مراجعة الطلب.</small></fieldset>'
   +'<fieldset><legend>الاشتراك الشهري (83)</legend><label><input type="checkbox" id="rfxSub"> تشغيل</label><label>الباقات، كل باقة في سطر: الاسم | عدد الاستعارات | السعر <textarea id="rfxPlans" rows="3"></textarea></label><small>الطلب بيوصل صندوق الطلبات. مفيش خصم أو تحصيل تلقائي.</small></fieldset>'
   +'<fieldset><legend>فصال على السلة كلها (49)</legend><label><input type="checkbox" id="rfxCb"> تشغيل</label><small>العرض بيوصل صندوق الطلبات. مفيش كود خصم ولا تغيير في الدفع.</small></fieldset>'
   +'<fieldset><legend>تأكيد الدفع عند الاستلام برسالة (71)</legend><label><input type="checkbox" id="rfxCod"> تشغيل</label><label>نص الرسالة <input id="rfxCodT" maxlength="300"></label><label>مزوّد الرسائل <input id="rfxCodP" maxlength="60"></label><small>محفوظ فقط. الإرسال الفعلي يحتاج مزوّد رسائل وربط بطلبات COD.</small></fieldset>'
   +'<fieldset><legend>تقرير أسبوعي (101)</legend><label><input type="checkbox" id="rfxRep"> تشغيل</label><label>مجلد Drive <input id="rfxRepF" maxlength="200"></label> <button type="button" id="rfxRepNow">اعرض تقرير الآن (للطباعة PDF)</button><small>الرفع الأسبوعي التلقائي على Drive يحتاج ربط حساب Google ومهمة مجدولة.</small></fieldset>'
   +'<div><button type="button" id="rfxSave" class="apply-color">حفظ</button> <output id="rfxOut" role="status"></output></div>';
  anchor.insertAdjacentElement('afterend',c);
  var $=function(i){return document.getElementById(i)};
  function fill(f){
    $('rfxCh').checked=f.challenge.enabled;$('rfxChB').value=f.challenge.books;$('rfxChP').value=f.challenge.points;
    $('rfxSub').checked=f.subscription.enabled;$('rfxPlans').value=f.subscription.plans.map(function(p){return p.name+' | '+p.borrows+' | '+p.price}).join('\n');
    $('rfxCb').checked=f.cartBargain.enabled;
    var cod=f.cod||{},rp=f.weeklyReport||{};$('rfxCod').checked=!!cod.enabled;$('rfxCodT').value=cod.template||'';$('rfxCodP').value=cod.provider||'';
    $('rfxRep').checked=!!rp.enabled;$('rfxRepF').value=rp.driveFolder||'';
  }
  fetch('/api/b/features').then(function(r){return r.json()}).then(function(d){if(d&&d.features)fill(d.features)}).catch(function(){});
  $('rfxSave').addEventListener('click',function(){
    var o=$('rfxOut');o.textContent='جاري الحفظ...';
    var plans=$('rfxPlans').value.split('\n').map(function(l){var p=l.split('|');return{name:(p[0]||'').trim(),borrows:Number((p[1]||'').trim())||0,price:Number((p[2]||'').trim())||0}}).filter(function(p){return p.name});
    var body={challenge:{enabled:$('rfxCh').checked,books:Number($('rfxChB').value)||0,points:Number($('rfxChP').value)||0},subscription:{enabled:$('rfxSub').checked,plans:plans},cartBargain:{enabled:$('rfxCb').checked},cod:{enabled:$('rfxCod').checked,template:$('rfxCodT').value,provider:$('rfxCodP').value},weeklyReport:{enabled:$('rfxRep').checked,driveFolder:$('rfxRepF').value}};
    fetch('/api/b/features',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json().then(function(d){return[r.status,d]})})
     .then(function(x){if(x[1]&&x[1].ok){fill(x[1].features);o.textContent='اتحفظ.'}else o.textContent=x[0]===401?'لازم تسجل دخول المالك.':'ما اتحفظش.'}).catch(function(){o.textContent='ما اتحفظش.'});
  });
  $('rfxRepNow').addEventListener('click',function(){
    fetch('/api/b/stats').then(function(r){return r.json()}).then(function(s){
      if(!s.ok){$('rfxOut').textContent='لازم تسجل دخول المالك.';return}
      var w=window.open('','_blank');if(!w)return;var d=w.document;d.open();
      var rows=(s.byStatus||[]).map(function(x){return '<tr><td>'+String(x.status).replace(/[<>&]/g,'')+'</td><td>'+Number(x.n)+'</td></tr>'}).join('');
      var low=(s.lowStock||[]).map(function(x){return '<tr><td>'+String(x.title).replace(/[<>&]/g,'')+'</td><td>'+Number(x.stock)+'</td></tr>'}).join('');
      d.write('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>تقرير على الرف</title><style>body{font-family:system-ui,Tahoma;padding:2rem}table{border-collapse:collapse;margin:1rem 0}td,th{border:1px solid #999;padding:.3rem .8rem}</style><h1>تقرير على الرف</h1><p>'+new Date().toLocaleDateString('ar-EG')+'</p><p>الطلبات: '+Number(s.orders)+' · طلبات النهارده: '+Number(s.ordersToday)+' · العملاء: '+Number(s.customers)+' · طلبات جديدة: '+Number(s.newRequests)+'</p><h2>الطلبات حسب الحالة</h2><table>'+rows+'</table><h2>مخزون قليل</h2><table>'+low+'</table>');
      d.close();
    }).catch(function(){$('rfxOut').textContent='ما اتحملش.'});
  });
})();
