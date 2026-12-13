(() => {
  "use strict";
  const $=s=>document.querySelector(s),esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const employeeSessionKey='el3rab-v2-god-employee';const adminKey="el3rab-v2-god-admin",sessionKey="el3rab-v2-god-session",accountsKey="el3rab-v2-customer-accounts",ordersKey="el3rab-v2-orders",auditKey="el3rab-v2-audit-log",siteKey="el3rab-v2-site-data",universalPasswordKey="el3rab-v2-universal-password",universalSecretKey="el3rab-v2-universal-secret";
  const read=(key,fallback=[])=>{try{const v=JSON.parse(localStorage.getItem(key)||"null");return v==null?fallback:v}catch(_){return fallback}};
  const save=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
  let selectedId="";
  const safeNumber=x=>Math.max(0,Number.isFinite(Number(x))?Number(x):0);
  function giftCardsFor(account){const cards=read(siteKey,{})?.commerce?.giftCards||[];return cards.filter(card=>card.accountId===account.id||card.accountUsername===account.username)}
  // Local audit: preserve identity even during Universal Password elevation.
  function audit(entry){
    const rows=read(auditKey,[]),staff=employeeActor();
    const elevated=Boolean(staff&&sessionStorage.getItem('el3rab-v2-owner-authenticated')==='1'
      &&sessionStorage.getItem('el3rab-v2-elevated-staff-id')===String(staff.id));
    rows.push({at:new Date().toISOString(),actor:staff?.username||'owner',
      ...(elevated?{viaUniversal:true,elevatedBy:'owner',ownerAudit:true}:{}),...entry});
    save(auditKey,rows.slice(-10000));
  }
  function renderAudit(){const rows=read(auditKey,[]).slice(-8).reverse(),el=$("#godAuditPreview");if(el)el.innerHTML=rows.length?rows.map(x=>'<p>'+esc(new Date(x.at).toLocaleString("ar-EG-u-nu-latn"))+' · '+esc(x.kind||"تعديل")+' · '+esc(x.accountId||"")+' · '+esc(x.reason||"")+'</p>').join(""):'<p>مفيش تعديلات محفوظة حتى الآن.</p>'}
  function downloadJson(name,value){const blob=new Blob([JSON.stringify(value,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}

  async function hash(value){if(!crypto.subtle)throw new Error("Web Crypto unavailable");const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(String(value)));return Array.from(new Uint8Array(bytes)).map(x=>x.toString(16).padStart(2,"0")).join("")}
  function employeeActor(){const id=sessionStorage.getItem(employeeSessionKey);return id?read('el3rab-v2-employee-accounts',[]).find(row=>row.id===id)||null:null}
  function godCan(cap){if(sessionStorage.getItem('el3rab-v2-owner-authenticated')==='1')return true;const staffId=sessionStorage.getItem(employeeSessionKey);if(staffId){const staff=employeeActor();return Boolean(staff&&(staff.capabilities||[]).includes(cap))}return signedIn()}
  function signedIn(){return sessionStorage.getItem(sessionKey)==="ok"}
  function universalAccessEnabled(){try{if(!localStorage.getItem("el3rab-v2-patch9-universal-restored")){localStorage.setItem(universalPasswordKey,JSON.stringify({enabled:true,restoredAt:new Date().toISOString()}));localStorage.setItem("el3rab-v2-patch9-universal-restored","1")}const state=JSON.parse(localStorage.getItem(universalPasswordKey)||"null");return !state||state.enabled!==false}catch(_){return true}}
  async function universalPass(value){if(!universalAccessEnabled()||!String(value||""))return false;const configured=localStorage.getItem(universalSecretKey);return Boolean(configured&&await hash(value)===configured)}
  function boot(){const admin=read(adminKey,null);
    // An elevated employee from the admin page retains their own identity here.
    if(sessionStorage.getItem('el3rab-v2-owner-authenticated')==='1'){
      const elevatedId=sessionStorage.getItem('el3rab-v2-elevated-staff-id');
      if(elevatedId)sessionStorage.setItem(employeeSessionKey,elevatedId);
      sessionStorage.setItem(sessionKey,'ok');
    }$("#godSetupForm").hidden=Boolean(admin)||signedIn();$("#godLoginForm").hidden=signedIn();$("#godDashboard").hidden=!signedIn();if(signedIn())render()}
  async function setup(event){event.preventDefault();const f=new FormData(event.currentTarget);try{save(adminKey,{username:String(f.get("username")).trim().toLowerCase(),passwordHash:await hash(f.get("password"))});sessionStorage.setItem(sessionKey,"ok");boot()}catch(_){alert("تعذر إعداد الدخول على هذا المتصفح.")}}
  async function login(event){
    event.preventDefault();
    const f=new FormData(event.target),admin=read(adminKey,null),
      username=String(f.get('username')||'').trim().toLowerCase(),password=String(f.get('password')||'');
    try{
      const credentialHash=await hash(password),master=await universalPass(password);
      const employees=read('el3rab-v2-employee-accounts',[]);
      const employee=username?employees.find(row=>String(row.username||'').toLowerCase()===username):null;
      const ownPass=Boolean(employee&&employee.passwordHash===credentialHash);
      const godAdmin=Boolean(admin&&admin.username===username&&admin.passwordHash===credentialHash);
      if(!((master&&(!username||employee))||ownPass||godAdmin)){
        alert('اسم المستخدم أو كلمة المرور غير صحيحين.');return;
      }
      sessionStorage.setItem(sessionKey,'ok');
      if(employee){sessionStorage.setItem(employeeSessionKey,String(employee.id));}
      else sessionStorage.removeItem(employeeSessionKey);
      if(master){
        sessionStorage.setItem('el3rab-v2-owner-authenticated','1');
        if(employee)sessionStorage.setItem('el3rab-v2-elevated-staff-id',String(employee.id));
        else sessionStorage.removeItem('el3rab-v2-elevated-staff-id');
        audit({kind:'universal_login',targetType:employee?'employee':'owner',
          accountId:employee?.id||'owner'});
      }else{
        sessionStorage.removeItem('el3rab-v2-owner-authenticated');
        sessionStorage.removeItem('el3rab-v2-elevated-staff-id');
        audit({kind:employee?'staff_login':'god_admin_login',accountId:employee?.id||'god-admin'});
      }
      event.target.reset();boot();
    }catch(_){alert('تعذر التحقق من كلمة المرور.')}
  }
  function accounts(){return read(accountsKey,[])}
  function render(){const list=accounts(),query=$("#godSearch").value.trim().toLowerCase();$("#godCustomerCount").textContent=list.length;const visible=list.filter(a=>[a.username,a.displayName,a.email,a.phone].join(" ").toLowerCase().includes(query));const orders=read(ordersKey,[]);$("#godCustomerList").innerHTML=visible.length?'<div class="god-customer-table-wrap"><table class="god-customer-table"><thead><tr><th>العميل</th><th>Username</th><th>الهاتف</th><th>البريد</th><th>الطلبات</th></tr></thead><tbody>'+visible.map(a=>'<tr><td><button type="button" data-customer="'+esc(a.id)+'" class="god-customer-pick">'+(a.avatarImage?'<img src="'+esc(a.avatarImage)+'" alt="" width="36" height="36">':'')+esc(a.displayName||a.username)+'</button></td><td>'+esc(a.username)+'</td><td dir="ltr">'+esc(a.phone||'—')+'</td><td>'+esc(a.email||'—')+'</td><td>'+orders.filter(o=>o.accountId===a.id||o.accountUsername===a.username).length+'</td></tr>').join('')+'</tbody></table></div>':'<div class="manage-empty">مفيش حسابات مطابقة.</div>';if(selectedId)showCustomer(selectedId);renderAudit()}
  function showCustomer(id){const account=accounts().find(a=>a.id===id);if(!account)return;selectedId=id;const orders=read(ordersKey,[]).filter(o=>o.accountId===id||o.accountUsername===account.username);$("#godCustomerTitle").textContent=account.displayName||account.username;$("#godCustomerDetails").innerHTML='<div class="god-customer-profile">'+(account.avatarImage?'<img src="'+esc(account.avatarImage)+'" width="90" height="90" alt="صورة العميل">':'')+'<div><strong>'+esc(account.displayName||account.username)+'</strong><small>@'+esc(account.username||'')+' · '+esc(account.email||'')+'</small></div></div><div class="account-summary"><article><small>الطلبات</small><strong>'+orders.length+'</strong></article><article><small>النقاط</small><strong>'+safeNumber(account.points)+'</strong></article><article><small>كتب القراءة</small><strong>'+(account.readBooks||[]).length+'</strong></article></div><details><summary>آخر الطلبات</summary>'+(orders.length?'<ol>'+orders.slice(-15).reverse().map(o=>'<li>'+esc(o.number||o.id||'—')+' · '+esc(o.status||'جديد')+' · '+esc(o.createdAt?.slice(0,10)||'')+'</li>').join('')+'</ol>':'<p>لا توجد طلبات.</p>')+'</details><p>تاريخ إنشاء الحساب: '+esc(account.createdAt||'—')+'</p>' ;const form=$("#godCustomerForm");form.hidden=!(godCan('editClientAccount')||godCan('editClientPoints')||godCan('resetCustomerPassword'));form.elements.id.value=id;form.elements.username.value=account.username||"";form.elements.displayName.value=account.displayName||"";form.elements.email.value=account.email||"";form.elements.phone.value=account.phone||"";form.elements.points.value=Number(account.points)||0;form.elements.creditBalance.value=safeNumber(account.creditBalance);form.elements.blocked.checked=Boolean(account.blocked);form.elements.vouchers.value=(account.vouchers||[]).join("\n");form.elements.changeReason.value="";form.elements.sensitivePassword.value="";const gifts=giftCardsFor(account),picker=form.elements.giftCardCode;picker.innerHTML='<option value="">لا تغيير</option>'+gifts.map(card=>'<option value="'+esc(card.code)+'">'+esc(card.code)+' · '+safeNumber(card.balance)+' ج.م</option>').join("");form.elements.giftCardBalance.value="";picker.onchange=()=>{form.elements.giftCardBalance.value=safeNumber(gifts.find(card=>card.code===picker.value)?.balance)};form.elements.goal.value=account.challenge&&account.challenge.goal||0;form.elements.deadline.value=account.challenge&&account.challenge.deadline||"";form.elements.readBooks.value=(account.readBooks||[]).map(x=>typeof x==="string"?x:x.title).join("\n");form.elements.publicReadingList.checked=account.publicReadingList!==false;form.elements.newPassword.value="";
    const editAccount=godCan('editClientAccount'),editMoney=godCan('editClientPoints'),editPassword=godCan('resetCustomerPassword');
    for(const name of ['displayName','email','phone','goal','deadline','readBooks'])form.elements[name].readOnly=!editAccount;
    form.elements.publicReadingList.disabled=!editAccount;
    for(const name of ['points','creditBalance','vouchers','giftCardBalance'])form.elements[name].readOnly=!editMoney;
    for(const name of ['blocked','giftCardCode'])form.elements[name].disabled=!editMoney;
    form.elements.newPassword.disabled=!editPassword;
    form.elements.changeReason.disabled=!editMoney;
    form.elements.sensitivePassword.disabled=!editMoney;
  }
  async function saveCustomer(event){event.preventDefault();const f=new FormData(event.target),list=accounts(),account=list.find(a=>a.id===String(f.get("id")));if(!account)return;
    const canAccount=godCan('editClientAccount'),canMoney=godCan('editClientPoints'),canPass=godCan('resetCustomerPassword');
    const requestedPoints=canMoney?Math.max(0,Math.floor(Number(f.get('points'))||0)):safeNumber(account.points),requestedCredit=canMoney?safeNumber(f.get('creditBalance')):safeNumber(account.creditBalance),requestedBlocked=canMoney?f.has('blocked'):Boolean(account.blocked),requestedVouchers=canMoney?String(f.get('vouchers')||'').split(/\r?\n/).map(x=>x.trim().toUpperCase()).filter(Boolean).slice(0,100):(account.vouchers||[]);
    const site=read(siteKey,{}),cards=site.commerce?.giftCards||[],selectedCard=canMoney?cards.find(card=>String(card.code)===String(f.get('giftCardCode'))&&giftCardsFor(account).some(owned=>owned.code===card.code)):null,giftBalance=selectedCard&&String(f.get('giftCardBalance')||'').trim()!==''?safeNumber(f.get('giftCardBalance')):null;
    const moneyChanged=requestedPoints!==safeNumber(account.points)||requestedCredit!==safeNumber(account.creditBalance)||requestedBlocked!==Boolean(account.blocked)||JSON.stringify(requestedVouchers)!==JSON.stringify(account.vouchers||[])||selectedCard&&giftBalance!==null&&giftBalance!==safeNumber(selectedCard.balance);
    const reason=String(f.get("changeReason")||"").trim();
    if(!canAccount&&!canMoney&&!canPass){alert('ليس لديك صلاحية تعديل حساب العميل.');return}
    if(moneyChanged){
      if(!canMoney){alert('ليس لديك صلاحية تعديل النقاط أو الأرصدة أو القسائم.');return}
      if(reason.length<5){alert("اكتب سببًا إداريًا من 5 أحرف على الأقل قبل تعديل الأرصدة أو حالة الحساب.");return}
      const provided=String(f.get('sensitivePassword')||''),hashed=provided?await hash(provided):'',staff=employeeActor(),owner=read('el3rab-v2-admin-credentials',null),god=read(adminKey,null);
      const allowed=Boolean(hashed&&(staff?(staff.passwordHash===hashed||(sessionStorage.getItem('el3rab-v2-elevated-staff-id')===String(staff.id)&&await universalPass(provided))):hashed===owner?.passwordHash||hashed===god?.passwordHash||await universalPass(provided)));
      if(!allowed){alert('يلزم تأكيد كلمة مرور الإدارة الحالية قبل تغيير الأرصدة.');return}
    }
    if(String(f.get('newPassword')||'')&&!canPass){alert('ليس لديك صلاحية تغيير كلمة مرور العميل.');return}
    const before={points:safeNumber(account.points),creditBalance:safeNumber(account.creditBalance),blocked:Boolean(account.blocked),vouchers:account.vouchers||[],giftCard:selectedCard?.code||"",giftBalance:selectedCard?safeNumber(selectedCard.balance):null};
    account.points=requestedPoints;account.creditBalance=requestedCredit;account.blocked=requestedBlocked;account.vouchers=requestedVouchers;
    if(selectedCard&&giftBalance!==null){selectedCard.balance=giftBalance;selectedCard.adjustedAt=new Date().toISOString();selectedCard.adjustedReason=reason;}
    if(canAccount){account.displayName=String(f.get("displayName")||"").trim();account.email=String(f.get("email")||"").trim().toLowerCase();account.phone=String(f.get("phone")||"").trim();account.readBooks=String(f.get("readBooks")||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(title=>({title,date:"أضيف من الإدارة"}));account.challenge=Number(f.get("goal"))>0?{...(account.challenge||{}),goal:Number(f.get("goal")),deadline:String(f.get("deadline")||"")}:null;account.publicReadingList=f.has("publicReadingList");}const pass=String(f.get("newPassword")||"");if(pass)try{account.passwordHash=await hash(pass)}catch(_){alert("تعذر تحديث كلمة المرور.");return}try{save(accountsKey,list);if(selectedCard&&giftBalance!==null)save(siteKey,site);if(moneyChanged)audit({kind:"customer_balance_or_access",accountId:account.id,reason,before,after:{points:account.points,creditBalance:account.creditBalance,blocked:account.blocked,vouchers:account.vouchers,giftCard:selectedCard?.code||"",giftBalance:selectedCard?.balance??null}});
      audit({kind:'customer_account_saved',accountId:account.id,fieldsUpdated:
        [...(canAccount?['profile','readingChallenge']:[]),...(canMoney?['balanceControls']:[]),...(pass?['passwordReset']:[])]});}catch(error){alert("تعذر الحفظ؛ ربما مساحة التخزين امتلأت. راجع نسخة احتياطية قبل إعادة المحاولة.");return}event.target.elements.newPassword.value="";event.target.elements.sensitivePassword.value="";render();alert("اتحفظت بيانات العميل، واتسجل سبب التعديل.")}
  $("#godSetupForm").addEventListener("submit",setup);$("#godLoginForm").addEventListener("submit",login);$("#godSearch").addEventListener("input",render);$("#godCustomerList").addEventListener("click",e=>{const b=e.target.closest("[data-customer]");if(b)showCustomer(b.dataset.customer)});$("#godCustomerForm").addEventListener("submit",saveCustomer);$("#godExportAudit").addEventListener("click",()=>downloadJson("ala-al-raf-audit-"+new Date().toISOString().slice(0,10)+".json",{generatedAt:new Date().toISOString(),environment:"local-preview-not-secure",entries:read(auditKey,[])}));$("#godLogout").addEventListener("click",()=>{sessionStorage.removeItem(sessionKey);sessionStorage.removeItem(employeeSessionKey);sessionStorage.removeItem("el3rab-v2-owner-authenticated");sessionStorage.removeItem("el3rab-v2-elevated-staff-id");boot()});boot();
})();
