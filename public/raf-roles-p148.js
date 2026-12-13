/* 99 role templates. A template pre-fills the employee form (limited access, chosen panels, chosen actions).
   It does not change how permissions are checked. No templates exist until the owner makes them. */
(function(){
  'use strict';
  var form=document.getElementById('employeeForm');if(!form||document.getElementById('rafRoleBox'))return;
  var roles=[],$=function(i){return document.getElementById(i)};
  var box=document.createElement('details');box.id='rafRoleBox';box.className='full-span';
  box.innerHTML='<summary>قوالب الأدوار (اختياري)</summary><label>طبّق قالب <select id="rafRolePick"><option value="">بدون</option></select></label>'
   +'<div id="rafRoleEdit"><p>إنشاء قالب جديد من الاختيارات الحالية في النموذج:</p><label>اسم القالب <input id="rafRoleName" maxlength="50"></label> <button type="button" id="rafRoleSave">حفظ كقالب</button> <button type="button" id="rafRoleDel">حذف القالب المختار</button> <output id="rafRoleOut" role="status"></output></div>';
  form.insertBefore(box,form.firstChild);
  function api(b){return fetch('/api/b/roles',{method:b?'POST':'GET',headers:{'content-type':'application/json'},body:b?JSON.stringify(b):undefined}).then(function(r){return r.json()})}
  function paint(){var s=$('rafRolePick'),v=s.value;s.textContent='';var o=document.createElement('option');o.value='';o.textContent='بدون';s.appendChild(o);roles.forEach(function(r,i){var x=document.createElement('option');x.value=String(i);x.textContent=r.name;s.appendChild(x)});s.value=v}
  function fire(el){el.dispatchEvent(new Event('change',{bubbles:true}))}
  function apply(r){
    var m=$('employeeAccessMode');if(m){m.value='limited';fire(m)}
    form.querySelectorAll('input[name="employeePermission"]').forEach(function(c){var on=r.panels.indexOf(c.value)>=0;if(c.checked!==on){c.checked=on;fire(c)}});
    setTimeout(function(){form.querySelectorAll('[data-matrix-action]').forEach(function(c){var a=c.dataset.matrixAction;if(a==='view')return;c.checked=r.actions.indexOf(a)>=0;fire(c)})},150);
  }
  $('rafRolePick').addEventListener('change',function(e){var r=roles[Number(e.target.value)];if(r)apply(r)});
  $('rafRoleSave').addEventListener('click',function(){
    var name=$('rafRoleName').value.trim(),out=$('rafRoleOut');if(!name){out.textContent='اكتب اسم القالب.';return}
    var panels=[].map.call(form.querySelectorAll('input[name="employeePermission"]:checked'),function(c){return c.value});
    var acts=['create','edit','delete'].filter(function(a){return form.querySelector('[data-matrix-action="'+a+'"]:checked')});
    var next=roles.filter(function(r){return r.name!==name}).concat([{name:name,panels:panels,actions:acts}]);
    out.textContent='جاري الحفظ...';api({roles:next}).then(function(d){if(d.ok){roles=d.roles;paint();out.textContent='اتحفظ.'}else out.textContent='ما اتحفظش.'}).catch(function(){out.textContent='ما اتحفظش.'});
  });
  $('rafRoleDel').addEventListener('click',function(){
    var i=Number($('rafRolePick').value);if(isNaN(i)||!roles[i])return;var out=$('rafRoleOut');
    api({roles:roles.filter(function(_,k){return k!==i})}).then(function(d){if(d.ok){roles=d.roles;paint();out.textContent='اتحذف.'}}).catch(function(){out.textContent='ما اتحذفش.'});
  });
  api().then(function(d){if(d&&d.ok){roles=d.roles;paint()}}).catch(function(){});
})();
