/* Patch 118 — optional visual map for adventure 18; reads the original scene data,
   never changes stored story IDs or branch destinations. */
(function(root,factory){const api=factory();if(root)root.RAF_ADVENTURE_MAP_P118=api;if(typeof module==='object'&&module.exports)module.exports=api})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const shorten=(v,n=27)=>{const s=String(v||'').trim();return s.length<=n?s:s.slice(0,n-1)+'…'};
 const STEP_X=300,STEP_Y=200;
 function makeEdges(scenes,i){
  const sc=scenes[i]||{};if(sc.terminal)return [];const choices=Array.isArray(sc.options)?sc.options:[];
  if(sc.mode==='branch'&&choices.length){return choices.map((choice,j)=>{
   const val=String(choice.next||'next');
   const target=val==='next'?i+1:val==='end'?-1:scenes.findIndex(s=>String(s.id)===val);
   return {from:i,to:target>=0&&target<scenes.length?target:-1,kind:'branch',label:choice.text||`اختيار ${j+1}`,ending:choice.endingTitle||'نهاية',ordinal:j,total:choices.length};
  })}
  return i<scenes.length-1?[{from:i,to:i+1,kind:'linear',label:'استمرار',ordinal:0,total:1}]:[];
 }
 function layout(rows){
  const scenes=Array.isArray(rows)?rows:[];
  const edges=scenes.flatMap((_,i)=>makeEdges(scenes,i));
  const nodes=new Map(),occupied=new Map(),queue=[];
  function assign(i,depth,x){if(nodes.has(i))return false;const used=occupied.get(depth)||new Set();let slot=Math.round(x/STEP_X);while(used.has(slot)){slot+=(slot<=0?-1:1)}used.add(slot);occupied.set(depth,used);nodes.set(i,{i,x:slot*STEP_X,y:depth*STEP_Y,depth});queue.push(i);return true}
  if(scenes.length)assign(0,0,0);
  while(queue.length){const i=queue.shift(),p=nodes.get(i);if(p.depth>scenes.length+2)continue;
   const out=edges.filter(edge=>edge.from===i&&edge.to>=0);
   out.forEach((edge,j)=>assign(edge.to,p.depth+1,p.x+(j-(out.length-1)/2)*STEP_X));
  }
  for(let i=0;i<scenes.length;i++)if(!nodes.has(i)){const bottom=Math.max(0,...Array.from(nodes.values()).map(n=>n.depth))+1;assign(i,bottom,0)}
  const ends=[];
  edges.filter(edge=>edge.to<0).forEach((edge,j)=>{const p=nodes.get(edge.from);if(p)ends.push({edge,x:p.x+(edge.ordinal-(edge.total-1)/2)*STEP_X,y:p.y+STEP_Y,ending:edge.ending,index:j})});
  const all=[...nodes.values(),...ends],minX=Math.min(0,...all.map(p=>p.x)),maxX=Math.max(0,...all.map(p=>p.x)),maxY=Math.max(0,...all.map(p=>p.y));
  const offsetX=190-minX,width=Math.max(760,maxX-minX+420),height=Math.max(240,maxY+250);
  return {scenes,nodes:[...nodes.values()].map(n=>({...n,x:n.x+offsetX,y:n.y+60})),edges,ends:ends.map(n=>({...n,x:n.x+offsetX,y:n.y+60})),width,height};
 }
 function render(host,scenes,selected,onSelect){
  if(!host)return;
  const view=layout(scenes),zoom=Math.max(.5,Math.min(2.5,Number(host.dataset.zoom)||1));
  host.dataset.zoom=zoom;
  if(!view.scenes.length){host.innerHTML='<p class="p118-map-empty">أضف المشهد الأول عشان يظهر مخطط المغامرة هنا.</p>';return}
  const horizontal=host.dataset.orientation==='horizontal';if(horizontal){const w=view.width;view.width=view.height*1.7+100;view.height=w;view.nodes=view.nodes.map(n=>({...n,x:n.y*1.7+100,y:n.x}));view.ends=view.ends.map(n=>({...n,x:n.y*1.7+100,y:n.x}))}
  const byId=new Map(view.nodes.map(n=>[n.i,n]));
  const paths=view.edges.map((edge)=>{
    const from=byId.get(edge.from),to=byId.get(edge.to)||view.ends.find(n=>n.edge===edge);
    if(!from||!to)return '';
    const x1=from.x+(horizontal?116:0),y1=from.y+(horizontal?0:47),x2=to.x-(horizontal?116:0),y2=to.y-(horizontal?0:47),middle=horizontal?(x1+x2)/2:(y1+y2)/2;
    const d=horizontal?`M${x1} ${y1} C${middle} ${y1}, ${middle} ${y2}, ${x2} ${y2}`:`M${x1} ${y1} C${x1} ${middle}, ${x2} ${middle}, ${x2} ${y2}`;
    const label=edge.kind==='branch'?shorten(edge.label,24):'استمرار';
    const ty=horizontal?(y1+y2)/2-8:middle+9,tx=horizontal?middle:x1+(x2-x1)*.5;
    return `<path class="p118-map-link ${edge.kind==='branch'?'is-choice':''}" d="${d}" marker-end="url(#p118MapArrow)"></path><text class="p118-map-link-label" x="${tx}" y="${ty}" text-anchor="middle">${escape(label)}</text>`;
  }).join('');
  const nodes=view.nodes.map(n=>{const sc=view.scenes[n.i]||{};return `<g data-adventure-scene-index="${n.i}" class="p118-map-node ${n.i===selected?'is-selected':''}" role="button" tabindex="0" aria-label="فتح مشهد ${escape(sc.title||String(n.i+1))}"><rect x="${n.x-116}" y="${n.y-47}" width="232" height="94" rx="15"/><text x="${n.x}" y="${n.y-14}" text-anchor="middle" class="p118-map-number">المشهد ${n.i+1}</text><text x="${n.x}" y="${n.y+12}" text-anchor="middle" class="p118-map-title">${escape(shorten(sc.title||'مشهد جديد',26))}</text><text x="${n.x}" y="${n.y+34}" text-anchor="middle" class="p118-map-type">${sc.terminal==='win'?'نهاية · فوز':sc.terminal==='loss'?'نهاية · خسارة':sc.mode==='branch'?'اختيارات متفرعة':'مسار واحد'}</text></g>`}).join('');
  const ends=view.ends.map(n=>`<g class="p118-map-end"><rect x="${n.x-80}" y="${n.y-36}" width="160" height="72" rx="14"/><text text-anchor="middle" x="${n.x}" y="${n.y+6}">${escape(shorten(n.ending||'نهاية',20))}</text></g>`).join('');
  host.innerHTML=`<div class="p118-map-toolbar"><strong>خريطة المشاهد والتفرعات</strong><button type="button" data-p118-orientation>الاتجاه: ${horizontal?'أفقي':'رأسي'}</button><span>اسحب مساحة الخريطة أو مرّرها · اضغط مشهدًا لتعديله</span><button type="button" data-p118-zoom="out" aria-label="تصغير الخريطة">−</button><output>${Math.round(zoom*100)}%</output><button type="button" data-p118-zoom="in" aria-label="تكبير الخريطة">+</button><button type="button" data-p118-zoom="reset">إعادة ضبط</button></div><div class="p118-map-viewport" tabindex="0" aria-label="مخطط مغامرات رفاوي قابل للتمرير"><svg class="p118-map-diagram" width="${Math.round(view.width*zoom)}" height="${Math.round(view.height*zoom)}" viewBox="0 0 ${view.width} ${view.height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="مخطط ${view.scenes.length} مشاهد"><defs><marker id="p118MapArrow" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0 0 L9 4.5 L0 9 Z" fill="#8a663f"/></marker></defs>${paths}${ends}${nodes}</svg></div>`;
  const viewport=host.querySelector('.p118-map-viewport');host.querySelector('[data-p118-orientation]').onclick=()=>{host.dataset.orientation=horizontal?'vertical':'horizontal';render(host,scenes,selected,onSelect)};
  host.querySelector('.p118-map-toolbar').addEventListener('click',event=>{const button=event.target.closest('[data-p118-zoom]');if(!button)return;const action=button.dataset.p118Zoom;const next=action==='reset'?1:action==='in'?Math.min(2.5,zoom+.25):Math.max(.5,zoom-.25);host.dataset.zoom=next;const oldX=viewport.scrollLeft,oldY=viewport.scrollTop;render(host,scenes,selected,onSelect);const newViewport=host.querySelector('.p118-map-viewport');newViewport.scrollLeft=oldX*(next/zoom);newViewport.scrollTop=oldY*(next/zoom)});
  const select=e=>{const item=e.target.closest('[data-adventure-scene-index]');if(!item)return;onSelect?.(Number(item.dataset.adventureSceneIndex))};
  viewport.addEventListener('click',select);
  viewport.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){if(e.target.closest('[data-adventure-scene-index]')){e.preventDefault();select(e)}}});
  let drag=null;viewport.addEventListener('pointerdown',e=>{if(e.target.closest('[data-adventure-scene-index]'))return;drag={x:e.clientX,y:e.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};viewport.setPointerCapture?.(e.pointerId)});
  viewport.addEventListener('pointermove',e=>{if(!drag)return;viewport.scrollLeft=drag.left-(e.clientX-drag.x);viewport.scrollTop=drag.top-(e.clientY-drag.y)});
  const stop=()=>drag=null;viewport.addEventListener('pointerup',stop);viewport.addEventListener('pointercancel',stop);viewport.addEventListener('lostpointercapture',stop);
 }
 return {layout,render,makeEdges};
});
