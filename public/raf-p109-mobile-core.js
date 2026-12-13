/* Patch 109 — selected mobile enhancements only. Pure helpers for repeatable tests. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_P109_MOBILE_CORE=api})(typeof window==='undefined'?null:window,function(){'use strict';
 const HISTORY_KEY='raf-p109-recent-searches-v1',PREF_KEY='raf-p109-remember-searches-v1',LAYOUT_KEY='raf-p109-catalog-columns-v1',RETURN_KEY='raf-p109-return-catalog-v1';
 function normalizeHistory(raw){const arr=Array.isArray(raw)?raw:[];const seen=new Set();return arr.map(s=>String(s||'').trim().replace(/\s+/g,' ').slice(0,70)).filter(s=>{const k=s.toLocaleLowerCase('ar');if(!s||seen.has(k))return false;seen.add(k);return true}).slice(0,8)}
 function addSearch(history,query){return normalizeHistory([query,...normalizeHistory(history)])}
 function validLayout(value){return value==='one'||value==='two'?value:'two'}
 function matchTitle(value,query){return String(value||'').normalize('NFKC').toLocaleLowerCase('ar').includes(String(query||'').normalize('NFKC').toLocaleLowerCase('ar'))}
 function safeLink(url){try{const value=String(url||'').trim();if(value.startsWith('/')&&!value.startsWith('//'))return value;if(value.startsWith('#')&&/^#[\w-]+$/.test(value))return value;return null}catch{return null}}
 function safeReturn(raw){if(!raw||typeof raw!=='object')return null;const path=String(raw.path||'');if(!/^\/(?:\?|$)/.test(path)&&path!=='/')return null;if(!path.includes('page=catalog'))return null;const y=Number(raw.y);if(!Number.isFinite(y)||y<0||y>200000)return null;const at=Number(raw.at);if(!Number.isFinite(at)||Date.now()-at>30*60*1000)return null;return{path,y,at}}
 return Object.freeze({HISTORY_KEY,PREF_KEY,LAYOUT_KEY,RETURN_KEY,normalizeHistory,addSearch,validLayout,matchTitle,safeLink,safeReturn});
});
