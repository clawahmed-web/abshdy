/* Patch 98: deterministic convergence for TEAM notes in the isolated TEST simulator. */
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.RAF_TEST_NOTES_STATE=api})(typeof window!=='undefined'?window:globalThis,()=>{'use strict';
const KEY='raf-test-staff-published-notes-v1';
const MAX=250;
function normalize(raw){let items;try{items=typeof raw==='string'?JSON.parse(raw):raw}catch(_){items=[]}
  if(!Array.isArray(items))return [];
  const rows=new Map();
  for(const item of items){
    if(!item||typeof item!=='object'||typeof item.id!=='string'||!/^note-[\w-]{3,100}$/.test(item.id))continue;
    const rec={id:item.id,title:String(item.title||'').slice(0,100),text:String(item.text||'').slice(0,5000),by:String(item.by||'').slice(0,100),actorId:String(item.actorId||'').slice(0,120),at:String(item.at||'').slice(0,60)};
    if(!rec.text.trim()||!Number.isFinite(Date.parse(rec.at)))continue;
    if(!rows.has(rec.id))rows.set(rec.id,rec);
  }
  return Array.from(rows.values()).sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id)).slice(-MAX);
}
function merge(a,b){return JSON.stringify(normalize([...normalize(a),...normalize(b)]));}
return Object.freeze({KEY,MAX,normalize,merge});
});
