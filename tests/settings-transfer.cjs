const fs=require('node:fs'),path=require('node:path');
function runSettings(source){
 const start=source.indexOf(';(() => {'),end=source.indexOf(' F.tool(title')
 const store=new Map(),cache=new Map(),done={};let fail=null
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>{if(k===fail)throw Error('denied');store.set(k,v)},removeItem:k=>store.delete(k)}
 const F={all:[0],read(k,d){if(!cache.has(k))cache.set(k,d);return cache.get(k)},remember(k,v){cache.set(k,v)},exam:{log:[],token(){},format:{}},experiments:[],labbook:{entries:[]},notes:{},cards:{all:[]},ui:{dispatchEvent(){}}}
 const core=new Function('F','id','D','labs','arCh','group','done','localStorage','i','wrong','save','Event','return '+source.slice(start+1,end)+' return {snapshot,prepare,commit};\n})()')(F,x=>'L'+x,[[]],[],[],()=>0,done,localStorage,0,{},()=>{},function(){})
 const row={examDate:'2027-01-25',goal:8},input=studySettings=>({...core.snapshot(),studySettings})
 const assert=(v,l)=>{if(!v)throw Error(l)};let n=0
 const check=(label,fn)=>{store.clear();cache.clear();fn();n++}
 const set=(k,v)=>store.set('study2.'+k,JSON.stringify(v))
 check('export explicit saved settings only',()=>{F.read('goal',4);set('examDate',row.examDate);assert(JSON.stringify(core.snapshot().studySettings)===JSON.stringify({examDate:row.examDate}),'export')})
 check('preview no mutation and commit updates cache and storage',()=>{F.read('goal',4);const p=core.prepare(input(row));assert(p.changes===2&&!store.size&&F.read('goal',4)===4,'preview');core.commit(p.next);assert(F.read('goal',4)===8&&JSON.parse(store.get('study2.examDate'))===row.examDate,'commit')})
 check('conflicts local default',()=>{set('goal',3);set('examDate','2027-01-20');const p=core.prepare(input(row));assert(!p.changes&&p.review.length===2,'local')})
 check('independent choice and repeat',()=>{set('goal',3);set('examDate','2027-01-20');const raw=input(row),p=core.prepare(raw,new Map([['setting:goal','file']]));assert(p.changes===1&&p.next.studySettings.goal===8&&!Object.hasOwn(p.next.studySettings,'examDate'),'choice');core.commit(p.next);assert(!core.prepare(raw).changes&&JSON.parse(store.get('study2.examDate'))==='2027-01-20','repeat')})
 check('legacy and empty settings unchanged',()=>{set('goal',4);const raw=core.snapshot();delete raw.studySettings;assert(!core.prepare(raw).changes&&!core.prepare(input({})).changes,'legacy')})
 check('invalid values rejected',()=>{for(const x of [null,[],{goal:0},{goal:111},{goal:'4'},{examDate:'2027-02-30'}]){let ok=false;try{core.prepare(input(x))}catch{ok=true}assert(ok&&!store.size,'invalid')}})
 check('failed second setting write rolls back first and cache',()=>{F.read('goal',4);const p=core.prepare(input(row));fail='study2.goal';let ok=false;try{core.commit(p.next)}catch{ok=true}finally{fail=null}assert(ok&&!store.size&&F.read('goal',4)===4,'rollback')})
 return n
}
console.log(runSettings(fs.readFileSync(path.join(__dirname,'..','transfer.js'),'utf8'))+' checks passed');
