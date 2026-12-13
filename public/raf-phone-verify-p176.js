/* 176: confirm the phone number before a first order.
   Built but inactive: the server reports enabled:false until a messaging provider is configured
   (PHONE_VERIFY=1 plus a provider), so this never blocks a checkout and never sends a message today. */
(function(){
  'use strict';
  var state={enabled:false,provider:'none',reason:'unknown'};
  function load(){
    return fetch('/api/verify/phone/status',{cache:'no-store'}).then(function(r){return r.json()}).then(function(d){
      state=Object.assign(state,d||{});
      document.documentElement.setAttribute('data-phone-verify',state.enabled?'on':'off');
      return state;
    }).catch(function(){document.documentElement.setAttribute('data-phone-verify','off');return state});
  }
  function askCode(phone){
    return fetch('/api/verify/phone/request',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({phone:phone})}).then(function(r){return r.json()});
  }
  window.RAF_PHONE_VERIFY={state:function(){return state},load:load,askCode:askCode};
  load();
})();
