// Offline catalog regression checks for Task 35, Patch 15.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
class Node {
 constructor(tag,id=''){this.tagName=tag;this.id=id;this.children=[];this.dataset={};this.listeners={};this.value='';this.style={};this.textContent='';}
 append(...nodes){this.children.push(...nodes);for(const node of nodes)node.parentNode=this;}
 get options(){return this.children.flatMap(n=>n.tagName==='option'?[n]:n.options||[])}
 setAttribute(k,v){this[k]=v}
 closest(){return {insertAdjacentElement:()=>{}}}
 insertAdjacentElement(){}
 addEventListener(name,fn){this.listeners[name]=fn}
}
const nodes={};for(const [id,value] of Object.entries({siteHeadingFont:'Arial',siteBodyFont:'Arial',newSectionFont:'inherit',rafGiftFontSelect:'ar-tahoma'})){nodes[id]=new Node('select',id);nodes[id].value=value;}
let loadCount=0;
const doc={readyState:'complete',head:new Node('head'),fonts:{load(){loadCount++;return Promise.resolve([{}])}},getElementById(id){return nodes[id]||null},createElement(tag){return new Node(tag)},addEventListener(){}};
const window={RAF_LOCAL_FONT_MANIFEST:{families:['Tajawal','Roboto'],ready:false}};
vm.runInNewContext(fs.readFileSync(__dirname+'/font-catalog.js','utf8'),{document:doc,window});
const catalog=window.RAF_FONT_CATALOG;
assert.equal(catalog.arabic.length,100);assert.equal(catalog.english.length,100);
assert.equal(new Set(catalog.arabic.map(x=>x.family)).size,57);assert.equal(new Set(catalog.english.map(x=>x.family)).size,100);
for(const id of Object.keys(nodes)){assert.equal(nodes[id].options.length,200);assert.equal(nodes[id].dataset.rafFontCatalog,'1')}
assert.equal(catalog.resolve('raf-ar-0').family,'Tajawal');assert.equal(catalog.resolve('raf-ar-medium-cairo').weight,500);
assert.equal(catalog.resolve('raf-en-0').family,'Roboto');assert(!catalog.resolve('not-real'));
Promise.all([catalog.ensure('raf-ar-0'),catalog.ensure('raf-en-0'),catalog.ensure('raf-ar-1')]).then(results=>{
 assert.deepEqual(results,[true,true,false]);assert.equal(loadCount,2);assert.equal(doc.head.children.length,0);
 const js=fs.readFileSync(__dirname+'/font-catalog.js','utf8');
 const css=fs.readFileSync(__dirname+'/admin.css','utf8');
 assert(!/fonts\.googleapis|fonts\.gstatic/.test(js+css),'No external font load in app runtime');
 console.log('PASS: 100 Arabic + 100 English options, local manifests honored, missing fonts reported, no CDN requests');
}).catch(err=>{console.error(err);process.exitCode=1});
