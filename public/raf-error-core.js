/* Patch 105 — lightweight privacy-preserving UI error report. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_ERROR_CORE=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const LIMIT=200;const clean=(input,max=250)=>String(input??'').replace(/(?:https?:\/\/[^\s?#]+)\?[^\s\n]+/gi,'[URL with query removed]').replace(/\b(?:password|token|secret|email|authorization|cookie)\s*[:=]\s*[^\s,;]+/gi,'[redacted]').replace(/\b[\w.%+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g,'[email]').replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,max);
const fingerprint=r=>[r.type,r.source,r.line,r.message].map(x=>clean(x,90)).join('|');
function record(rows,event){const now=new Date().toISOString();const row={id:'err-'+Date.now()+'-'+Math.random().toString(36).slice(2,9),time:now,type:['javascript','promise','resource','network','manual','performance'].includes(event.type)?event.type:'javascript',level:['error','warning','info'].includes(event.level)?event.level:'error',message:clean(event.message,500),source:clean(event.source,350),line:Math.max(0,Number(event.line)||0),column:Math.max(0,Number(event.column)||0),stack:clean(event.stack,1200),page:clean(event.page,100),status:'open',count:1,lastSeen:now};
 const list=(Array.isArray(rows)?rows:[]).slice(-LIMIT);const hash=fingerprint(row),last=[...list].reverse().find(x=>x.status==='open'&&fingerprint(x)===hash);if(last){last.count=(Number(last.count)||1)+1;last.lastSeen=now;return list}
 list.push(row);return list.slice(-LIMIT)}
function filter(rows,{q='',level='',type='',status='',from='',to=''}={}){const term=String(q).trim().toLocaleLowerCase();return rows.filter(r=>(!term||[r.message,r.source,r.page,r.stack].some(v=>String(v).toLocaleLowerCase().includes(term)))&&(!level||r.level===level)&&(!type||r.type===type)&&(!status||r.status===status)&&(!from||r.time.slice(0,10)>=from)&&(!to||r.time.slice(0,10)<=to)).sort((a,b)=>String(b.lastSeen||b.time).localeCompare(String(a.lastSeen||a.time)))}
function resolve(rows,id){return rows.map(r=>r.id===id?{...r,status:'resolved'}:r)}
function count(rows){return {total:rows.length,open:rows.filter(r=>r.status==='open').length,resolved:rows.filter(r=>r.status==='resolved').length,repeat:rows.reduce((n,r)=>n+(r.count||1)-1,0)}}
function csv(rows){const keys=['time','level','type','message','source','line','column','page','status','count'];return [keys.join(','),...rows.map(r=>keys.map(k=>'"'+String(r[k]??'').replaceAll('"','""')+'"').join(','))].join('\r\n')}
return {LIMIT,clean,record,filter,resolve,count,csv,fingerprint};
});
