const fs=require('node:fs'),path=require('node:path');
function runCards(source){
 const begin=source.indexOf('// 103 • Import only library fields'),end=source.indexOf(' function summary(',begin)
 const R={t:(a,b)=>b,core:{shelf:()=>({}),vocab:{}},all:()=>[{id:'b1',title:['Book','Book'],author:['A','A']},{id:'b2',title:['Second','Second'],author:['B','B']}],name:x=>x.title[0],stamp:()=> '2026-12-13T00:00:00Z',now:()=> '2026-12-13',id:()=> 'x'}
 const i=source.indexOf(';((R)=>{',begin)
 const merge=new Function('R','structuredClone','return '+source.slice(i+1,end)+' return merge; })(R)')(R,x=>JSON.parse(JSON.stringify(x)))
 const row={id:'c1',q:'Q',ans:'A',level:4,due:'2026-12-30',attempts:8,errors:2}
 const local=cards=>({books:{b1:{cards},b2:{}}})
 const input=cards=>({version:1,desk:{books:{b1:{cards}}},shelf:{}})
 const assert=(v,l)=>{if(!v)throw Error(l)}
 let n=0;const test=(l,fn)=>{fn();n++}
 test('import exact schedule without mutating input',()=>{const s=local([]),p=merge(input([row]),s);const c=p.desk.books.b1.cards[0];assert(p.changed&&p.count.cards===1&&c.level===4&&c.due===row.due&&c.attempts===8&&c.errors===2&&s.books.b1.cards.length===0,'import')})
 test('existing local card wins and repeat is idempotent',()=>{const mine={...row,level:2};const p=merge(input([row]),local([mine]));assert(!p.changed&&p.desk.books.b1.cards[0].level===2,'local')})
 test('different cards sharing an id are preserved',()=>{const p=merge(input([row]),local([{...row,q:'different'}]));const c=p.desk.books.b1.cards;assert(c.length===2&&c[0].id!==c[1].id&&merge(input([row]),p.desk).count.cards===0,'collision')})
 test('id collision across books resolved',()=>{const s=local([]);s.books.b2.cards=[row];const p=merge(input([row]),s);assert(p.desk.books.b1.cards[0].id!==row.id,'cross book')})
 test('duplicate incoming content not duplicated',()=>{const p=merge(input([row,{...row,id:'c2'}]),local([]));assert(p.count.cards===1,'duplicate')})
 test('legacy card gets defaults',()=>{const p=merge(input([{id:'c2',q:'legacy',ans:'answer'}]),local([]));const c=p.desk.books.b1.cards[0];assert(c.level===0&&c.due==='2026-12-13'&&c.errors===0,'legacy')})
 test('reject invalid rows without modifying original',()=>{const s=local([]);for(const c of [{...row,due:'2026-02-30'},{...row,level:7},{...row,errors:9},{...row,q:''},{...row,id:'__proto__'}]){let ok=false;try{merge(input([row,c]),s)}catch{ok=true}assert(ok&&s.books.b1.cards.length===0,'invalid') }})
 return n
}
for(const f of ['reader/main.js','public/raf-reader.js']) console.log(f+': '+runCards(fs.readFileSync(path.join(__dirname,'..',f),'utf8'))+' checks passed');
