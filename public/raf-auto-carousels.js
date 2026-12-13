/* Patch 106 — repeatable, accessible 5-second book/product carousels on home sections. */
(()=>{'use strict';
 const key='el3rab-v2-site-data';const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const config=()=>{try{const s=JSON.parse(localStorage.getItem(key)||'{}').settings||{};return {enabled:s.autoCarouselEnabled!==false,ms:Math.max(2000,Math.min(60000,Number(s.carouselIntervalMs)||5000))}}catch{return {enabled:true,ms:5000}}};
 const tracks=new Map();let timer=null;
 const selector='.section-block .book-grid, #services .service-grid, #teamGrid, #gamesGrid';
 const qualifies=track=>track.matches(selector)&&!track.closest('#catalog,.series-detail-card,.raf-series-zigzag')&&!track.closest('[hidden]');
 function discover(){for(const el of document.querySelectorAll(selector)){if(!qualifies(el)||tracks.has(el))continue;
  const entry={hover:false,focus:false,pauseUntil:0,animating:false};tracks.set(el,entry);el.classList.add('raf-auto-carousel');el.setAttribute('role','region');el.setAttribute('aria-roledescription','carousel');el.setAttribute('aria-label',(el.closest('section')?.querySelector('h2')?.textContent||'كتب ومنتجات')+' — تمرير اختياري');
  el.addEventListener('pointerenter',()=>entry.hover=true);el.addEventListener('pointerleave',()=>{entry.hover=false;entry.pauseUntil=performance.now()+1800});el.addEventListener('pointerdown',()=>{entry.pauseUntil=performance.now()+2500},{passive:true});el.addEventListener('focusin',()=>entry.focus=true);el.addEventListener('focusout',event=>{if(!el.contains(event.relatedTarget))entry.focus=false});
  // Manual browsing always takes priority: no forced snap back on touch/drag.
  el.addEventListener('touchstart',()=>entry.hover=true,{passive:true});el.addEventListener('touchend',()=>{entry.hover=false;entry.pauseUntil=performance.now()+2200},{passive:true});
 }}
 function glide(el,delta){const entry=tracks.get(el);if(!entry||entry.animating)return;entry.animating=true;
  const start=performance.now(),duration=Math.min(800,config().ms*.2),snap=el.style.scrollSnapType,behavior=el.style.scrollBehavior;let applied=0;
  el.style.scrollSnapType='none';el.style.scrollBehavior='auto';
  function finish(){el.style.scrollSnapType=snap;el.style.scrollBehavior=behavior;entry.animating=false}
  function frame(now){if(entry.hover||entry.focus||now<entry.pauseUntil||!el.isConnected||document.hidden){finish();return}
   const t=Math.min(1,(now-start)/duration),ease=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,target=delta*ease;
   el.scrollLeft+=target-applied;applied=target;if(t<1)requestAnimationFrame(frame);else finish();}
  requestAnimationFrame(frame);
 }
 function step(el){const first=el.firstElementChild;if(!first)return;const style=getComputedStyle(el),gap=parseFloat(style.columnGap)||parseFloat(style.gap)||12,width=first.getBoundingClientRect().width+gap;if(!width)return;
  const end=Math.max(0,el.scrollWidth-el.clientWidth);if(end<16)return;const next=el.scrollLeft+(document.documentElement.dir==='rtl'?-width:width);
  if(el.matches('#services .service-grid')&&((document.documentElement.dir==='rtl'&&Math.abs(el.scrollLeft)>=end-8)||(document.documentElement.dir!=='rtl'&&el.scrollLeft>=end-8))){el.scrollTo({left:0,behavior:'smooth'});return}
  if(matchMedia('(min-width:641px)').matches){glide(el,document.documentElement.dir==='rtl'?-width:width);return}
  if((document.documentElement.dir==='rtl'&&Math.abs(el.scrollLeft)>=end-8)||(document.documentElement.dir!=='rtl'&&el.scrollLeft>=end-8))el.scrollTo({left:0,behavior:'smooth'});
  else el.scrollBy({left:document.documentElement.dir==='rtl'?-width:width,behavior:'smooth'});
 }
 function tick(){if(document.hidden||reduceMotion.matches||document.documentElement.classList.contains('raf-phone-scrolling'))return;for(const [el,entry] of tracks){if(!el.isConnected){tracks.delete(el);continue}if(!qualifies(el)||entry.hover||entry.focus||entry.animating||performance.now()<entry.pauseUntil||el.classList.contains("raf-marquee")||el.scrollWidth<=el.clientWidth)continue;
  const bounds=el.getBoundingClientRect();if(bounds.bottom<=0||bounds.top>=innerHeight)continue;step(el);
 }}
 function restart(){if(timer)clearInterval(timer);timer=null;discover();const conf=config();document.documentElement.classList.toggle('raf-carousel-disabled',!conf.enabled);if(conf.enabled)timer=setInterval(tick,conf.ms)}
 let pendingScan=false;const observe=new MutationObserver(mutations=>{if(document.hidden||pendingScan)return;const addedGrid=mutations.some(record=>Array.from(record.addedNodes).some(node=>node.nodeType===1&&(node.matches?.(selector)||node.querySelector?.(selector))));if(!addedGrid)return;pendingScan=true;requestAnimationFrame(()=>{pendingScan=false;discover()})});
 function start(){restart();observe.observe(document.body,{childList:true,subtree:true});window.addEventListener('storage',e=>{if(e.key===key)restart()});document.addEventListener('raf:carousel-settings-changed',restart);reduceMotion.addEventListener?.('change',restart)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
