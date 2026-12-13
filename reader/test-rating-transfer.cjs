const fs=require('node:fs'),path=require('node:path');
function runRatings(source){
 const begin=source.indexOf('// 103 • Import only library fields'),end=source.indexOf(' function summary(',begin)
 const R={t:(a,b)=>b,core:{shelf:()=>({}),vocab:{}},all:()=>[{id:'b1',title:['Book','Book'],author:['A','A']}],name:x=>x.title[0],stamp:()=> '2026-12-13T00:00:00Z',now:()=> '2026-12-13',id:()=> 'x'}
 const i=source.indexOf(';((R)=>{',begin)
 const merge=new Function('R','structuredClone','return '+source.slice(i+1,end)+' return merge; })(R)')(R,x=>JSON.parse(JSON.stringify(x)))
 const row={rating:5,review:'Imported review'},mine={rating:2,review:'Local review'}
 const local=b=>({books:{b1:b}}),input=b=>({version:1,desk:{books:{b1:b}},shelf:{}})
 const assert=(v,l)=>{if(!v)throw Error(l)}
 let n=0;const test=(l,fn)=>{fn();n++}
 test('new rating and review imported without mutating original',()=>{const s=local({}),p=merge(input(row),s);assert(p.changed&&p.count.ratings===1&&p.count.bookReviews===1&&p.desk.books.b1.rating===5&&!Object.hasOwn(s.books.b1,'rating'),'new')})
 test('local conflicts stay until selected',()=>{const p=merge(input(row),local(mine));assert(!p.changed&&p.options.length===2&&p.desk.books.b1.review===mine.review,'local')})
 test('rating and text choices independent',()=>{const s=local(mine),p=merge(input(row),s,new Map([['rating-b1','file']]));assert(p.changed&&p.desk.books.b1.rating===5&&p.desk.books.b1.review===mine.review&&s.books.b1.rating===2,'rating')})
 test('explicit review choice preserves rating',()=>{const p=merge(input(row),local(mine),new Map([['book-review-b1','file']]));assert(p.desk.books.b1.rating===2&&p.desk.books.b1.review===row.review,'review')})
 test('both selected and repeat idempotent',()=>{const raw=input(row),p=merge(raw,local(mine),new Map([['rating-b1','file'],['book-review-b1','file']]));assert(!merge(raw,p.desk).changed&&!merge(raw,p.desk).options.length,'repeat')})
 test('zero is a valid explicit rating, empty review does not erase',()=>{const p=merge(input({rating:0,review:''}),local(mine),new Map([['rating-b1','file']]));assert(p.desk.books.b1.rating===0&&p.desk.books.b1.review===mine.review,'zero')})
 test('legacy preserves ratings and reviews',()=>{assert(!merge(input({}),local(mine)).changed,'legacy')})
 test('reject invalid ratings or reviews atomically',()=>{const s=local({});for(const bad of [{rating:6},{rating:'5'},{review:2},{review:'x'.repeat(6001)}]){let ok=false;try{merge(input(bad),s)}catch{ok=true}assert(ok&&!Object.keys(s.books.b1).length,'invalid')}})
 return n
}
for(const f of ['reader/main.js','public/raf-reader.js']) console.log(f+': '+runRatings(fs.readFileSync(path.join(__dirname,'..',f),'utf8'))+' checks passed');
