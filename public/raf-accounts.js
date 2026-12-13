/* على الرف hosted accounts bridge — phase 2.
   Server-backed customer accounts + points. Local app keeps working;
   the server is the source of truth across devices. */
(function(){
  "use strict";
  if(window.__rafAccountsGuard)return;window.__rafAccountsGuard=1;
  var ACCTS='el3rab-v2-customer-accounts', SESS='el3rab-v2-customer-session', PTS='el3rab-v2-points';
  var CTX=window.__RAF_CTX__||{admin:false};
  function accts(){try{var a=JSON.parse(localStorage.getItem(ACCTS)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}}
  function saveAcctsLocal(a){applying=true;try{localStorage.setItem(ACCTS,JSON.stringify(a))}catch(e){}applying=false;}
  function digest(v){
    if(!window.crypto||!crypto.subtle) return Promise.resolve('');
    return crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(v))).then(function(b){
      return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,'0')}).join('');
    });
  }
  function post(url,body){
    return fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body||{})})
      .then(function(r){return r.json().then(function(d){return {status:r.status,ok:r.ok,data:d}})});
  }
  function note(form,msg){
    var n=form.querySelector('.raf-acct-note');
    if(!n){n=document.createElement('div');n.className='raf-acct-note';n.style.cssText='color:#b00;font-size:.9em;margin-top:6px';form.appendChild(n);}
    n.textContent=msg;
  }
  function again(form){form.__rafSrv=true;form.requestSubmit();}

  document.addEventListener('click',function(ev){if(ev.target.closest('[data-logout]'))post('/api/auth/logout',{});},true);
  // ---- server -> local reconcile (cross-device login + points truth) ----
  var applying=false;
  function reconcile(srv){
    if(!srv||!srv.id)return;
    applying=true;
    try{
      var list=accts();
      var i=list.findIndex(function(x){return x.id===srv.id||x.username===srv.username});
      if(i<0) list.push({id:srv.id,username:srv.username,email:srv.email,phone:srv.phone,displayName:srv.displayName,passwordHash:'',points:srv.points,readingList:[],readBooks:[],challenge:null,publicReadingList:true,createdAt:srv.createdAt});
      else {list[i].points=srv.points;if(srv.blocked!=null)list[i].blocked=srv.blocked;}
      localStorage.setItem(ACCTS,JSON.stringify(list));
      if(!CTX.admin){
        localStorage.setItem(PTS,String(srv.points));
        if(srv.phone)localStorage.setItem('el3rab-v2-account-phone',srv.phone);
        if(!localStorage.getItem(SESS)) localStorage.setItem(SESS,srv.id);
        document.dispatchEvent(new Event('raf:customer-session-changed'));
      }
      last[srv.id]=Number(srv.points)||0;
    }catch(e){}
    applying=false;
  }
  if(!CTX.admin){
    fetch('/api/me').then(function(r){return r.ok?r.json():null}).then(function(d){if(d&&d.account)reconcile(d.account)}).catch(function(){});
  }

  // ---- form interception: server-first signup/login, local flow continues ----
  document.addEventListener('submit',function(ev){
    var form=ev.target;
    if(!form||form.__rafSrv)return;
    if(form.id==='accountPasswordForm'){
      ev.preventDefault();ev.stopImmediatePropagation();
      var fields=new FormData(form),submit=form.querySelector('[type=submit]');if(submit)submit.disabled=true;
      post('/api/auth/password',{currentPassword:String(fields.get('currentPassword')||''),newPassword:String(fields.get('newPassword')||''),confirmPassword:String(fields.get('confirmPassword')||'')}).then(function(r){
        if(r.ok){form.reset();note(form,'اتغيرت كلمة المرور على الخادم. خرجنا باقي جلسات هذا الحساب.');}
        else{var messages={current_password:'كلمة المرور الحالية أو العامة غير صحيحة.',password_rules:'كلمة المرور الجديدة من 8 إلى 128 حرفًا، والتأكيد لازم يطابقها.',login_required:'سجّل الدخول مرة أخرى قبل تغيير كلمة المرور.',too_many_attempts:'محاولات كثيرة. جرّب بعد 10 دقائق.',changed_retry:'كلمة المرور اتغيرت أثناء الحفظ. حاول مرة أخرى.'};note(form,messages[r.data.error]||'لم تتغير كلمة المرور. حاول مرة أخرى.');}
      }).catch(function(){note(form,'الاتصال انقطع. لم نؤكد تغيير كلمة المرور، حاول تسجيل الدخول للتحقق.');}).finally(function(){if(submit)submit.disabled=false;});return;
    }
    if(form.id==='registerForm'){
      ev.preventDefault();ev.stopImmediatePropagation();
      var fd=new FormData(form);
      var body={username:String(fd.get('username')||'').trim().toLowerCase(),email:String(fd.get('email')||'').trim().toLowerCase(),phone:String(fd.get('phone')||'').trim(),displayName:String(fd.get('displayName')||'').trim(),password:String(fd.get('password')||''),ref:String(localStorage.getItem('el3rab-v2-referral-code')||'')};
      post('/api/auth/signup',body).then(function(r){
        if(r.ok&&r.data.account){reconcile(r.data.account);localStorage.setItem(SESS,r.data.account.id);location.assign('/?page=account');}
        else if(r.status===409){note(form,'اسم المستخدم أو البريد أو الهاتف مستخدم بالفعل على السيرفر.');}
        else if(r.status===429){note(form,'محاولات كتير — جرّب بعد شوية.');}
        else{note(form,'لم يُنشأ الحساب على الخادم. راجع البيانات وحاول مرة أخرى.');}
      }).catch(function(){note(form,'تعذر الاتصال بالخادم. لم يُنشأ حساب محلي بديل، وبياناتك ما زالت في النموذج.');});
      return;
    }
    if(form.id==='loginForm'){
      ev.preventDefault();ev.stopImmediatePropagation();
      var fd2=new FormData(form);
      var idn=String(fd2.get('username')||fd2.get('identity')||'').trim().toLowerCase(), pw=String(fd2.get('password')||'');
      post('/api/access/login',{identity:idn,password:pw}).then(function(access){
        if(access.ok&&access.data.role==='owner'){
          sessionStorage.setItem('el3rab-v2-universal-handoff',JSON.stringify({role:'owner',at:Date.now()}));location.assign('/admin');return;
        }
        if(access.ok&&access.data.role==='employee'){
          var emp=access.data.employee,ek='el3rab-v2-employee-accounts',rows=[];try{rows=JSON.parse(localStorage.getItem(ek)||'[]')}catch(_){}
          rows=rows.filter(function(e){return e.id!==emp.id});rows.push(emp);localStorage.setItem(ek,JSON.stringify(rows));
          sessionStorage.setItem('el3rab-v2-universal-handoff',JSON.stringify({role:'employee',employeeId:emp.id,at:Date.now()}));location.assign('/admin');return;
        }
        if(access.ok&&access.data.account){reconcile(access.data.account);localStorage.setItem(SESS,access.data.account.id);location.assign('/?page=account');return;}
        if(access.status===401){note(form,'اسم المستخدم أو كلمة المرور غير صحيح.');return;}
        if(access.status===429){var wait=Number(access.headers&&access.headers.get?access.headers.get('retry-after'):0)||0;note(form,'محاولات دخول غلط كثيرة على الحساب ده. استنى '+(wait?Math.ceil(wait/60)+' دقيقة':'شوية')+' وجرّب تاني، أو استخدم استعادة كلمة المرور.');return;}
        note(form,'تعذر تسجيل الدخول الآن. جرّب مرة أخرى.');
      }).catch(function(){note(form,'تعذر الاتصال بالخادم.');});return;

    }
  },true);

  // ---- points watcher: local balance changes sync to server ----
  var last={};
  function scan(){
    if(applying)return;
    var list=accts();
    list.forEach(function(a){
      if(!a||!a.id)return;
      var p=Number(a.points)||0;
      if(last[a.id]===undefined){last[a.id]=p;return;}
      if(last[a.id]===p)return;
      var delta=p-last[a.id];last[a.id]=p;
      post('/api/points/sync',{customerId:a.id,delta:delta,reason:'sync',idem:'pts-'+a.id+'-'+Date.now()+'-'+Math.random().toString(36).slice(2,6)})
        .then(function(r){if(r.ok&&typeof r.data.balance==='number')last[a.id]=r.data.balance;})
        .catch(function(){});
    });
  }
  var _set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
    _set.call(this,k,v);
    if(k===ACCTS){try{scan()}catch(e){}}
  };
  // init baselines once DOM is up
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scan);else scan();
})();
