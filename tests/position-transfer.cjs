const fs=require('node:fs'),path=require('node:path');
function runPositions(source){
 const start=source.indexOf(';(() => {'),end=source.indexOf(' F.tool(title')
 const store=new Map(),cache=new Map(),done={};let fail=null
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>{if(k===fail)throw Error('denied');store.set(k,v)},removeItem:k=>store.delete(k)}
 const F={all:[0,1],read(k,d){if(!cache.has(k))cache.set(k,d);return cache.get(k)},exam:{log:[],token(){},format:{}},experiments:[],labbook:{entries:[]},notes:{},cards:{all:[]},ui:{dispatchEvent(){}}}
 const core=new Function('F','id','D','labs','arCh','group','done','localStorage','i','wrong','save','Event','return '+source.slice(start+1,end)+' return {snapshot,prepare,commit};\n})()')(F,x=>'L'+x,[[],[]],[],[],()=>0,done,localStorage,0,{},()=>{},function(){})
 const pos=F.read('positions',{}),row={id:'L0',position:.75},input=studyPositions=>({...core.snapshot(),studyPositions})
 const assert=(v,l)=>{if(!v)throw Error(l)};let n=0
 const check=(label,fn)=>{for(const k of Object.keys(pos))delete pos[k];store.clear();fn();n++}
 check('export stable IDs and zero',()=>{pos[0]=0;pos[1]=1;assert(JSON.stringify(core.snapshot().studyPositions)===JSON.stringify([{id:'L0',position:0},{id:'L1',position:1}]),'export')})
 check('preview and commit preserve reference',()=>{const p=core.prepare(input([row]));assert(p.changes===1&&!Object.hasOwn(pos,0),'preview');core.commit(p.next);assert(pos[0]===.75&&JSON.parse(store.get('study2.positions'))[0]===.75,'commit')})
 check('conflict preserves local zero and explicit choice updates',()=>{pos[0]=0;const raw=input([row]),p=core.prepare(raw);assert(!p.changes&&p.review[0].kind==='position','conflict');const q=core.prepare(raw,new Map([[p.review[0].key,'file']]));assert(q.changes===1&&pos[0]===0,'choice');core.commit(q.next);assert(!core.prepare(raw).changes&&!core.prepare(raw).review.length,'repeat')})
 check('zero import accepted',()=>{const p=core.prepare(input([{...row,position:0}]));assert(p.changes===1&&p.next.studyPositions[0]===0,'zero')})
 check('legacy retains positions',()=>{pos[0]=.1;const raw=core.snapshot();delete raw.studyPositions;const p=core.prepare(raw);assert(!p.changes&&!Object.hasOwn(p.next,'studyPositions'),'legacy')})
 check('unknown lesson skipped',()=>{assert(!core.prepare(input([{...row,id:'unknown'}])).changes,'unknown')})
 check('invalid or duplicate rejects atomically',()=>{for(const v of [null,[{...row,position:-1}],[{...row,position:1.1}],[{...row,position:'0.5'}],[row,row]]){let ok=false;try{core.prepare(input(v))}catch{ok=true}assert(ok&&!Object.keys(pos).length,'invalid')}})
 check('storage failure rolls back',()=>{const p=core.prepare(input([row]));fail='study2.positions';let ok=false;try{core.commit(p.next)}catch{ok=true}finally{fail=null}assert(ok&&!Object.keys(pos).length&&!store.size,'rollback')})
 return n
}
console.log(runPositions(fs.readFileSync(path.join(__dirname,'..','transfer.js'),'utf8'))+' checks passed');
