const fs=require('node:fs'),path=require('node:path');
function run(source){
 const begin=source.indexOf('// 103 • Import only library fields'),end=source.indexOf(' function summary(',begin)
 if(begin<0||end<0)throw Error('cannot locate merge')
 const R={t:(a,b)=>b,core:{shelf:()=>({}),vocab:{}},all:()=>[{id:'b1',title:['Book','Book'],author:['A','A']}],name:()=> 'Book',stamp:()=> '2026-12-13T00:00:00Z',now:()=> '2026-12-13',id:()=> 'x'}
 const i=source.indexOf(';((R)=>{',begin)
 const merge=new Function('R','structuredClone','return '+source.slice(i+1,end)+' return merge; })(R)')(R,x=>JSON.parse(JSON.stringify(x)))
 const local=memo=>({books:{b1:{memo}}})
 const input=memo=>({version:1,desk:{books:{b1:{memo}}},shelf:{}})
 const assert=(ok,label)=>{if(!ok)throw Error(label)}
 let n=0
 const test=(label,fn)=>{fn();n++}
 test('local default and preview only',()=>{const s=local('mine'),r=merge(input('theirs'),s);assert(r.desk.books.b1.memo==='mine'&&r.options[0].key==='memo-b1'&&!r.changed&&s.books.b1.memo==='mine','default')})
 test('replace explicitly',()=>{const r=merge(input('theirs'),local('mine'),new Map([['memo-b1','file']]));assert(r.changed&&r.desk.books.b1.memo==='theirs','replace')})
 test('combine explicitly',()=>{const r=merge(input('theirs'),local('mine'),new Map([['memo-b1','both']]));assert(r.changed&&r.desk.books.b1.memo==='mine\n\n•••\n\ntheirs','combine')})
 test('repeat does not duplicate',()=>{const r=merge(input('theirs'),local('mine\n\n•••\n\ntheirs'));assert(!r.changed&&!r.options.length,'repeat')})
 test('oversized combination unavailable',()=>{const r=merge(input('b'.repeat(4000)),local('a'.repeat(4000)),new Map([['memo-b1','both']]));assert(!r.changed&&!r.options[0].entries.some(x=>x[0]==='both'),'bound')})
 test('empty local receives imported memo',()=>{const r=merge(input('theirs'),local(''));assert(r.changed&&r.desk.books.b1.memo==='theirs','empty')})
 test('reject oversized imported memo',()=>{let ok=false;try{merge(input('a'.repeat(6001)),local('mine'))}catch{ok=true}assert(ok,'reject')})
 return n
}
for(const f of ['reader/main.js','public/raf-reader.js']) console.log(f+': '+run(fs.readFileSync(path.join(__dirname,'..',f),'utf8'))+' checks passed');
