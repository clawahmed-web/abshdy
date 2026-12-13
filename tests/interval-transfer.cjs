const fs=require('node:fs'),path=require('node:path');
function runIntervals(source){
 const start=source.indexOf(';(() => {'),end=source.indexOf(' F.tool(title')
 const store=new Map(),cache=new Map(),done={}
 let fail=null
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>{if(k===fail)throw Error('denied');store.set(k,v)},removeItem:k=>store.delete(k)}
 const F={all:[0,1],read(k,d){if(!cache.has(k))cache.set(k,d);return cache.get(k)},exam:{log:[],token(){},format:{}},experiments:[],labbook:{entries:[]},notes:{},cards:{all:[]},ui:{dispatchEvent(){}}}
 const core=new Function('F','id','D','labs','arCh','group','done','localStorage','i','wrong','save','Event','return '+source.slice(start+1,end)+' return {snapshot,prepare,commit};\n})()')(F,x=>'L'+x,[[],[]],[],[],()=>0,done,localStorage,0,{},()=>{},function(){})
 const intervals=F.read('intervals',{}),row={id:'L0',days:7,day:'2026-12-20'},input=studyIntervals=>({...core.snapshot(),studyIntervals})
 const assert=(v,l)=>{if(!v)throw Error(l)}
 let n=0;const check=(label,fn)=>{for(const k of Object.keys(intervals))delete intervals[k];store.clear();fn();n++}
 check('export stable lesson ID and valid date',()=>{intervals[0]={days:7,day:row.day};intervals[1]={days:0,day:row.day};assert(JSON.stringify(core.snapshot().studyIntervals)===JSON.stringify([row]),'export')})
 check('preview no mutation and commit preserves object reference',()=>{const p=core.prepare(input([row]));assert(p.changes===1&&!Object.hasOwn(intervals,0)&&p.next.studyIntervals[0].days===7,'preview');core.commit(p.next);assert(intervals[0].day===row.day&&JSON.parse(store.get('study2.intervals'))[0].days===7,'commit')})
 check('conflicting local schedule stays unless explicitly chosen',()=>{intervals[0]={days:3,day:'2026-12-16'};const raw=input([row]),p=core.prepare(raw);assert(!p.changes&&p.review[0].kind==='interval','conflict');const q=core.prepare(raw,new Map([[p.review[0].key,'file']]));assert(q.changes===1&&q.next.studyIntervals[0].days===7&&intervals[0].days===3,'choice');core.commit(q.next);assert(!core.prepare(raw).changes&&!core.prepare(raw).review.length,'repeat')})
 check('legacy backup retains intervals',()=>{intervals[0]={days:3,day:row.day};const raw=core.snapshot();delete raw.studyIntervals;const p=core.prepare(raw);assert(!p.changes&&!Object.hasOwn(p.next,'studyIntervals'),'legacy')})
 check('unknown lesson skipped',()=>{assert(!core.prepare(input([{...row,id:'unknown'}])).changes,'unknown')})
 check('invalid day, days, duplicate rejected',()=>{for(const v of [null,[{...row,day:'2026-02-30'}],[{...row,days:61}],[{...row,days:'7'}],[row,row]]){let ok=false;try{core.prepare(input(v))}catch{ok=true}assert(ok&&!Object.keys(intervals).length,'invalid')}})
 check('invalid local record repaired',()=>{intervals[0]={days:0,day:'bad'};const p=core.prepare(input([row]));assert(p.changes===1&&!p.review.length,'repair')})
 check('write failure rolls back without mutation',()=>{const p=core.prepare(input([row]));fail='study2.intervals';let ok=false;try{core.commit(p.next)}catch{ok=true}finally{fail=null}assert(ok&&!Object.keys(intervals).length&&!store.size,'rollback')})
 return n
}
console.log(runIntervals(fs.readFileSync(path.join(__dirname,'..','transfer.js'),'utf8'))+' checks passed');
