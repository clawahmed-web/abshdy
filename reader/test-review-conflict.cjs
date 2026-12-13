const fs=require('node:fs'),path=require('node:path');
function runReview(source){
 const begin=source.indexOf('// 103 • Import only library fields'),end=source.indexOf(' function summary(',begin)
 const R={t:(a,b)=>b,core:{shelf:()=>({}),vocab:{}},all:()=>[{id:'b1',title:['Book','Book'],author:['A','A']}],name:x=>x.title[0],stamp:()=> '2026-12-13T00:00:00Z',now:()=> '2026-12-13',id:()=> 'x'}
 const i=source.indexOf(';((R)=>{',begin)
 const merge=new Function('R','structuredClone','return '+source.slice(i+1,end)+' return merge; })(R)')(R,x=>JSON.parse(JSON.stringify(x)))
 const row={id:'c1',q:'Q',ans:'A',level:4,due:'2026-12-30',attempts:8,errors:2},mine={...row,id:'local1',level:1,due:'2026-12-14',attempts:3,errors:1}
 const local=cards=>({books:{b1:{cards}}}),input=cards=>({version:1,desk:{books:{b1:{cards}}},shelf:{}})
 const assert=(v,l)=>{if(!v)throw Error(l)}
 let n=0;const test=(l,fn)=>{fn();n++}
 test('local default and preview',()=>{const s=local([mine]),p=merge(input([row]),s);assert(!p.changed&&p.options.length===1&&p.desk.books.b1.cards[0].level===1&&s.books.b1.cards[0].level===1,'preview')})
 test('select imported review without changing card identity',()=>{const raw=input([row]),s=local([mine]),key=merge(raw,s).options[0].key,p=merge(raw,s,new Map([[key,'file']])),c=p.desk.books.b1.cards[0];assert(p.changed&&p.count.cardReviews===1&&p.count.cards===0&&c.id==='local1'&&c.level===4&&c.due===row.due&&c.attempts===8&&c.errors===2&&s.books.b1.cards[0].level===1,'apply');assert(!merge(raw,p.desk).changed&&!merge(raw,p.desk).options.length,'repeat')})
 test('legacy no review does not replace local',()=>{const p=merge(input([{id:'c1',q:'Q',ans:'A'}]),local([mine]));assert(!p.changed&&!p.options.length,'legacy')})
 test('identical record no prompt',()=>{assert(!merge(input([row]),local([row])).options.length,'equal')})
 test('duplicate incoming content cannot override chosen record',()=>{const raw=input([row,{...row,id:'c2',level:6}]),s=local([mine]),p=merge(raw,s);assert(p.options.length===1,'one option');assert(merge(raw,s,new Map([[p.options[0].key,'file']])).desk.books.b1.cards[0].level===4,'first')})
 test('same imported id for different cards creates separate decisions',()=>{const other={...row,q:'other'},s=local([mine,{...mine,id:'local2',q:'other'}]),p=merge(input([row,other]),s);assert(p.options.length===2&&p.options[0].key!==p.options[1].key,'separate')})
 return n
}
for(const f of ['reader/main.js','public/raf-reader.js']) console.log(f+': '+runReview(fs.readFileSync(path.join(__dirname,'..',f),'utf8'))+' checks passed');
