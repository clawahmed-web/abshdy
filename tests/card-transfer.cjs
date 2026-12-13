const fs=require('node:fs'),path=require('node:path');
function run(source){
 const start=source.indexOf(';(() => {'),end=source.indexOf(' F.tool(title')
 const store=new Map(),cache=new Map(),done={}
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
 const F={all:[0],read(k,d){if(!cache.has(k))cache.set(k,d);return cache.get(k)},exam:{log:[],token(){},format:{}},experiments:[],labbook:{entries:[]},notes:{},cards:{all:[]},ui:{dispatchEvent(){}}}
 const core=new Function('F','id','D','labs','arCh','group','done','localStorage','i','wrong','save','Event','return '+source.slice(start+1,end)+' return {snapshot,prepare,commit};\n})()')(F,x=>'L'+x,[[]],[],[],()=>0,done,localStorage,0,{},()=>{},function(){})
 const card={id:'L0',front:'Q',back:'A',box:3,due:1800000000000,tries:4,misses:1,created:1700000000000}
 const input=c=>({...core.snapshot(),cards:[c]})
 const assert=(v,l)=>{if(!v)throw Error(l)}
 let n=0;const check=(label,fn)=>{fn();n++}
 check('new card preserves due, level and counts',()=>{const p=core.prepare(input(card));assert(p.next.cards[0].due===card.due&&p.next.cards[0].box===3&&p.next.cards[0].tries===4&&p.next.cards[0].misses===1,'import');assert(F.cards.all.length===0,'preview');core.commit(p.next);assert(core.snapshot().cards[0].due===card.due,'export')})
 check('repeated import does not duplicate',()=>assert(core.prepare(input(card)).changes===0,'repeat'))
 check('local reviewed card wins',()=>{const p=core.prepare(input({...card,box:5,due:1900000000000}));assert(p.next.cards[0].box===3&&!p.changes,'local wins')})
 check('unreviewed matching card can restore schedule',()=>{F.cards.all.splice(0,F.cards.all.length,{j:0,a:'Q',b:'A',created:1600000000000});const p=core.prepare(input(card));assert(p.changes===1&&p.next.cards[0].due===card.due&&!Object.hasOwn(F.cards.all[0],'due'),'restore without mutation')})
 check('different answer retains local',()=>{const p=core.prepare(input({...card,back:'other'}));assert(!p.changes&&!Object.hasOwn(p.next.cards[0],'due'),'different answer')})
 check('legacy backup still imports',()=>{F.cards.all.length=0;const p=core.prepare(input({id:'L0',front:'Q',back:'A'}));assert(p.changes===1&&!Object.hasOwn(p.next.cards[0],'due'),'legacy')})
 check('reject invalid schedule',()=>{for(const c of [{...card,box:6},{...card,due:-1},{...card,tries:2,misses:3},{...card,tries:1.5},{...card,due:'123'}]){let ok=false;try{core.prepare(input(c))}catch{ok=true}assert(ok,'invalid accepted')} })
 return n
}
console.log(run(fs.readFileSync(path.join(__dirname,'..','transfer.js'),'utf8'))+' checks passed');
