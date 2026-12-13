const fs=require('node:fs'),path=require('node:path');
function runGlossary(source){
 const begin=source.indexOf('// 103 • Import only library fields'),end=source.indexOf(' function summary(',begin)
 const R={t:(a,b)=>b,core:{shelf:()=>({}),vocab:{}},all:()=>[{id:'b1',title:['Book','Book'],author:['A','A']}],name:x=>x.title[0],stamp:()=> '2026-12-13T00:00:00Z',now:()=> '2026-12-13',id:()=> 'x'}
 const i=source.indexOf(';((R)=>{',begin)
 const merge=new Function('R','structuredClone','return '+source.slice(i+1,end)+' return merge; })(R)')(R,x=>JSON.parse(JSON.stringify(x)))
 const row={id:'t1',word:'إشارة',meaning:'sign',ctx:'example'},mine={...row,id:'local1',word:'اشارة',meaning:'signal',ctx:'local'}
 const local=lex=>({books:{b1:{lex}}}),input=lex=>({version:1,desk:{books:{b1:{lex}}},shelf:{}})
 const assert=(v,l)=>{if(!v)throw Error(l)}
 let n=0;const test=(l,fn)=>{fn();n++}
 test('new glossary term and read-only preview',()=>{const s=local([]),p=merge(input([row]),s);assert(p.changed&&p.count.terms===1&&p.desk.books.b1.lex[0].meaning==='sign'&&s.books.b1.lex.length===0,'new')})
 test('Arabic normalized identity and local default',()=>{const p=merge(input([row]),local([mine]));assert(!p.changed&&p.options.length===1&&p.desk.books.b1.lex[0].meaning==='signal','local')})
 test('explicit replacement retains ID and repeat is idempotent',()=>{const raw=input([row]),s=local([mine]),k=merge(raw,s).options[0].key,p=merge(raw,s,new Map([[k,'file']]));assert(p.changed&&p.desk.books.b1.lex[0].id==='local1'&&p.desk.books.b1.lex[0].ctx==='example'&&!merge(raw,p.desk).changed&&!merge(raw,p.desk).options.length,'replace')})
 test('same id different terms preserve both',()=>{const p=merge(input([row]),local([{...row,word:'other'}]));assert(new Set(p.desk.books.b1.lex.map(x=>x.id)).size===2,'ids')})
 test('duplicate incoming normalized term ignored',()=>{const p=merge(input([row,{...row,id:'t2',word:'اِشارة',meaning:'other'}]),local([]));assert(p.count.terms===1&&p.desk.books.b1.lex.length===1,'duplicate')})
 test('legacy backup leaves glossary',()=>{const p=merge({version:1,desk:{books:{b1:{}}},shelf:{}},local([mine]));assert(!p.changed&&p.desk.books.b1.lex[0].meaning==='signal','legacy')})
 test('invalid term rejects entire preview',()=>{const s=local([]);for(const bad of [{...row,word:' '},{...row,meaning:''},{...row,id:'__proto__'},{...row,ctx:4}]){let ok=false;try{merge(input([row,bad]),s)}catch{ok=true}assert(ok&&s.books.b1.lex.length===0,'invalid')}})
 return n
}
for(const f of ['reader/main.js','public/raf-reader.js']) console.log(f+': '+runGlossary(fs.readFileSync(path.join(__dirname,'..',f),'utf8'))+' checks passed');
