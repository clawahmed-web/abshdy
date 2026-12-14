const fs=require('node:fs'),path=require('node:path'),source=fs.readFileSync(path.join(__dirname,'..','stage.js'),'utf8');
function run(available){
 const elements=new Map(),counts={fill:0,arc:0},ctx=new Proxy({},{get(_,p){return (...args)=>{if(p in counts)counts[p]++}},set(){return true}});
 const element=id=>{if(!elements.has(id))elements.set(id,{textContent:'',value:'',hidden:false,click(){},after(n){this.notice=n},getContext(){return available?ctx:null},getBoundingClientRect(){return {top:0,bottom:100}},set innerHTML(s){for(const m of s.matchAll(/value=(-?\d+) id=r(\d+)/g))element('r'+m[2]).value=m[1]},setAttribute(){}});return elements.get(id)};
 const doc={getElementById:element,createElement:()=>({setAttribute(){}}),hidden:false};
 let tick;
 const api=new Function('document','matchMedia','setInterval','innerHeight','let labId=0;'+source+';return {setup,draw,select:j=>{labId=j;setup()}}')(doc,()=>({matches:false}),f=>{tick=f},800);
 return {api,element,counts,tick};
}
let n=0;const check=(s,v)=>{if(!v)throw Error(s);n++};
for(const available of [true,false]){const r=run(available);r.api.setup();check('Ohm result',r.element('result').textContent.includes('I = 2 A'));r.element('r0').value=18;r.api.draw();check('changed result',r.element('result').textContent.includes('I = 3 A'));for(let j=0;j<16;j++){r.api.select(j);check('lab '+j,Boolean(r.element('result').textContent)&&!r.element('result').textContent.includes('NaN'))}if(!available){check('fallback notice',r.element('cv').notice.textContent.includes('النتائج'));check('pause hidden',r.element('pause').hidden);r.tick();}else{r.api.select(0);const before=r.counts.fill;r.api.draw();check('batched grid and scene fill',r.counts.fill-before<30);}}
console.log(n+' checks passed');
