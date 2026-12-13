/* Patch 89: contextual *public content* translation cache; never submit customer PII.
   Existing admin-edited English is authoritative. Machine output requires editorial review. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_PUBLIC_TRANSLATE=api})(typeof globalThis==='undefined'?null:globalThis,function(root){
  'use strict';
  const PREFIX='raf-translation-cache-v1:ar:en:';
  const candidates=new Map(),pending=new Set();let started=false,failed=0,queue=[];
  const isOffline=()=>root?.RAF_OFFLINE?.isOffline?.()||root?.navigator?.onLine===false;
  const safeText=s=>{const v=String(s||'').trim();return v.length>=3&&v.length<=350&&/[\u0600-\u06ff]/.test(v)&&!/@|https?:\/\/|\b01\d{9}\b|\b\d{8,}\b/.test(v)};
  function add(ar,en='') {const text=String(ar||'').trim();if(!safeText(text)||String(en||'').trim())return; candidates.set(text,true)}
  function collect(){
    let data;try{data=JSON.parse(root?.localStorage?.getItem('el3rab-v2-site-data')||'null')}catch(_){return []}
    if(!data||typeof data!=='object')return [];
    // Explicit allowlist: only public catalog, shelves, services and journey; never accounts/orders/messages.
    const publicLists=[data.products,data.settings?.customSections,data.sections,data.settings?.rafServiceCards,data.settings?.rafawyJourneyEntries];
    for(const list of publicLists){if(!Array.isArray(list))continue;for(const item of list){if(!item||typeof item!=='object')continue;
      add(item.titleAr||item.title,item.titleEn);add(item.nameAr||item.name,item.nameEn);
      add(item.descriptionAr||item.description,item.descriptionEn);
    }}
    return Array.from(candidates.keys());
  }
  function getCached(ar){const key=PREFIX+encodeURIComponent(String(ar||'').trim());try{return root?.localStorage?.getItem(key)||''}catch(_){return ''}}
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function process(){
    while(queue.length){
      if(isOffline()||failed>=3){started=false;return}
      const text=queue.shift();if(!text||getCached(text))continue;
      try{
        let result;
        // A future private backend can provide a higher quality, context-aware translator;
        // keys/tokens must never be placed in client JS.
        if(typeof root?.RAF_CONTEXT_TRANSLATION_PROVIDER?.translatePublic==='function')result=await root.RAF_CONTEXT_TRANSLATION_PROVIDER.translatePublic(text,{context:'public bookshop catalog'});
        else result=await root?.RAF_ONLINE_TRANSLATE?.translate(text,'ar','en');
        if(result&&String(result).trim()){
          try{root.localStorage.setItem(PREFIX+encodeURIComponent(text),String(result).trim())}catch(_){}
          root?.dispatchEvent?.(new Event('raf:public-translation-ready'));
        }
      }catch(_){failed++}
      await sleep(900); // avoid rate limiting free providers
    }
    started=false;
  }
  function warm(){
    if(isOffline())return 0;
    collect();
    for(const text of candidates.keys())if(!getCached(text)&&!pending.has(text)){pending.add(text);queue.push(text)}
    if(queue.length&&!started){started=true;process()}
    return queue.length;
  }
  function lookup(text){const value=String(text||'').trim();if(!candidates.has(value))return '';return getCached(value)}
  function known(text){return candidates.has(String(text||'').trim())}
  if(root?.addEventListener){root.addEventListener('load',()=>{warm()});root.addEventListener('online',warm);root.addEventListener('raf:network-change',()=>{if(!isOffline())warm()})}
  return Object.freeze({collect,warm,lookup,known,getCached,add});
});
