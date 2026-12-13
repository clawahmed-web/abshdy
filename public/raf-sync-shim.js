/* على الرف hosted sync shim — loads before all app scripts.
   Seeds shared data from the server, write-through pushes admin edits,
   appends storefront orders to the server. M2. */
(function(){
  "use strict";
  var SHARED_PUBLIC=["el3rab-v2-site-data","raf-public-bulletins-p127","el3rab-v2-membership-plans"];
  var SHARED_PRIVATE=["el3rab-v2-orders","el3rab-v2-customer-accounts","el3rab-v2-points","el3rab-v2-employee-accounts","el3rab-v2-service-requests","el3rab-v2-audit-log"];
  var CTX=window.__RAF_CTX__||{admin:false};
  var SEED=window.__RAF_SEED__||{};

  // 1) Hydrate: server version wins for shared keys
  try{var had=false;Object.keys(SEED).forEach(function(k){if(SEED[k]!=null){localStorage.setItem(k,JSON.stringify(SEED[k]));had=true;}});if(had){localStorage.setItem("el3rab-v2-demo-catalog-installed","1");localStorage.setItem("el3rab-v2-full-catalog-installed","1");}}catch(e){}

  var adminAuthed=false, pending={};
  function pushKey(key){
    clearTimeout(pending[key]);
    pending[key]=setTimeout(function(){
      try{
        var raw=localStorage.getItem(key);
        var val=raw?JSON.parse(raw):null;
        // Never send customer password hashes to the server
        if(key==="el3rab-v2-customer-accounts"&&Array.isArray(val)) val=val.map(function(a){var c=Object.assign({},a);delete c.passwordHash;return c;});
        fetch("/api/admin/kv",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({key:key,value:val})}).catch(function(){});
      }catch(e){}
    },800);
  }
  function pushOrder(key){
    if(CTX.hostedOrders)return;
    try{
      var arr=JSON.parse(localStorage.getItem(key)||"[]");
      if(!Array.isArray(arr)||!arr.length)return;
      var last=arr[arr.length-1];
      var phone=(last&&(last.phone||last.customer_phone||(last.customer&&last.customer.phone)))||"";
      fetch("/api/orders",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({phone:phone,payload:last})}).catch(function(){});
    }catch(e){}
  }

  // 2) Write-through interception
  // Self-heal clients poisoned by an empty catalog (flags set, zero products, no server seed)
  try{
    var _sd=localStorage.getItem("el3rab-v2-site-data");
    var _d=_sd&&JSON.parse(_sd);
    if(_d&&Array.isArray(_d.products)&&_d.products.length===0){
      localStorage.removeItem("el3rab-v2-site-data");
      localStorage.removeItem("el3rab-v2-demo-catalog-installed");
      localStorage.removeItem("el3rab-v2-full-catalog-installed");
      localStorage.removeItem("el3rab-v2-stock-setup");
    }
  }catch(e){}

  // Never push an empty catalog over server data (fresh admin localStorage would wipe the store)
  function safeToPush(k,v){
    if(k!=="el3rab-v2-site-data")return true;
    try{var d=JSON.parse(v);if(d&&Array.isArray(d.products)&&d.products.length===0)return false;}catch(e){}
    return true;
  }

  var _set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
    _set.call(this,k,v);
    try{
      if(!safeToPush(k,v)||k==="el3rab-v2-employee-accounts") return;
      if(SHARED_PUBLIC.indexOf(k)>=0){ if(CTX.admin&&adminAuthed&&!window.RAF_HOSTED_CATALOG_HYDRATING) pushKey(k); }
      else if(k==="el3rab-v2-orders"&&!CTX.admin){ pushOrder(k); }
      else if(SHARED_PRIVATE.indexOf(k)>=0&&CTX.admin&&adminAuthed){ if(!(CTX.hostedOrders&&k==="el3rab-v2-orders"))pushKey(k); }
    }catch(e){}
  };

  // 3) Admin context: establish server session (tiny overlay login if needed)
  if(CTX.admin){
    var hydrate=function(st){
      window.__RAF_ADMIN_STATE__=st;
      // Hydrate shared private keys from server (server wins) so admin sees real cross-device data
      try{if(st&&st.kv){SHARED_PRIVATE.forEach(function(k){
        if(st.kv[k]==null||(CTX.hostedOrders&&k==="el3rab-v2-orders"))return;
        var srv=JSON.stringify(st.kv[k]);
        if(localStorage.getItem(k)!==srv) localStorage.setItem(k,srv);
      });}}catch(e){}
    };
    var pull=function(){fetch("/api/admin/state").then(function(r){return r.ok?r.json():null}).then(function(st){if(st)hydrate(st)}).catch(function(){})};
    fetch("/api/admin/state").then(function(r){
      if(r.ok){adminAuthed=true;r.json().then(hydrate).catch(function(){});return;}
      fetch("/api/access/me").then(function(s){return s.ok?s.json():null}).then(function(who){if(who&&["owner","employee"].includes(who.role))return;show();}).catch(function(){show();});
      var show=function(){
      if(document.getElementById("rafSrvLogin"))return;
      var d=document.createElement("div");
      d.style.cssText="position:fixed;inset:0;background:#2b1c10e6;z-index:99999;display:flex;align-items:center;justify-content:center;font-family:sans-serif";
      d.innerHTML='<form id="rafSrvLogin" style="background:#fff;padding:24px;border-radius:12px;text-align:center;direction:rtl"><b>دخول الإدارة (السيرفر)</b><br><br><input id="rafSrvUsername" placeholder="اسم المستخدم (اتركه فارغًا للمالك)"><br><br><input type="password" id="rafSrvPw" style="padding:8px;border:1px solid #999;border-radius:6px" autofocus><br><br><button style="padding:8px 24px">دخول</button><div id="rafSrvErr" style="color:#c00;margin-top:8px"></div></form>';
      document.body.appendChild(d);
      document.getElementById("rafSrvLogin").addEventListener("submit",function(ev){
        ev.preventDefault();
        fetch("/api/access/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({identity:document.getElementById("rafSrvUsername").value,password:document.getElementById("rafSrvPw").value})}).then(function(r){
          if(r.ok){r.json().then(function(who){if(["owner","employee"].includes(who.role)){adminAuthed=who.role==="owner";d.remove();location.reload()}else document.getElementById("rafSrvErr").textContent="حساب عميل، لا يسمح بدخول الإدارة."});}
          else document.getElementById("rafSrvErr").textContent="باسورد غلط";
        });
      });
      };

    }).catch(function(){});
  }
})();
