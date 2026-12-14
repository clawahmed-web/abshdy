const fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','public','raf-auto-carousels.js'),'utf8');
let n=0;function check(l,v){if(!v)throw Error(l);n++}
const start=source.indexOf(' function step(el)'),end=source.indexOf(' function tick()',start);
function run({rtl=false,desktop=true,left=0,total=1000,client=400}={}){
 const calls=[],el={firstElementChild:{getBoundingClientRect:()=>({width:100})},scrollLeft:left,scrollWidth:total,clientWidth:client,scrollTo:v=>calls.push(['to',v.left]),scrollBy:v=>calls.push(['by',v.left])};
 const step=new Function('getComputedStyle','matchMedia','glide',source.slice(start,end)+';return step')(()=>({direction:rtl?'rtl':'ltr',gap:'10px'}),()=>({matches:desktop}),(el,d)=>calls.push(['glide',d]));step(el);return JSON.stringify(calls);
}
for(const desktop of [true,false]){
 const method=desktop?'glide':'by';
 check('LTR '+method,run({desktop})===JSON.stringify([[method,110]]));
 check('RTL '+method,run({desktop,rtl:true})===JSON.stringify([[method,-110]]));
 check('LTR wrap',run({desktop,left:600})==='[["to",0]]');
 check('RTL wrap',run({desktop,rtl:true,left:-595})==='[["to",0]]');
 check('no overflow',run({desktop,total:400})==='[]');
}
console.log(n+' checks passed');
