const fs=require('node:fs'),path=require('node:path');
function runSchedules(source){
 const start=source.indexOf(';(() => {'),end=source.indexOf(' F.tool(title')
 const store=new Map(),cache=new Map(),done={}
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
 const F={all:[0],read(k,d){if(!cache.has(k))cache.set(k,d);return cache.get(k)},exam:{log:[],token(){},format:{}},experiments:[],labbook:{entries:[]},notes:{},cards:{all:[]},ui:{dispatchEvent(){}}}
 const core=new Function('F','id','D','labs','arCh','group','done','localStorage','i','wrong','save','Event','return '+source.slice(start+1,end)+' return {snapshot,prepare,commit};\n})()')(F,x=>'L'+x,[[]],[],[],()=>0,done,localStorage,0,{},()=>{},function(){})
 const mine={j:0,a:'Q',b:'A',box:4,due:1800000000000,tries:8,misses:1,created:1600000000000}
 const incoming={id:'L0',front:'Q',back:'A',box:2,due:1700000000000,tries:3,misses:1}
 const input=c=>({...core.snapshot(),cards:[c]})
 const reset=()=>F.cards.all.splice(0,F.cards.all.length,{...mine})
 const assert=(v,l)=>{if(!v)throw Error(l)}
 let n=0;const check=(label,fn)=>{reset();fn();n++}
 check('preview and local default',()=>{const p=core.prepare(input(incoming));assert(p.review.length===1&&p.review[0].kind==='schedule'&&p.next.cards[0].box===4&&!p.changes,'preview')})
 check('explicit replacement preserves answer and creation',()=>{const raw=input(incoming),key=core.prepare(raw).review[0].key,p=core.prepare(raw,new Map([[key,'file']]));assert(p.changes===1&&p.next.cards[0].b==='A'&&p.next.cards[0].box===2&&p.next.cards[0].created===mine.created&&F.cards.all[0].box===4,'replace');core.commit(p.next);assert(core.prepare(raw).changes===0&&core.prepare(raw).review.length===0,'repeat')})
 check('partial imported review clears stale counters',()=>{const raw=input({id:'L0',front:'Q',back:'A',box:0}),key=core.prepare(raw).review[0].key,p=core.prepare(raw,new Map([[key,'file']]));assert(p.next.cards[0].box===0&&!Object.hasOwn(p.next.cards[0],'due')&&!Object.hasOwn(p.next.cards[0],'tries'),'partial')})
 check('old backup never erases existing review',()=>{const p=core.prepare(input({id:'L0',front:'Q',back:'A'}));assert(!p.changes&&!p.review.length&&p.next.cards[0].box===4,'legacy')})
 check('equal review does not prompt',()=>{const p=core.prepare(input({...incoming,box:4,due:mine.due,tries:8,misses:1}));assert(!p.changes&&!p.review.length,'equal')})
 check('answer mismatch remains separate',()=>{const p=core.prepare(input({...incoming,back:'B'}));assert(p.review.length===1&&p.review[0].kind==='card','answer')})
 return n
}
console.log(runSchedules(fs.readFileSync(path.join(__dirname,'..','transfer.js'),'utf8'))+' checks passed');
