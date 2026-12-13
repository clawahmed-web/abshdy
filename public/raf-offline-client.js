/* Patch 90: progressive public-asset pre-download while storefront is open; never queues orders offline. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_OFFLINE=api})(typeof globalThis==='undefined'?null:globalThis,function(root){
  'use strict';
  const CACHE='raf-public-cache-p127',BATCH_SIZE=16,INTERVAL_MS=10000,MAX_BYTES=200*1024*1024;
  const testOffline=()=>Boolean(root?.RAF_TEST_MODE&&root?.RAF_TEST_NETWORK?.isOffline?.());
  const isStorefront=()=>root?.location?.pathname==='/'||root?.location?.pathname==='/index.html';
  let serverUnavailable=false,queue=null,total=0,saved=0,savedBytes=0,skipped=0,pausedForQuota=false,busy=false,lastCheck=null;
  const isOffline=()=>testOffline()||root?.navigator?.onLine===false||serverUnavailable;
  const canCheckout=()=>!isOffline();
  function updateBadge(){
    if(!root?.document?.body)return;
    let el=root.document.getElementById('rafOfflineBanner');
    if(!el){el=root.document.createElement('aside');el.id='rafOfflineBanner';el.className='raf-offline-banner';el.setAttribute('role','status');root.document.body.appendChild(el)}
    el.hidden=!isOffline();
    el.textContent=isStorefront()
      ?'بدون اتصال بالخادم — تقدر تتصفح المحتوى المحفوظ وتضيف للسلة. تأكيد الطلب والدفع بعد عودة الاتصال.'
      :'تعذر الوصول للخادم — لوحة الإدارة وإتمام المعاملات يحتاجان اتصالًا بالخادم.';
  }
  function updateProgress(){
    if(!isStorefront()||root?.RAF_TEST_MODE||!root?.document?.body)return;
    let el=root.document.getElementById('rafOfflineProgress');
    if(!el){el=root.document.createElement('div');el.id='rafOfflineProgress';el.className='raf-offline-progress';el.setAttribute('role','status');el.setAttribute('aria-live','polite');root.document.body.appendChild(el)}
    el.hidden=false;
    if(!total){el.textContent='تجهيز حفظ العرض للاستخدام بدون إنترنت';return}
    if(pausedForQuota)el.textContent='توقف الحفظ: مساحة المتصفح غير كافية · محفوظ '+saved+'/'+total;
    else if(isOffline())el.textContent='الحفظ متوقف لحين عودة الاتصال · محفوظ '+saved+'/'+total;
    else if(!queue?.length){el.hidden=skipped===0;el.textContent=skipped?'تعذّر حفظ '+skipped+' من الملفات المتاحة':'';return}
    else el.textContent='حفظ ملفات العرض: '+saved+'/'+total+' · '+Math.round((saved/total)*100)+'%';
  }
  async function checkConnection(){
    if(testOffline()||root?.navigator?.onLine===false){lastCheck=false;updateBadge();updateProgress();return false}
    if(typeof root?.fetch!=='function'||!root?.location?.origin){lastCheck=false;return false}
    try{
      const response=await root.fetch('/raf-online-probe.txt?check='+Date.now(),{cache:'no-store',credentials:'omit'});
      serverUnavailable=!response.ok;
    }catch(_){serverUnavailable=true}
    lastCheck=!serverUnavailable;updateBadge();updateProgress();return lastCheck;
  }
  function publicEntry(row){
    if(!row||typeof row.url!=='string'||!/^\/[a-zA-Z0-9_./-]+$/.test(row.url)||row.url.includes('..'))return false;
    if(/\/(?:private|uploads|customer|orders|payment|identity|admin|checkout|otp)\//i.test(row.url))return false;
    return /\.(?:js|css|svg|png|jpe?g|webp|gif|woff2?)$/i.test(row.url)||row.url==='/index.html';
  }
  async function buildQueue(cache){
    const manifest=root?.RAF_OFFLINE_ASSETS;
    const entries=Array.isArray(manifest?.urls)?manifest.urls.filter(publicEntry):[];
    total=entries.length;
    const keys=await cache.keys();
    const existing=new Set(keys.map(req=>new URL(req.url).pathname));
    saved=entries.filter(row=>existing.has(row.url)).length;
    savedBytes=entries.filter(row=>existing.has(row.url)).reduce((sum,row)=>sum+(Number(row.size)||0),0);
    queue=entries.filter(row=>!existing.has(row.url)).map(row=>({...row,attempts:0}));
    skipped=0;updateProgress();
  }
  async function enoughSpace(size){
    if(savedBytes+size>MAX_BYTES)return false;
    try{
      const est=await root.navigator?.storage?.estimate?.();
      if(est?.quota&&est.usage!=null&&est.quota-est.usage<size+8*1024*1024)return false;
    }catch(_){}
    return true;
  }
  async function downloadOne(cache,row){
    const size=Number(row.size)||0;
    if(!(await enoughSpace(size))){pausedForQuota=true;return}
    try{
      const url=new URL(row.url,root.location.origin);
      const response=await root.fetch(url.href,{credentials:'omit',cache:'no-store',redirect:'error'});
      if(!response.ok||response.type==='opaque'||(Number(response.headers.get('content-length')||0)>5_000_000))throw new Error('unavailable public asset');
      const type=response.headers.get('content-type')||'';
      if(/text\/html/i.test(type)&&!row.url.endsWith('.html'))throw new Error('unexpected HTML response');
      if(/application\/json|application\/pdf/i.test(type)||response.headers.has('set-cookie'))throw new Error('private response');
      await cache.put(url.href,response.clone());saved++;savedBytes+=size;
    }catch(err){
      if(err?.name==='QuotaExceededError'){pausedForQuota=true;return}
      if(row.attempts<1&&!isOffline())queue.push({...row,attempts:row.attempts+1});
      else skipped++;
    }
  }
  async function prepareAssets(){
    if(busy||!isStorefront()||root?.RAF_TEST_MODE||!root?.caches?.open||!root?.document)return {saved:0};
    busy=true;
    try{
      if(!(await checkConnection()))return {saved};
      const cache=await root.caches.open(CACHE);
      if(queue===null)await buildQueue(cache);
      if(pausedForQuota||!queue.length){updateProgress();return {saved,remaining:queue.length}}
      // Small groups; every ~10 seconds, while the page is open, so visits resume naturally.
      const batch=queue.splice(0,BATCH_SIZE);
      for(let i=0;i<batch.length;i+=4){
        if(pausedForQuota||isOffline()){queue.unshift(...batch.slice(i));break}
        await Promise.all(batch.slice(i,i+4).map(row=>downloadOne(cache,row)));
      }
      updateProgress();return {saved,remaining:queue.length};
    }catch(_){return {saved}}
    finally{busy=false}
  }
  if(root?.addEventListener){
    for(const event of ['offline','online','raf:network-change','DOMContentLoaded'])root.addEventListener(event,updateBadge);
    root.addEventListener('load',()=>{
      updateBadge();
      if(root.location?.protocol!=='https:'&&!(root.location?.protocol==='http:'&&/^(localhost|127\.0\.0\.1)$/.test(root.location.hostname))){
        // HTTP on a non-local host cannot register service workers.
        return;
      }
      root.navigator?.serviceWorker?.register('/raf-offline-sw.js',{scope:'/'}).then(async()=>{
        if(root.RAF_TEST_NETWORK?.syncWorker)root.RAF_TEST_NETWORK.syncWorker();
        if(root.navigator?.serviceWorker&&!root.navigator.serviceWorker.controller){try{await root.navigator.serviceWorker.ready}catch(_){}}
        if(isStorefront()&&!root.RAF_TEST_MODE){
          prepareAssets().catch(()=>{});
          if(typeof root.setInterval==='function')root.setInterval(()=>{prepareAssets().catch(()=>{})},INTERVAL_MS);
        }else if(typeof root.setInterval==='function')root.setInterval(()=>{checkConnection().catch(()=>{})},INTERVAL_MS);
      }).catch(()=>{});
    });
  }
  return Object.freeze({isOffline,canCheckout,updateBadge,prepareAssets,checkConnection});
});
