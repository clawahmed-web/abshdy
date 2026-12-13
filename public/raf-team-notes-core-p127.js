/* Patch 127: safe, TEST-isolated team pinboard primitives. Public bulletins are explicit opt-in. */
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_TEAM_NOTES_CORE=api})(typeof window!=='undefined'?window:globalThis,()=>{'use strict';
 const now=()=>new Date().toISOString();
 const id=(prefix='note')=>prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
 const keys=test=>({team:(test?'raf-test-':'')+'raf-team-pinboard-p127',copies:(test?'raf-test-':'')+'raf-team-note-copies-p127',history:(test?'raf-test-':'')+'raf-team-note-history-p127',chat:(test?'raf-test-':'')+'raf-team-chat-p127',public:(test?'raf-test-':'')+'raf-public-bulletins-p127'});
 const trunc=(v,n)=>String(v??'').slice(0,n);
 const cleanNote=row=>({id:trunc(row.id||id(),120),title:trunc(row.title,100),text:trunc(row.text,5000),work:trunc(row.work,1500),reference:row.reference&&typeof row.reference==='object'?{title:trunc(row.reference.title,150),url:trunc(row.reference.url,700),image:trunc(row.reference.image,450000)}:null,image:trunc(row.image,450000),author:trunc(row.author,120),actorId:trunc(row.actorId,150),at:trunc(row.at||now(),50),visibility:row.visibility==='public'?'public':'team',section:trunc(row.section,100),placement:['start','end','left','right','free'].includes(row.placement)?row.placement:'start',x:Math.max(5,Math.min(95,Number(row.x)||50)),y:Math.max(5,Math.min(95,Number(row.y)||20))});
 function cloneAsPage(note){const source=cleanNote(note);return{title:('نسخة من: '+(source.title||'نوتة زميل')).slice(0,100),reference:source.reference,image:source.image,source:{id:source.id,author:source.author,at:source.at},text:[source.text,source.work?'ما تم: '+source.work:'',source.reference?.url?'المنتج المرتبط: '+source.reference.url:'','المصدر: '+source.author,'تاريخ النشر: '+source.at,'معرّف الأصل: '+source.id].filter(Boolean).join('\n\n').slice(0,5000),type:'note',items:[]};}
 function copyOnce(rows,history,note,actor){const source=cleanNote(note),person=trunc(actor.id,150);if(!person)return{ok:false,reason:'actor'};const previous=history.some(x=>x.noteId===source.id&&x.actorId===person);if(previous)return{ok:false,reason:'already-copied'};const entry={id:id('copy'),noteId:source.id,actorId:person,by:trunc(actor.name,120),at:now()};return{ok:true,history:[...history,entry].slice(-3000),copies:[...rows,{...cloneAsPage(source),copyId:entry.id,actorId:person,sourceId:source.id,at:entry.at}].slice(-1000),entry}}

 function mergeRows(a,b,max=500){
  const parse=v=>{try{const r=typeof v==='string'?JSON.parse(v||'[]'):v;return Array.isArray(r)?r:[]}catch{return[]}};
  const map=new Map();
  for(const row of [...parse(a),...parse(b)]){
   if(!row||typeof row!=='object'||typeof row.id!=='string'||row.id.length>120)continue;
   const compound=row.noteId&&row.actorId?'by:'+row.noteId+':'+row.actorId:row.sourceId&&row.actorId?'source:'+row.sourceId+':'+row.actorId:row.id;
   if(!map.has(compound))map.set(compound,row);
  }
  return JSON.stringify([...map.values()].sort((x,y)=>String(x.at||'').localeCompare(String(y.at||''))||String(x.id).localeCompare(String(y.id))).slice(-max));
 }
 const safeUrl=(input,base='http://localhost/')=>{try{const val=new URL(input,base);const origin=new URL(base).origin;return(val.origin===origin&&['http:','https:'].includes(val.protocol))?val.pathname+val.search+val.hash:''}catch{return''}};
 return Object.freeze({id,now,keys,trunc,cleanNote,cloneAsPage,copyOnce,mergeRows,safeUrl});
});
