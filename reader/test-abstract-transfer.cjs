const fs=require('node:fs'),path=require('node:path');
function runAbstracts(source){
 const begin=source.indexOf('// 103 • Import only library fields'),end=source.indexOf(' function summary(',begin)
 const R={t:(a,b)=>b,core:{shelf:()=>({}),vocab:{}},all:()=>[{id:'b1',title:['Book','Book'],author:['A','A']}],name:x=>x.title[0],stamp:()=> '2026-12-13T00:00:00Z',now:()=> '2026-12-13',id:()=> 'x'}
 const i=source.indexOf(';((R)=>{',begin)
 const merge=new Function('R','structuredClone','return '+source.slice(i+1,end)+' return merge; })(R)')(R,x=>JSON.parse(JSON.stringify(x)))
 const row={id:'a1',title:'Chapter 1',text:'First summary'}
 const local=abstracts=>({books:{b1:{abstracts}}}),input=abstracts=>({version:1,desk:{books:{b1:{abstracts}}},shelf:{}})
 const assert=(v,l)=>{if(!v)throw Error(l)}
 let n=0;const test=(l,fn)=>{fn();n++}
 test('new summary imported without changing preview source',()=>{const s=local([]),p=merge(input([row]),s);assert(p.changed&&p.count.abstracts===1&&p.desk.books.b1.abstracts[0].text===row.text&&s.books.b1.abstracts.length===0,'new')})
 test('repeat and exact content duplicates are ignored',()=>{const raw=input([row,{...row,id:'a2'}]),p=merge(raw,local([]));assert(p.count.abstracts===1&&!merge(raw,p.desk).changed,'duplicate')})
 test('same title different text preserves both',()=>{const p=merge(input([row]),local([{...row,text:'Local summary'}]));assert(p.desk.books.b1.abstracts.length===2&&new Set(p.desk.books.b1.abstracts.map(x=>x.id)).size===2,'versions')})
 test('trimmed content is deduplicated',()=>{assert(!merge(input([{...row,title:' Chapter 1 ',text:'First summary '}]),local([row])).changed,'trim')})
 test('old backup leaves summaries unchanged',()=>{const p=merge({version:1,desk:{books:{b1:{}}},shelf:{}},local([row]));assert(!p.changed&&p.desk.books.b1.abstracts.length===1,'legacy')})
 test('malformed item aborts preview without mutation',()=>{const s=local([]);for(const bad of [{...row,id:'__proto__'},{...row,title:''},{...row,text:3},{...row,text:'x'.repeat(6001)}]){let ok=false;try{merge(input([row,bad]),s)}catch{ok=true}assert(ok&&s.books.b1.abstracts.length===0,'invalid')}})
 return n
}
for(const f of ['reader/main.js','public/raf-reader.js']) console.log(f+': '+runAbstracts(fs.readFileSync(path.join(__dirname,'..',f),'utf8'))+' checks passed');
