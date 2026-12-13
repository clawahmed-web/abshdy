/* Admin card for 39 and 75 texts. Saves only when the owner presses save. */
(function(){
  'use strict';
  var anchor=document.getElementById('rafSeasonCard');if(!anchor||document.getElementById('rafTextsCard'))return;
  var c=document.createElement('section');c.id='rafTextsCard';c.className='admin-card';c.style.cssText='margin:1rem 0;padding:1rem';
  c.innerHTML='<h2>نصوص الإشعارات</h2><p>فاضي = الميزة مقفولة.</p>'
   +'<label>إشعار البائع عند إضافة كتاب للسلة <input id="rafTxtSeller" maxlength="300"></label>'
   +'<label>مدة التوصيل المتوقعة في تأكيد الطلب <input id="rafTxtEta" maxlength="300"></label>'
   +'<button type="button" id="rafTxtSave" class="apply-color">حفظ</button> <output id="rafTxtOut" role="status"></output>';
  anchor.insertAdjacentElement('afterend',c);
  var $=function(i){return document.getElementById(i)};
  fetch('/api/b/texts').then(function(r){return r.json()}).then(function(d){if(d&&d.texts){$('rafTxtSeller').value=d.texts.sellerNotice;$('rafTxtEta').value=d.texts.etaText}}).catch(function(){});
  $('rafTxtSave').addEventListener('click',function(){
    var o=$('rafTxtOut');o.textContent='جاري الحفظ...';
    fetch('/api/b/texts',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sellerNotice:$('rafTxtSeller').value,etaText:$('rafTxtEta').value})})
      .then(function(r){return r.json().then(function(d){return[r.status,d]})}).then(function(x){o.textContent=x[1]&&x[1].ok?'اتحفظ.':(x[0]===401?'لازم تسجل دخول المالك.':'ما اتحفظش.')}).catch(function(){o.textContent='ما اتحفظش.'});
  });
})();
