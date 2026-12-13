const fs=require('node:fs'),path=require('node:path');
function runQuotes(source){
 const begin=source.indexOf('// 103 • Import only library fields'),end=source.indexOf(' function summary(',begin)
 const R={t:(a,b)=>b,core:{shelf:()=>({}),vocab:{}},all:()=>[{id:'b1',title:['Book','Book'],author:['A','A']}],name:x=>x.title[0],stamp:()=> '2026-12-13T00:00:00Z',now:()=> '2026-12-13',id:()=> 'x'}
 const i=source.indexOf(';((R)=>{',begin)
 const merge=new Function('R','structuredClone','return '+source.slice(i+1,end)+' return merge; })(R)')(R,x=>JSON.parse(JSON.stringify(x)))
 const row={id:'q1',ref:'page 10',text:'Example'}
 const local=quotes=>({books:{b1:{quotes}}}),input=quotes=>({version:1,desk:{books:{b1:{quotes}}},shelf:{}})
 const assert=(v,l)=>{if(!v)throw Error(l)}
 let n=0;const test=(l,fn)=>{fn();n++}
 test('new quote imported without changing preview source',()=>{const s=local([]),p=merge(input([row]),s);assert(p.changed&&p.count.quotes===1&&p.desk.books.b1.quotes[0].text===row.text&&s.books.b1.quotes.length===0,'new')})
 test('repeat and exact content duplicates ignored',()=>{const raw=input([row,{...row,id:'q2'}]),p=merge(raw,local([]));assert(p.count.quotes===1&&!merge(raw,p.desk).changed,'duplicate')})
 test('same ID different quote preserves both',()=>{const p=merge(input([row]),local([{...row,text:'Local quote'}]));assert(p.desk.books.b1.quotes.length===2&&new Set(p.desk.books.b1.quotes.map(x=>x.id)).size===2,'versions')})
 test('same text different sources preserved',()=>{assert(merge(input([{...row,ref:'page 20'}]),local([row])).count.quotes===1,'source')})
 test('trimmed content deduplicated',()=>{assert(!merge(input([{...row,ref:' page 10 ',text:' Example '}]),local([row])).changed,'trim')})
 test('old backup leaves quotes unchanged',()=>{const p=merge({version:1,desk:{books:{b1:{}}},shelf:{}},local([row]));assert(!p.changed&&p.desk.books.b1.quotes.length===1,'legacy')})
 test('malformed quote rejects preview',()=>{const s=local([]);for(const bad of [{...row,id:'__proto__'},{...row,ref:''},{...row,text:3},{...row,text:'x'.repeat(6001)}]){let ok=false;try{merge(input([row,bad]),s)}catch{ok=true}assert(ok&&s.books.b1.quotes.length===0,'invalid')}})
 return n
}
for(const f of ['reader/main.js','public/raf-reader.js']) console.log(f+': '+runQuotes(fs.readFileSync(path.join(__dirname,'..',f),'utf8'))+' checks passed');
