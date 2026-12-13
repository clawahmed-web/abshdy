const fs=require('node:fs'),path=require('node:path');
function runTasks(source){
 const start=source.indexOf(';(() => {'),end=source.indexOf(' F.tool(title')
 const store=new Map(),cache=new Map(),done={}
 let fail=null
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>{if(k===fail)throw Error('denied');store.set(k,v)},removeItem:k=>store.delete(k)}
 const F={all:[0,1],read(k,d){if(!cache.has(k))cache.set(k,d);return cache.get(k)},exam:{log:[],token(){},format:{}},experiments:[],labbook:{entries:[]},notes:{},cards:{all:[]},ui:{dispatchEvent(){}}}
 const core=new Function('F','id','D','labs','arCh','group','done','localStorage','i','wrong','save','Event','return '+source.slice(start+1,end)+' return {snapshot,prepare,commit};\n})()')(F,x=>'L'+x,[[],[]],[],[],()=>0,done,localStorage,0,{},()=>{},function(){})
 const tasks=F.read('tasks',[]),row={id:'L0',text:'Read',checked:false},input=studyTasks=>({...core.snapshot(),studyTasks})
 const assert=(v,l)=>{if(!v)throw Error(l)}
 let n=0;const check=(label,fn)=>{tasks.length=0;store.clear();fn();n++}
 check('export uses stable lesson ID',()=>{tasks.push({j:1,text:'Review',checked:true});assert(JSON.stringify(core.snapshot().studyTasks)==='[{"id":"L1","text":"Review","checked":true}]','export')})
 check('merge new tasks without preview mutation',()=>{const p=core.prepare(input([row]));assert(p.changes===1&&tasks.length===0&&p.next.studyTasks[0].j===0,'preview');core.commit(p.next);assert(tasks.length===1&&JSON.parse(store.get('study2.tasks')).length===1,'saved')})
 check('completed state is not lost',()=>{tasks.push({j:0,text:'Read',checked:true});assert(!core.prepare(input([row])).changes,'keep done')})
 check('completion imported once',()=>{tasks.push({j:0,text:'Read',checked:false});const raw=input([{...row,checked:true},{...row,checked:true}]),p=core.prepare(raw);assert(p.changes===1&&!tasks[0].checked,'preview');core.commit(p.next);assert(tasks[0].checked&&!core.prepare(raw).changes,'idempotent')})
 check('same text on distinct lessons is not duplicate',()=>{assert(core.prepare(input([row,{...row,id:'L1'}])).next.studyTasks.length===2,'lesson identity')})
 check('unknown lesson skipped',()=>{assert(!core.prepare(input([{...row,id:'missing'}])).changes,'unknown')})
 check('legacy leaves tasks unchanged',()=>{tasks.push({j:0,text:'Read',checked:true});const raw=core.snapshot();delete raw.studyTasks;const p=core.prepare(raw);assert(!p.changes&&!Object.hasOwn(p.next,'studyTasks'),'legacy')})
 check('reject bad input atomically',()=>{for(const v of [null,[{...row,checked:'yes'}],[{...row,text:' '}],[{...row,text:'x'.repeat(50001)}]]){let ok=false;try{core.prepare(input(v))}catch{ok=true}assert(ok&&tasks.length===0,'invalid')}})
 check('failed storage write preserves previous data',()=>{const p=core.prepare(input([row]));fail='study2.tasks';let ok=false;try{core.commit(p.next)}catch{ok=true}finally{fail=null}assert(ok&&tasks.length===0&&store.size===0,'rollback')})
 return n
}
console.log(runTasks(fs.readFileSync(path.join(__dirname,'..','transfer.js'),'utf8'))+' checks passed');
