const fs=require('node:fs'),path=require('node:path');
function runValidatedEntries(source){
 const begin=source.indexOf('// 103 • Import only library fields'),end=source.indexOf(' function summary(',begin)
 const R={t:(a,b)=>b,core:{shelf:()=>({}),vocab:{}},all:()=>[{id:'b1',title:['Book','Book'],author:['A','A']}],name:x=>x.title[0],stamp:()=> '2026-12-14T00:00:00Z',now:()=> '2026-12-14',id:()=> 'x'}
 const i=source.indexOf(';((R)=>{',begin)
 const merge=new Function('R','structuredClone','return '+source.slice(i+1,end)+' return merge; })(R)')(R,x=>JSON.parse(JSON.stringify(x)))
 const mark={id:'m1',page:15,text:'note'},session={id:'s1',date:'2026-12-13',minutes:20,pages:5}
 const local=(b={})=>({books:{b1:{total:40,page:10,...b}}}),input=b=>({version:1,desk:{books:{b1:{total:40,...b}}},shelf:{}})
 const assert=(v,l)=>{if(!v)throw Error(l)};let n=0;const test=(l,fn)=>{fn();n++}
 const reject=(raw,s)=>{const before=JSON.stringify(s);let ok=false;try{merge(raw,s)}catch{ok=true}assert(ok&&JSON.stringify(s)===before,'reject atomically')}
 test('invalid duplicate session rejected',()=>reject(input({sessions:[{...session,minutes:0}]}),local({sessions:[session]})))
 test('invalid duplicate bookmark rejected',()=>reject(input({bookmarks:[{...mark,text:null}]}),local({bookmarks:[mark]})))
 test('out of edition bookmark rejected',()=>reject(input({bookmarks:[{...mark,page:41}]}),local()))
 test('invalid second entry rejects complete import',()=>reject(input({sessions:[session,{...session,date:'bad'}]}),local()))
 test('valid duplicates preserve local',()=>{const s=local({bookmarks:[mark],sessions:[session]}),p=merge(input({bookmarks:[{...mark,text:'remote'}],sessions:[{...session,minutes:30}]}),s);assert(!p.changed&&p.desk.books.b1.bookmarks[0].text==='note'&&p.desk.books.b1.sessions[0].minutes===20,'local')})
 test('valid duplicates in incoming file imported once',()=>{const p=merge(input({bookmarks:[mark,mark],sessions:[session,session]}),local());assert(p.count.bookmarks===1&&p.count.sessions===1,'once')})
 test('legacy no total skips otherwise valid out-of-range local mark',()=>{const raw=input({bookmarks:[{...mark,page:50}]});delete raw.desk.books.b1.total;const p=merge(raw,local());assert(!p.changed&&p.skipped===1,'legacy')})
 return n
}
for(const f of ['reader/main.js','public/raf-reader.js']) console.log(f+': '+runValidatedEntries(fs.readFileSync(path.join(__dirname,'..',f),'utf8'))+' checks passed');
