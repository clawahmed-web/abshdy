const fs=require('node:fs'),path=require('node:path');
function runEditionKeep(source){
 const begin=source.indexOf('// 103 • Import only library fields'),end=source.indexOf(' function summary(',begin)
 const R={t:(a,b)=>b,core:{shelf:()=>({b1:2}),vocab:{}},all:()=>[{id:'b1',title:['Book','Book'],author:['A','A']}],name:x=>x.title[0],stamp:()=> '2026-12-13T00:00:00Z',now:()=> '2026-12-13',id:()=> 'x'}
 const i=source.indexOf(';((R)=>{',begin)
 const merge=new Function('R','structuredClone','return '+source.slice(i+1,end)+' return merge; })(R)')(R,x=>JSON.parse(JSON.stringify(x)))
 const mark={id:'m1',page:15,text:'note'},local=b=>({books:{b1:{total:100,page:10,...b}}}),input=b=>({version:1,desk:{books:{b1:{total:40,page:22,bookmarks:[mark],...b}}},shelf:{}})
 const assert=(v,l)=>{if(!v)throw Error(l)};let n=0;const test=(l,fn)=>{fn();n++}
 test('keep local edition archives incoming edition',()=>{const s=local({}),p=merge(input({}),s),b=p.desk.books.b1;assert(p.changed&&b.total===100&&b.page===10&&b.editions[40].page===22&&b.editions[40].bookmarks.length===1&&!s.books.b1.editions,'archive')})
 test('repeat import idempotent',()=>{const raw=input({}),p=merge(raw,local({}));assert(!merge(raw,p.desk).changed,'repeat')})
 test('prior archived page and bookmark preserved',()=>{const p=merge(input({}),local({editions:{40:{page:30,bookmarks:[{...mark,text:'local'}]}}}));assert(p.desk.books.b1.editions[40].page===30&&p.desk.books.b1.editions[40].bookmarks[0].text==='local','prior')})
 test('new bookmarks merge into prior edition',()=>{const p=merge(input({}),local({editions:{40:{page:5,bookmarks:[{id:'m2',page:3,text:'old'}]}}}));assert(p.desk.books.b1.editions[40].bookmarks.length===2&&p.desk.books.b1.editions[40].page===22,'merge')})
 test('edition with no marks preserves page',()=>{const p=merge(input({bookmarks:[]}),local({}));assert(p.desk.books.b1.editions[40].page===22,'page')})
 test('invalid page rejected atomically',()=>{const s=local({});let ok=false;try{merge(input({bookmarks:[{...mark,page:41}]}),s)}catch{ok=true}assert(ok&&!s.books.b1.editions,'invalid')})
 return n
}
for(const f of ['reader/main.js','public/raf-reader.js']) console.log(f+': '+runEditionKeep(fs.readFileSync(path.join(__dirname,'..',f),'utf8'))+' checks passed');
