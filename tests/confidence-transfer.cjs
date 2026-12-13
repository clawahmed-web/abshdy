const fs=require('node:fs'),path=require('node:path');
function runConfidence(source){
 const start=source.indexOf(';(() => {'),end=source.indexOf(' F.tool(title')
 const store=new Map(),cache=new Map(),done={}
 let fail=null
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>{if(k===fail)throw Error('denied');store.set(k,v)},removeItem:k=>store.delete(k)}
 const F={all:[0,1],read(k,d){if(!cache.has(k))cache.set(k,d);return cache.get(k)},exam:{log:[],token(){},format:{}},experiments:[],labbook:{entries:[]},notes:{},cards:{all:[]},ui:{dispatchEvent(){}}}
 const core=new Function('F','id','D','labs','arCh','group','done','localStorage','i','wrong','save','Event','return '+source.slice(start+1,end)+' return {snapshot,prepare,commit};\n})()')(F,x=>'L'+x,[[],[]],[],[],()=>0,done,localStorage,0,{},()=>{},function(){})
 const confidence=F.read('confidence',{}),row={id:'L0',value:0},input=studyConfidence=>({...core.snapshot(),studyConfidence})
 const assert=(v,l)=>{if(!v)throw Error(l)}
 let n=0;const check=(label,fn)=>{for(const k of Object.keys(confidence))delete confidence[k];store.clear();fn();n++}
 check('export uses stable IDs and retains zero',()=>{confidence[0]=0;confidence[1]=2;assert(JSON.stringify(core.snapshot().studyConfidence)==='[{"id":"L0","value":0},{"id":"L1","value":2}]','export')})
 check('new rating preview is nonmutating, commit preserves reference',()=>{const p=core.prepare(input([row]));assert(p.changes===1&&!Object.hasOwn(confidence,0)&&p.next.studyConfidence[0]===0,'preview');core.commit(p.next);assert(confidence[0]===0&&JSON.parse(store.get('study2.confidence'))[0]===0,'save')})
 check('existing rating wins even zero',()=>{confidence[0]=0;assert(!core.prepare(input([{...row,value:2}])).changes,'local')})
 check('repeat is idempotent',()=>{const raw=input([row]);core.commit(core.prepare(raw).next);assert(!core.prepare(raw).changes,'repeat')})
 check('unknown lesson skipped',()=>{assert(!core.prepare(input([{...row,id:'missing'}])).changes,'unknown')})
 check('legacy leaves confidence unchanged',()=>{confidence[0]=1;const raw=core.snapshot();delete raw.studyConfidence;const p=core.prepare(raw);assert(!p.changes&&!Object.hasOwn(p.next,'studyConfidence'),'legacy')})
 check('invalid values or duplicates rejected without mutation',()=>{for(const v of [null,[{...row,value:3}],[{...row,value:'0'}],[row,row]]){let ok=false;try{core.prepare(input(v))}catch{ok=true}assert(ok&&!Object.keys(confidence).length,'invalid')}})
 check('failed write preserves storage and memory',()=>{const p=core.prepare(input([row]));fail='study2.confidence';let ok=false;try{core.commit(p.next)}catch{ok=true}finally{fail=null}assert(ok&&!Object.keys(confidence).length&&!store.size,'rollback')})
 return n
}
console.log(runConfidence(fs.readFileSync(path.join(__dirname,'..','transfer.js'),'utf8'))+' checks passed');
