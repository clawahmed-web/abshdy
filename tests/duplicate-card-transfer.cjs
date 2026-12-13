const fs=require('node:fs'),path=require('node:path');
function runDuplicateCards(source){
 const start=source.indexOf(';(() => {'),end=source.indexOf(' F.tool(title')
 const store=new Map(),cache=new Map(),done={}
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
 const F={all:[0,1],read(k,d){if(!cache.has(k))cache.set(k,d);return cache.get(k)},remember(k,v){cache.set(k,v)},exam:{log:[],token(){},format:{}},experiments:[],labbook:{entries:[]},notes:{},cards:{all:[]},ui:{dispatchEvent(){}}}
 const core=new Function('F','id','D','labs','arCh','group','done','localStorage','i','wrong','save','Event','return '+source.slice(start+1,end)+' return {snapshot,prepare,commit};\n})()')(F,x=>'L'+x,[[],[]],[],[],()=>0,done,localStorage,0,{},()=>{},function(){})
 const row={id:'L0',front:'Question',back:'First answer'},other={...row,back:'Different answer'}
 const input=cards=>({...core.snapshot(),cards})
 const assert=(v,l)=>{if(!v)throw Error(l)};let n=0
 const check=(label,fn)=>{F.cards.all.length=0;store.clear();fn();n++}
 check('duplicate new question does not create synthetic conflict',()=>{const p=core.prepare(input([row,other]));assert(p.changes===1&&!p.review.length&&p.next.cards.length===1&&p.next.cards[0].b==='First answer','new')})
 check('existing card creates one conflict with first imported answer',()=>{F.cards.all.push({j:0,a:row.front,b:'Local'});const raw=input([row,other]),p=core.prepare(raw);assert(!p.changes&&p.review.length===1&&p.review[0].incoming===row.back,'preview');const q=core.prepare(raw,new Map([[p.review[0].key,'file']]));assert(q.changes===1&&q.next.cards[0].b===row.back&&F.cards.all[0].b==='Local','choice');core.commit(q.next);assert(!core.prepare(raw).changes&&!core.prepare(raw).review.length,'repeat')})
 check('duplicate schedule cannot override chosen first schedule',()=>{F.cards.all.push({j:0,a:row.front,b:row.back,box:1,due:1700000000000});const raw=input([{...row,box:2,due:1800000000000},{...row,box:4,due:1900000000000}]),p=core.prepare(raw);assert(p.review.length===1,'one');const q=core.prepare(raw,new Map([[p.review[0].key,'file']]));assert(q.next.cards[0].box===2,'first')})
 check('same question in separate lessons is independent',()=>{const p=core.prepare(input([row,{...other,id:'L1'}]));assert(p.changes===2&&p.next.cards.length===2,'distinct')})
 check('malformed duplicate still rejected',()=>{let ok=false;try{core.prepare(input([row,{...other,box:99}]))}catch{ok=true}assert(ok&&!F.cards.all.length,'invalid')})
 check('identical duplicate import is idempotent',()=>{const raw=input([row,row]),p=core.prepare(raw);core.commit(p.next);assert(!core.prepare(raw).changes&&F.cards.all.length===1,'repeat')})
 return n
}
console.log(runDuplicateCards(fs.readFileSync(path.join(__dirname,'..','transfer.js'),'utf8'))+' checks passed');
