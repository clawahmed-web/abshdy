/* P150: endless auto-scrolling card rows (no library). Duplicates are aria-hidden, redirect clicks to the real card.
   ~38px/s, pauses on hover/touch/focus (resumes ~2.5s later), respects reduced-motion, idle when off screen, RTL-safe. */
(()=>{'use strict';
 const SPEED=38,RESUME=2500,rm=matchMedia('(prefers-reduced-motion: reduce)');
 const st=document.createElement('style');
 st.textContent='.raf-marquee{scroll-snap-type:none!important;scroll-behavior:auto!important;overscroll-behavior-x:contain}.raf-marquee>[data-marquee-clone]{pointer-events:auto}';
 document.head.appendChild(st);
 const tracks=new Map();let running=false,last=0;
 const live=()=>!document.documentElement.classList.contains('raf-carousel-disabled')&&!rm.matches;
 const origs=el=>[...el.children].filter(c=>!c.hasAttribute('data-marquee-clone'));
 const clones=el=>[...el.children].filter(c=>c.hasAttribute('data-marquee-clone'));
 function strip(el){clones(el).forEach(c=>c.remove());el.classList.remove('raf-marquee');el.style.removeProperty('scroll-snap-type');el.style.removeProperty('scroll-behavior');}
 function build(el,t){
  t.mute=true;strip(el);t.W=0;
  const o=origs(el);
  if(live()&&o.length>=1&&el.clientWidth>0&&!el.closest('[hidden]')){
   const mk=()=>o.forEach(c=>{const k=c.cloneNode(true);k.setAttribute('data-marquee-clone','1');k.setAttribute('aria-hidden','true');
    k.removeAttribute('id');k.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
    k.querySelectorAll('a,button,input,select,textarea,[tabindex]').forEach(x=>x.setAttribute('tabindex','-1'));
    el.appendChild(k)});
   mk();el.classList.add('raf-marquee');el.style.setProperty('scroll-snap-type','none','important');el.style.setProperty('scroll-behavior','auto','important');
   let W=width(el),n=1;
   if(W>0){while(n*W<el.clientWidth+40&&n<14){mk();n++}}
   if(!W||el.scrollWidth-el.clientWidth<W+1){strip(el)}
  }
  t.dirty=true;t.pos=Math.abs(el.scrollLeft);
  el.__mq&&el.__mq.takeRecords();t.mute=false;
 }
 function width(el){const o=origs(el),c=clones(el);if(!o.length||!c.length)return 0;return Math.abs(c[0].getBoundingClientRect().left-o[0].getBoundingClientRect().left)}
 function path(root,n){const p=[];while(n&&n!==root){p.unshift([...n.parentNode.children].indexOf(n));n=n.parentNode}return p}
 function setup(el){
  if(tracks.has(el))return;
  const t={dirty:true,pause:0,hover:false,focus:false,vis:true,W:0,pos:0,mute:false};tracks.set(el,t);
  const io=new IntersectionObserver(e=>{t.vis=e[e.length-1].isIntersecting;if(t.vis)t.dirty=true},{threshold:0});io.observe(el);
  const hold=()=>{t.pause=performance.now()+RESUME};
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')t.hover=true});
  el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){t.hover=false;hold()}});
  el.addEventListener('pointerdown',hold,{passive:true});
  el.addEventListener('touchstart',()=>{t.touch=true;hold()},{passive:true});
  el.addEventListener('touchend',()=>{t.touch=false;hold()},{passive:true});
  el.addEventListener('wheel',hold,{passive:true});
  el.addEventListener('focusin',()=>t.focus=true);
  el.addEventListener('focusout',e=>{if(!el.contains(e.relatedTarget)){t.focus=false;hold()}});
  el.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('[data-marquee-clone]');if(!c||c.parentNode!==el)return;
   e.preventDefault();e.stopPropagation();
   const idx=clones(el).indexOf(c),orig=origs(el)[idx];if(!orig)return;
   let n=orig;for(const i of path(c,e.target)){n=n&&n.children[i]}
   (n||orig).click();
  },true);
  const mo=new MutationObserver(()=>{if(t.mute)return;clearTimeout(t.rb);t.rb=setTimeout(()=>build(el,t),150)});
  mo.observe(el,{childList:true});el.__mq=mo;
  new ResizeObserver(()=>{clearTimeout(t.rs);t.rs=setTimeout(()=>build(el,t),200)}).observe(el);
  build(el,t);
 }
 function frame(now){
  const dt=Math.min(.1,(now-last)/1000||0);last=now;
  if(live()&&!document.hidden){
   for(const [el,t] of tracks){
    if(!el.isConnected){tracks.delete(el);continue}
    if(!el.classList.contains('raf-marquee'))continue;
    if(!t.vis&&!t.dirty)continue;
    if(t.dirty||!t.W){t.rtl=getComputedStyle(el).direction==='rtl';t.W=width(el);t.dirty=false}
    const rtl=t.rtl,W=t.W;if(!W)continue;
    const actual=Math.abs(el.scrollLeft);
    if(actual>=W){el.scrollLeft=rtl?-(actual-W):actual-W;t.pos=actual-W;continue}  // seamless jump back, identical look
    if(Math.abs(actual-t.pos)>1.5){t.pos=actual;t.pause=now+RESUME;continue}       // user moved it
    if(!t.vis||t.hover||t.focus||t.touch||now<t.pause||document.documentElement.classList.contains('raf-phone-scrolling'))continue;
    t.pos+=SPEED*dt;if(t.pos>=W)t.pos-=W;
    el.scrollLeft=rtl?-t.pos:t.pos;
   }
  }
  requestAnimationFrame(frame);
 }
 const EXTRA='.recommendation-grid,#authorStrip,.gift-template-gallery,#rafLibraryStockGallery';
 function scan(){document.querySelectorAll('.raf-auto-carousel').forEach(setup);document.querySelectorAll(EXTRA).forEach(e=>{if(['auto','scroll'].includes(getComputedStyle(e).overflowX)&&!e.closest('#catalog'))setup(e)})}
 function start(){scan();setTimeout(scan,1500);setTimeout(scan,4000);
  new MutationObserver(()=>{clearTimeout(scan.t);scan.t=setTimeout(scan,300)}).observe(document.body,{childList:true,subtree:true});
  rm.addEventListener&&rm.addEventListener('change',()=>tracks.forEach((t,el)=>build(el,t)));
  if(!running){running=true;requestAnimationFrame(frame)}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
