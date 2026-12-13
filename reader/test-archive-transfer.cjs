const fs=require('node:fs'),path=require('node:path');
function runArchive(source){
 const begin=source.indexOf('// 103 • Import only library fields'),end=source.indexOf(' function summary(',begin)
 const R={t:(a,b)=>b,core:{shelf:()=>({}),vocab:{}},all:()=>[{id:'b1',title:['Book','Book'],author:['A','A']}],name:x=>x.title[0],stamp:()=> '2026-12-13T00:00:00Z',now:()=> '2026-12-13',id:()=> 'x'}
 const i=source.indexOf(';((R)=>{',begin)
 const merge=new Function('R','structuredClone','return '+source.slice(i+1,end)+' return merge; })(R)')(R,x=>JSON.parse(JSON.stringify(x)))
 const mark={id:'m1',page:15,text:'note'},local=b=>({books:{b1:b}}),input=editions=>({version:1,desk:{books:{b1:{editions}}},shelf:{}})
 const assert=(v,l)=>{if(!v)throw Error(l)}
 let n=0;const test=(l,fn)=>{fn();n++}
 test('new archive',()=>{const s=local({total:100,page:10}),p=merge(input({40:{page:22,bookmarks:[mark]}}),s);assert(p.changed&&p.desk.books.b1.editions[40].page===22&&p.count.archiveMarks===1&&p.desk.books.b1.page===10&&!s.books.b1.editions,'new')})
 test('merge higher archived page and unique bookmarks',()=>{const p=merge(input({40:{page:22,bookmarks:[mark,{id:'m2',page:10,text:'new'}]}}),local({editions:{40:{page:30,bookmarks:[mark]}}}));assert(p.desk.books.b1.editions[40].page===30&&p.count.archiveMarks===1&&p.desk.books.b1.editions[40].bookmarks.length===2,'merge')})
 test('idempotent repeat',()=>{const raw=input({40:{page:22,bookmarks:[mark]}}),p=merge(raw,local({}));assert(!merge(raw,p.desk).changed,'repeat')})
 test('active edition receives bookmarks without moving page',()=>{const p=merge(input({40:{page:22,bookmarks:[mark]}}),local({total:40,page:8}));assert(p.desk.books.b1.page===8&&p.desk.books.b1.bookmarks.length===1&&!p.desk.books.b1.editions,'active')})
 test('matching bookmark id preserves local',()=>{const p=merge(input({40:{page:22,bookmarks:[{...mark,text:'remote'}]}}),local({editions:{40:{page:22,bookmarks:[mark]}}}));assert(!p.changed&&p.desk.books.b1.editions[40].bookmarks[0].text==='note','local')})
 test('legacy unchanged',()=>{assert(!merge({version:1,desk:{books:{b1:{}}},shelf:{}},local({})).changed,'legacy')})
 test('reject malformed archives atomically',()=>{const s=local({});for(const bad of [{0:{page:0,bookmarks:[]}},{40:{page:41,bookmarks:[]}},{40:{page:1,bookmarks:[{...mark,page:41}]}},{40:{page:0,bookmarks:[{...mark,id:'__proto__'}]}},[]]){let ok=false;try{merge(input(bad),s)}catch{ok=true}assert(ok&&!s.books.b1.editions,'reject')}})
 return n
}
for(const f of ['reader/main.js','public/raf-reader.js']) console.log(f+': '+runArchive(fs.readFileSync(path.join(__dirname,'..',f),'utf8'))+' checks passed');
