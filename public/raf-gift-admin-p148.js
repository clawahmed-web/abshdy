/* Admin card for gift extras (54,55,57,59,60,64). Everything is off until the owner switches it on.
   Nothing here sends a message. "Resend" only records the request and shows the link and QR to copy or print. */
(function(){
  'use strict';
  var panel=document.getElementById('loyaltyPanel');if(!panel||document.getElementById('rafGiftExtrasCard'))return;
  var card=document.createElement('section');card.id='rafGiftExtrasCard';card.className='admin-card';card.style.cssText='margin:1rem 0;padding:1rem';
  card.innerHTML='<h2>إضافات بطاقات الهدايا</h2><p>كلها مقفولة افتراضيًا. الموقع مش بيبعت رسايل؛ الرابط والـ QR بتنسخهم وتبعتهم بنفسك لحد ما يتحدد مزوّد رسائل.</p>'
   +'<div><label><input type="checkbox" id="rgxLink"> تفعيل رابط المستلم وتتبع الفتح (57/60)</label> <label><input type="checkbox" id="rgxVoice"> الرسالة الصوتية (55)</label> <label><input type="checkbox" id="rgxShared"> بطاقة مشتركة (64)</label> <label>مزوّد الرسائل <input id="rgxProv" maxlength="60" placeholder="فاضي = غير مفعّل"></label> <button type="button" id="rgxSaveSet">حفظ الإعدادات</button> <output id="rgxOut" role="status"></output></div>'
   +'<hr><label>البطاقة <select id="rgxCard"></select></label>'
   +'<label>موعد الإرسال المجدول (54) <input type="datetime-local" id="rgxSched"></label>'
   +'<label>رابط HTTPS للرسالة الصوتية (55) <input id="rgxVoiceUrl" maxlength="400"></label>'
   +'<label>المشاركون (64)، كل واحد في سطر بالشكل: الاسم | المبلغ <textarea id="rgxShare" rows="3"></textarea></label>'
   +'<button type="button" id="rgxSaveMeta">حفظ بيانات البطاقة</button> <button type="button" id="rgxResend">إعادة إرسال الكود (59)</button>'
   +'<div id="rgxLinkBox" style="margin:.6rem 0"></div><div id="rgxQueue"></div>';
  panel.insertBefore(card,panel.firstChild);
  var $=function(i){return document.getElementById(i)},data=null;
  function out(t){$('rgxOut').textContent=t}
  function api(body){return fetch('/api/b/gift/admin',{method:body?'POST':'GET',headers:{'content-type':'application/json'},body:body?JSON.stringify(body):undefined}).then(function(r){return r.json().then(function(d){d._s=r.status;return d})})}
  function row(code){return((data&&data.rows)||[]).filter(function(r){return r.code.toUpperCase()===String(code).toUpperCase()})[0]}
  function fillCard(){
    var r=row($('rgxCard').value)||{};$('rgxSched').value=r.scheduledAt||'';$('rgxVoiceUrl').value=r.voiceUrl||'';
    $('rgxShare').value=(r.shared||[]).map(function(s){return s.name+' | '+s.amount}).join('\n');
  }
  function queue(){
    var q=$('rgxQueue');q.textContent='';
    ((data&&data.rows)||[]).forEach(function(r){
      var p=document.createElement('p');
      p.textContent=r.code+' · '+(r.scheduledAt?('مجدول '+r.scheduledAt.replace('T',' ')+' (لم يُرسل)'):'غير مجدول')+' · فتحها '+r.openCount+' مرة'+(r.openedAt?(' · أول فتح '+r.openedAt.slice(0,16).replace('T',' ')):'')+(r.scannedAt?' · اتعمل لها مسح QR':'')+(r.resendCount?(' · طلبات إعادة '+r.resendCount):'');
      q.appendChild(p);
    });
  }
  function load(){
    api().then(function(d){
      if(!d.ok){out(d._s===401?'لازم تسجل دخول المالك.':'ما اتحملش.');return}
      data=d;$('rgxLink').checked=d.settings.linkEnabled;$('rgxVoice').checked=d.settings.voiceEnabled;$('rgxShared').checked=d.settings.sharedEnabled;$('rgxProv').value=d.settings.provider;
      var s=$('rgxCard');s.textContent='';d.cards.forEach(function(c){var o=document.createElement('option');o.value=c.code;o.textContent=c.code+' · '+(c.recipient||'')+' · '+c.balance;s.appendChild(o)});
      fillCard();queue();
    }).catch(function(){out('ما اتحملش.')});
  }
  $('rgxCard').addEventListener('change',fillCard);
  $('rgxSaveSet').addEventListener('click',function(){
    out('جاري الحفظ...');api({action:'settings',linkEnabled:$('rgxLink').checked,voiceEnabled:$('rgxVoice').checked,sharedEnabled:$('rgxShared').checked,provider:$('rgxProv').value})
     .then(function(d){out(d.ok?'اتحفظ.':'ما اتحفظش.')}).catch(function(){out('ما اتحفظش.')});
  });
  function showLink(link){
    var b=$('rgxLinkBox');b.textContent='';
    var a=document.createElement('input');a.readOnly=true;a.value=link;a.style.width='100%';a.dir='ltr';a.addEventListener('focus',function(){a.select()});b.appendChild(a);
    try{var qr=qrcode(0,'M');qr.addData(link+'&src=qr');qr.make();var img=document.createElement('img');img.alt='QR';img.width=160;img.src=qr.createDataURL(4,2);b.appendChild(img)}catch(_){}
  }
  $('rgxSaveMeta').addEventListener('click',function(){
    var shared=$('rgxShare').value.split('\n').map(function(l){var p=l.split('|');return{name:(p[0]||'').trim(),amount:Number((p[1]||'').trim())||0}}).filter(function(x){return x.name});
    out('جاري الحفظ...');api({action:'meta',code:$('rgxCard').value,scheduledAt:$('rgxSched').value,voiceUrl:$('rgxVoiceUrl').value.trim(),shared:shared})
     .then(function(d){if(d.ok){out('اتحفظ.');showLink(d.link);load()}else out('ما اتحفظش.')}).catch(function(){out('ما اتحفظش.')});
  });
  $('rgxResend').addEventListener('click',function(){
    out('...');api({action:'resend',code:$('rgxCard').value}).then(function(d){if(d.ok){out('اتسجل الطلب. الرسالة مش بتتبعت من الموقع؛ انسخ الرابط وابعته.');showLink(d.link);load()}else out('ما اتسجلش.')}).catch(function(){out('ما اتسجلش.')});
  });
  if(!window.qrcode){var s=document.createElement('script');s.src='assets/vendor/qrcode-generator.js?v=p110';document.head.appendChild(s)}
  load();
})();
