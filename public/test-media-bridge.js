/* TEST-only media relay: uploaded images and PDFs are copied into TEST on demand.
   The LIVE media database is never written or deleted by the TEST control. */
(() => {
  'use strict';
  if (!window.RAF_TEST_MODE || !window.EL3RAB_MEDIA || window.top === window) return;
  const parentOrigin = (()=>{try {return new URL(document.referrer).origin} catch (_) {return ''}})();
  if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(parentOrigin))return;
  const native={...window.EL3RAB_MEDIA};
  const waiting=new Map();let counter=0;
  const notify=(type,details={})=>window.parent.postMessage({rafTest:true,type,...details},parentOrigin);
  const allowKey=key=>typeof key==='string'&&key.length>0&&key.length<=500;
  const clear=()=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('el3rab-v2-media',1);
    request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('files'))db.createObjectStore('files')};
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction('files','readwrite');
      tx.objectStore('files').clear();
      tx.oncomplete=()=>{db.close();resolve()};
      tx.onerror=()=>{db.close();reject(tx.error)};
    };
  });
  window.RAF_TEST_MEDIA_CLEAR=clear;
  window.EL3RAB_MEDIA={
    ...native,
    async put(key,blob) {
      const result=await native.put(key,blob);
      if(allowKey(key)&&blob instanceof Blob)notify('media-put',{key,blob});
      return result;
    },
    async remove(key) {
      const result=await native.remove(key);
      if(allowKey(key))notify('media-remove',{key});
      return result;
    },
    async get(key) {
      const local=await native.get(key);
      if(local!==undefined&&local!==null||!allowKey(key))return local;
      const id='m'+(++counter);
      return new Promise(resolve=>{
        const timeout=setTimeout(()=>{waiting.delete(id);resolve(undefined)},5000);
        waiting.set(id,{resolve,timeout,key});
        notify('media-need',{key,requestId:id});
      });
    }
  };
  window.addEventListener('message',async event=>{
    if(event.source!==window.parent||event.origin!==parentOrigin||!event.data?.rafTest)return;
    const msg=event.data;
    if(msg.type==='media-value'&&typeof msg.requestId==='string'){
      const pending=waiting.get(msg.requestId);
      if(!pending||pending.key!==msg.key)return;
      waiting.delete(msg.requestId);clearTimeout(pending.timeout);
      if(msg.blob instanceof Blob){try{await native.put(msg.key,msg.blob)}catch(_){}}
      pending.resolve(msg.blob instanceof Blob?msg.blob:undefined);
    }
    if(msg.type==='media-fill'&&allowKey(msg.key)&&msg.blob instanceof Blob){
      try{await native.put(msg.key,msg.blob)}catch(_){}
    }
    if(msg.type==='media-erase'&&allowKey(msg.key)){
      try{await native.remove(msg.key)}catch(_){}
    }
  });
})();
