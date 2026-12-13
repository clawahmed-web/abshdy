(() => {
  "use strict";
  const params=new URLSearchParams(location.search);
  const enteringTest=params.get("raf_test")==="1";
  // Internal site links often replace ?raf_test=1 (e.g. /?page=tradeBooks).
  // Keep the mode active only in the existing embedded TEST tab, not in LIVE.
  const continuingTest=sessionStorage.getItem("raf-test-frame-active")==="1";
  if(!enteringTest&&!continuingTest)return;
  if(window.top===window)return; // TEST only exists in a hosted iframe.
  const bootKey="raf-test-session-id",dayKey="raf-test-time-days";
  const parentOrigin=(()=>{
    const stored=sessionStorage.getItem("raf-test-parent-origin");
    if(continuingTest&&stored)return stored;
    try{return new URL(document.referrer).origin}catch(_){return ""}
  })();
  // Hosted TEST runs on the site's own origin; the local harness uses loopback.
  if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(parentOrigin)&&parentOrigin!==location.origin)return;
  const nativeDate=Date;
  function days(){return Math.max(-3650,Math.min(3650,Number(localStorage.getItem(dayKey))||0))}
  function VirtualDate(...args){const time=(!args.length?nativeDate.now()+days()*86400000:0);
    if(!new.target)return new nativeDate(time).toString();
    return args.length?new nativeDate(...args):new nativeDate(time);
  }
  VirtualDate.prototype=nativeDate.prototype;
  Object.setPrototypeOf(VirtualDate,nativeDate);
  VirtualDate.now=()=>nativeDate.now()+days()*86400000;
  window.Date=VirtualDate;
  window.RAF_TEST_MODE=true;
  document.documentElement.classList.add('raf-is-test');
  const nativeSet=Storage.prototype.setItem,nativeRemove=Storage.prototype.removeItem;
  let suppress=false, bootstrapped=false;
  // Never mirror page-initialization writes before the parent finishes seeding TEST.
  const M=window.RAF_LIVE_TEST_SYNC;
  // TEST screens sync among themselves only; no TEST operation writes to LIVE.
  const mirroredKey=key=>M?.mirrorKey(key)||false;
  const sharedKey=key=>M?.sharedKey(key)||false;
  function send(type,detail){window.parent.postMessage({rafTest:true,type,...detail},parentOrigin)}
  function publishBalance(){
    try {
      const accounts=JSON.parse(localStorage.getItem('el3rab-v2-customer-accounts')||'[]');
      const id=localStorage.getItem('el3rab-v2-customer-session');
      const account=(Array.isArray(accounts)?accounts:[]).find(row=>row.id===id);
      if(!account){send('balance',{account:'',points:null,credits:null,giftBalance:null});return}
      const data=JSON.parse(localStorage.getItem('el3rab-v2-site-data')||'{}');
      const cards=data?.commerce?.giftCards||[];
      const myCards=(Array.isArray(cards)?cards:[]).filter(card=>window.RAF_GIFT_WALLET?.belongs(card,account));
      const giftBalance=myCards.reduce((sum,card)=>sum+Math.max(0,Number(card.balance)||0),0);
      send('balance',{account:String(account.displayName||account.username||'قارئ').slice(0,50),points:Number(account.points)||0,credits:Number(account.creditBalance)||0,giftBalance});
    }catch(_){send('balance',{account:'',points:null,credits:null,giftBalance:null})}
  }
  Storage.prototype.setItem=function(key,value){
    const old=String(this.getItem(key));nativeSet.call(this,key,value);
    if(!suppress&&bootstrapped&&this===localStorage&&sharedKey(String(key))&&!mirroredKey(String(key))&&old!==String(value))send("delta",{key:String(key),value:String(value)});
    if(this===localStorage&&['el3rab-v2-customer-session','el3rab-v2-customer-accounts','el3rab-v2-site-data','el3rab-v2-account-gift-codes'].includes(String(key)))publishBalance();
  };
  Storage.prototype.removeItem=function(key){
    const existed=this.getItem(key)!==null;nativeRemove.call(this,key);
    if(!suppress&&bootstrapped&&this===localStorage&&existed&&sharedKey(String(key))&&!mirroredKey(String(key)))send("delta",{key:String(key),value:null});
  };
  window.addEventListener("message",event=>{
    if(event.source!==window.parent||event.origin!==parentOrigin||!event.data?.rafTest)return;
    const msg=event.data;
    if(msg.type==="bootstrap"){
      if(typeof msg.sessionId!=="string"||!msg.sessionId||typeof msg.snapshot!=="object"||!msg.snapshot)return;
      sessionStorage.setItem("raf-test-frame-active","1");
      sessionStorage.setItem("raf-test-parent-origin",parentOrigin);
      const previous=sessionStorage.getItem(bootKey);
      if(previous!==msg.sessionId){
        suppress=true;
        try{
          Object.keys(localStorage).filter(k=>/^el3rab-v2-/.test(k)||k==='raf-test-staff-published-notes-v1').forEach(k=>nativeRemove.call(localStorage,k));
          Object.keys(localStorage).filter(mirroredKey).forEach(k=>nativeRemove.call(localStorage,k));
          Object.entries(msg.snapshot).forEach(([k,v])=>{if(sharedKey(k)&&typeof v==="string")nativeSet.call(localStorage,k,v)});
          nativeSet.call(localStorage,dayKey,String(msg.days||0));
          sessionStorage.setItem(bootKey,msg.sessionId);
        }finally{suppress=false}
        if(window.RAF_TEST_MEDIA_CLEAR)Promise.resolve(window.RAF_TEST_MEDIA_CLEAR()).catch(()=>{}).finally(()=>location.reload());else location.reload();return;
      }
      bootstrapped=true;send("synced",{sessionId:msg.sessionId});publishBalance();
    }
    if(msg.type==='public-data-patch'&&typeof msg.value==='string'){
      suppress=true;
      try{const next=M.mergePublic(localStorage.getItem(M.KEY),msg.value);nativeSet.call(localStorage,M.KEY,next)}
      finally{suppress=false}
      window.dispatchEvent(new StorageEvent('storage',{key:M.KEY,newValue:localStorage.getItem(M.KEY),storageArea:localStorage}));
    }
    if(msg.type==="delta"&&sharedKey(String(msg.key||""))){
      suppress=true;
      try{if(msg.value===null)nativeRemove.call(localStorage,msg.key);else if(typeof msg.value==="string")nativeSet.call(localStorage,msg.key,msg.value)}finally{suppress=false}
      window.dispatchEvent(new StorageEvent("storage",{key:msg.key,newValue:msg.value,storageArea:localStorage}));
      if(["el3rab-v2-customer-accounts","el3rab-v2-site-data","el3rab-v2-account-gift-codes"].includes(String(msg.key)))publishBalance();
    }
    if(msg.type==='network'){applyNetwork(msg);}
    if(msg.type==="time"){
      nativeSet.call(localStorage,dayKey,String(msg.days||0));location.reload();
    }
    if(msg.type==="reset"){
      sessionStorage.removeItem(bootKey);
      if(window.RAF_TEST_MEDIA_CLEAR)Promise.resolve(window.RAF_TEST_MEDIA_CLEAR()).catch(()=>{}).finally(()=>location.reload());else location.reload();
    }
  });
  // Simulate network independently for this TEST origin/frame. Does NOT change LIVE connectivity.
  const networkKey='raf-test-network-p89';
  let offline=false,delayMs=0;
  try{const prev=JSON.parse(sessionStorage.getItem(networkKey)||'{}');offline=prev.offline===true;delayMs=Math.max(0,Math.min(3000,Number(prev.delayMs)||0))}catch(_){}
  function syncWorker(){try{navigator.serviceWorker?.controller?.postMessage({type:'raf-network-simulation',offline})}catch(_){}}
  function applyNetwork(next){
    offline=next.offline===true;delayMs=Math.max(0,Math.min(3000,Number(next.delayMs)||0));
    try{sessionStorage.setItem(networkKey,JSON.stringify({offline,delayMs}))}catch(_){}
    syncWorker();
    if(typeof Event==='function')window.dispatchEvent(new Event(offline?'offline':'online'));
    if(typeof CustomEvent==='function')window.dispatchEvent(new CustomEvent('raf:network-change',{detail:{offline,delayMs}}));
  }
  // Other app modules using navigator.onLine see the same simulated TEST connection state.
  try{
    const nativeOnline=navigator.onLine;
    Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>!offline&&nativeOnline});
  }catch(_){}
  const nativeFetch=typeof window.fetch==='function'?window.fetch.bind(window):null;
  if(nativeFetch)window.fetch=async function(input,init){
    let request=new Request(input,init);
    // Mark same-origin API calls so the server can refuse LIVE data inside TEST.
    if(request.url.startsWith(location.origin+'/api/')){
      const marked=new Headers(request.headers);marked.set('x-raf-test','1');
      request=new Request(request,{headers:marked});
    }
    if(offline){
      if(request.method==='GET'&&new URL(request.url).origin===location.origin&&typeof caches!=='undefined'){
        const hit=await caches.match(request,{ignoreSearch:true});if(hit)return hit;
      }
      throw new TypeError('Network offline in TEST screen');
    }
    if(delayMs)await new Promise(resolve=>setTimeout(resolve,delayMs));
    return nativeFetch(request);
  };
  // Fetch/XHR + service-worker-controlled resources share the same independent TEST setting.
  if(typeof XMLHttpRequest!=='undefined'){
    const xhrOpen=XMLHttpRequest.prototype.open,xhrSend=XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open=function(method,url,...rest){this.__rafRequestUrl=String(url);return xhrOpen.call(this,method,url,...rest)};
    XMLHttpRequest.prototype.send=function(...args){
      try{const u=String(this.__rafRequestUrl||'');if(u.startsWith('/api/')||u.startsWith(location.origin+'/api/'))this.setRequestHeader('x-raf-test','1')}catch(_){}
      if(offline){const target=this;queueMicrotask(()=>{target.dispatchEvent(new ProgressEvent('error'));target.dispatchEvent(new ProgressEvent('loadend'))});return}
      if(delayMs){setTimeout(()=>xhrSend.apply(this,args),delayMs);return}
      return xhrSend.apply(this,args);
    };
  }
  // Patch111: click latency per TEST pane, restricted to ordinary non-submit UI controls.
  // Never delays payment, submission, file pickers or authentication controls.
  let clickDelayMs=0;
  window.addEventListener('message',event=>{
    if(event.source!==window.parent||event.origin!==parentOrigin||!event.data?.rafTest||event.data.type!=='p111-click-delay')return;
    clickDelayMs=Math.max(0,Math.min(3000,Number(event.data.ms)||0));
  });
  document?.addEventListener?.('click',event=>{
    if(!clickDelayMs||!event.isTrusted||!window.RAF_TEST_MODE)return;
    const button=event.target.closest?.('button:not([type=submit]):not([type=reset])');
    if(!button||button.closest('#ownerAuthForm,form[id*=Payment],form[id*=payment],.raf-payment-resubmit')||button.disabled)return;
    event.preventDefault();event.stopImmediatePropagation();
    setTimeout(()=>{if(button.isConnected&&!button.disabled)button.click()},clickDelayMs);
  },true);
  window.RAF_TEST_NETWORK=Object.freeze({isOffline:()=>offline,delay:()=>delayMs,syncWorker});
  window.navigator?.serviceWorker?.addEventListener('controllerchange',syncWorker);
  applyNetwork({offline,delayMs});
  window.addEventListener("load",()=>{send("ready",{});publishBalance()});
})();
