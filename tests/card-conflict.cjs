const fs=require('node:fs'),path=require('node:path');
function runConflicts(source){
 const start=source.indexOf(';(() => {'),end=source.indexOf(' F.tool(title')
 const store=new Map(),cache=new Map(),done={}
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
 const F={all:[0],read(k,d){if(!cache.has(k))cache.set(k,d);return cache.get(k)},exam:{log:[],token(){},format:{}},experiments:[],labbook:{entries:[]},notes:{0:'local note'},cards:{all:[]},ui:{dispatchEvent(){}}}
 const core=new Function('F','id','D','labs','arCh','group','done','localStorage','i','wrong','save','Event','return '+source.slice(start+1,end)+' return {snapshot,prepare,commit};\n})()')(F,x=>'L'+x,[[]],[],[],()=>0,done,localStorage,0,{},()=>{},function(){})
 const mine={j:0,a:'Q',b:'A',box:4,due:1800000000000,tries:8,misses:1}
 const incoming={id:'L0',front:'Q',back:'B',box:2,due:1700000000000,tries:3,misses:1}
 const input=c=>({...core.snapshot(),cards:[c]})
 const reset=()=>F.cards.all.splice(0,F.cards.all.length,{...mine})
 const assert=(v,l)=>{if(!v)throw Error(l)}
 let n=0;const check=(label,fn)=>{reset();fn();n++}
 check('preview and local default',()=>{const p=core.prepare(input(incoming));assert(p.review.length===1&&p.review[0].kind==='card'&&p.review[0].question==='Q'&&p.next.cards[0].b==='A'&&!p.changes,'preview')})
 check('explicit replacement imports matching review',()=>{const raw=input(incoming),key=core.prepare(raw).review[0].key,p=core.prepare(raw,new Map([[key,'file']]));assert(p.changes===1&&p.next.cards[0].b==='B'&&p.next.cards[0].box===2&&F.cards.all[0].b==='A','replace');core.commit(p.next);assert(core.prepare(raw).changes===0&&core.prepare(raw).review.length===0,'repeat')})
 check('legacy answer clears incompatible schedule',()=>{const raw=input({id:'L0',front:'Q',back:'B'}),key=core.prepare(raw).review[0].key,p=core.prepare(raw,new Map([[key,'file']]));assert(p.next.cards[0].b==='B'&&!Object.hasOwn(p.next.cards[0],'due')&&!Object.hasOwn(p.next.cards[0],'tries'),'reset')})
 check('note and card decisions independent',()=>{const raw=input(incoming);raw.lessons[0].note='remote note';const p=core.prepare(raw),card=p.review.find(r=>r.kind==='card');assert(p.review.length===2,'two conflicts');const next=core.prepare(raw,new Map([[0,'file'],[card.key,'local']]));assert(next.next.notes[0]==='remote note'&&next.next.cards[0].b==='A','independent')})
 check('unrecognized choice keeps local',()=>{const raw=input(incoming),key=core.prepare(raw).review[0].key;assert(!core.prepare(raw,new Map([[key,'both']])).changes,'invalid choice')})
 check('matching answer has no answer conflict',()=>{const p=core.prepare(input({...incoming,back:'A'}));assert(p.review.every(r=>r.kind!=='card'),'matching')})
 return n
}
console.log(runConflicts(fs.readFileSync(path.join(__dirname,'..','transfer.js'),'utf8'))+' checks passed');
