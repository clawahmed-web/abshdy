const fs=require('node:fs');
function testStageTransfer(source){
 const start=source.indexOf(';(() => {'),boundary=source.indexOf(' F.tool(title')
 if(start<0||boundary<0)throw Error('missing transfer boundary')
 const map=new Map();let failKey=null
 const localStorage={getItem:k=>map.has(k)?map.get(k):null,setItem(k,v){if(k===failKey)throw Error('storage denied');map.set(k,v)},removeItem:k=>map.delete(k)}
 const cache=new Map(),done={}
 const F={all:[],read(k,d){if(!cache.has(k))cache.set(k,d);return cache.get(k)},exam:{log:[],token(){},format:{}},experiments:[],labbook:{entries:[]},notes:{},cards:{all:[]},ui:{dispatchEvent(){}}}
 const core=new Function('F','id','D','labs','arCh','group','done','localStorage','i','wrong','save','Event','return '+source.slice(start+1,boundary)+' return {snapshot,prepare,commit};\n})()')(F,x=>x,[],[],[],()=>0,done,localStorage,0,{},()=>{},function(){})
 const eq=(actual,expected,label)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(label+': '+JSON.stringify(actual))}
 const reject=(f,label)=>{let ok=false;try{f()}catch{ok=true}if(!ok)throw Error(label)}
 const tests=[]
 const check=(name,fn)=>{fn();tests.push(name)}
 const read=()=>JSON.parse(map.get('fasl-stage'))
 const input=(stage)=>({...core.snapshot(),stage})
 check('export preserves valid unique scene IDs',()=>{map.set('fasl-stage','[3,1,3,-1,8,"2"]');eq(core.snapshot().stage,[1,3],'export')})
 check('merge adds completed scenes without erasing local',()=>{map.set('fasl-stage','[2,3]');const plan=core.prepare(input([1,3]));eq(plan.changes,1,'changes');eq(plan.next.stage,[1,2,3],'union');eq(read(),[2,3],'preview read only');core.commit(plan.next);eq(read(),[1,2,3],'saved')})
 check('repeat import is idempotent',()=>{eq(core.prepare(input([1,3])).changes,0,'repeat')})
 check('legacy backup leaves stage untouched',()=>{const old=core.snapshot();delete old.stage;const p=core.prepare(old);eq(Object.hasOwn(p.next,'stage'),false,'legacy');core.commit(p.next);eq(read(),[1,2,3],'legacy storage')})
 check('reject malformed and out-of-range scenes',()=>{for(const v of [null,{},[8],[-1],[1.5],['1'],Array(9).fill(0)])reject(()=>core.prepare(input(v)),'invalid '+JSON.stringify(v));eq(read(),[1,2,3],'unchanged')})
 check('corrupt local data is handled',()=>{map.set('fasl-stage','bad');eq(core.snapshot().stage,[],'bad storage');eq(core.prepare(input([7])).next.stage,[7],'recovery')})
 check('rollback keeps local stage if storage write fails',()=>{map.set('fasl-stage','[1]');const p=core.prepare(input([2]));const before=JSON.stringify([...map]);failKey='fasl-stage';reject(()=>core.commit(p.next),'quota');failKey=null;eq(JSON.stringify([...map]),before,'rollback')})
 return tests
}
const passed=testStageTransfer(fs.readFileSync(require('node:path').join(__dirname,'..','transfer.js'),'utf8'));
console.log(passed.length+' checks passed: '+passed.join('; '));
