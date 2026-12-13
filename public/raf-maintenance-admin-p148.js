/* 104 v2: owner-controlled maintenance. Closed by default. Turns on only when the owner saves it here. */
(function(){
  'use strict';
  var anchor=document.getElementById('rafFeaturesCard')||document.getElementById('rafSeasonCard');
  if(!anchor||document.getElementById('rafMaintCard'))return;
  var c=document.createElement('section');c.id='rafMaintCard';c.className='admin-card';c.style.cssText='margin:1rem 0;padding:1rem;display:grid;gap:.5rem';
  c.innerHTML='<h2>وضع الصيانة</h2>'
   +'<p style="margin:0"><small>لما يتشغّل، الموقع كله بيتقفل للزوار وبيظهر لهم إعلان صيانة وعدّاد للرجوع. إنت بتدخل من صفحة الدخول بالباسورد والموقع بيفتح لك عادي.</small></p>'
   +'<label><input type="checkbox" id="rafMtOn"> تشغيل وضع الصيانة</label>'
   +'<label>وقت الرجوع <input type="datetime-local" id="rafMtUntil"></label>'
   +'<label>رسالة للزوار (اختياري) <input id="rafMtMsg" maxlength="200" placeholder="بنرجع لك حالًا…"></label>'
   +'<div><button type="button" id="rafMtSave" class="apply-color">حفظ</button> <output id="rafMtOut" role="status"></output></div>';
  anchor.insertAdjacentElement('afterend',c);
  var $=function(i){return document.getElementById(i)};
  function fill(s){$('rafMtOn').checked=!!s.enabled;$('rafMtUntil').value=(s.until||'').slice(0,16);$('rafMtMsg').value=s.message||''}
  fetch('/api/b/maintenance').then(function(r){return r.json()}).then(function(d){if(d&&d.ok&&d.maintenance)fill(d.maintenance)}).catch(function(){});
  $('rafMtSave').addEventListener('click',function(){
    var o=$('rafMtOut');o.textContent='جاري الحفظ...';
    var body={enabled:$('rafMtOn').checked,until:$('rafMtUntil').value||'',message:$('rafMtMsg').value||''};
    fetch('/api/b/maintenance',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
     .then(function(r){return r.json().then(function(d){return[r.status,d]})})
     .then(function(x){if(x[1]&&x[1].ok){fill(x[1].maintenance);o.textContent='اتحفظ.'}else o.textContent=x[0]===401?'لازم تسجل دخول المالك.':'ما اتحفظش.'})
     .catch(function(){o.textContent='ما اتحفظش.'});
  });
})();
