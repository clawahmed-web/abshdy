(() => {
  "use strict";
  const databaseName = "el3rab-v2-media";
  const storeName = "files";
  function openDatabase(){
    return new Promise((resolve,reject)=>{
      if(!("indexedDB" in window)){reject(new Error("IndexedDB unavailable"));return}
      const request=indexedDB.open(databaseName,1);
      request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(storeName))db.createObjectStore(storeName)};
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error||new Error("Database error"));
    });
  }
  async function run(method,key,value){
    const db=await openDatabase();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(storeName,method==="get"?"readonly":"readwrite");
      const store=tx.objectStore(storeName);
      const request=method==="put"?store.put(value,key):method==="delete"?store.delete(key):store.get(key);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error||new Error("Storage error"));
      tx.oncomplete=()=>db.close();
      tx.onerror=()=>{db.close();reject(tx.error||new Error("Transaction error"))};
    });
  }
  window.EL3RAB_MEDIA={
    put:(key,blob)=>run("put",key,blob),
    get:key=>run("get",key),
    remove:key=>run("delete",key)
  };
})();
