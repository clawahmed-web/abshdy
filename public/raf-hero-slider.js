/* Patch 104: original cover + image/GIF/video carousel with per-video repeat and play controls. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_HERO_SLIDER=api;})(typeof window!=='undefined'?window:globalThis,function(root){
 'use strict';
 const allowed=value=>{const s=String(value||'').trim();return /^(https?:\/\/|\/[^\/]|media:[a-z0-9_-]+$|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(s)?s:''};
 const seconds=value=>Math.max(2,Math.min(120,Math.floor(Number(value)||7)));
 const kindOf=item=>item?.kind==='video'||/^video\//.test(String(item?.mime||''))||/\.(mp4|webm)(?:[?#]|$)/i.test(String(item?.src||item?.image||''))?'video':'image';
 function slides(baseCover,images=[]){return [{id:'original-cover',src:allowed(baseCover),kind:'image',languageCover:true},...images.filter(item=>allowed(item.src||item.image)).map(item=>({id:String(item.id||''),src:allowed(item.src||item.image),kind:kindOf(item),mime:item.mime||'',loop:item.loop!==false,play:item.play!==false,languageCover:false}))]}
 function next(index,count,direction){return count<=0?0:((index+direction)%count+count)%count}
 let state={slides:[],index:0,auto:true,interval:5,hover:false,focus:false,timer:null,attached:false,reduceMotion:false,downX:null,renderToken:0,objectUrl:'',failed:new Set()};
 function refs(){return {host:root.document?.querySelector('.hero-cover-art'),image:root.document?.getElementById('heroCoverImage'),video:root.document?.getElementById('heroCoverVideo'),prev:root.document?.getElementById('heroSlidePrev'),next:root.document?.getElementById('heroSlideNext'),dots:root.document?.getElementById('heroSlideDots'),down:root.document?.getElementById('heroSlideScroll')}}
 function ensureVideo(){const r=refs();if(r.video||!r.image||!root.document?.createElement)return r.video;
  const video=root.document.createElement('video');video.id='heroCoverVideo';video.className='hero-cover-image hero-cover-video';video.hidden=true;video.playsInline=true;video.defaultMuted=true;video.muted=true;video.volume=0;video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.disableRemotePlayback=true;video.controls=false;video.preload='metadata';video.setAttribute('aria-label','فيديو واجهة مكتبة على الرف');r.image.insertAdjacentElement('afterend',video);return video;}
 function revokeUrl(){if(state.objectUrl){root.URL?.revokeObjectURL?.(state.objectUrl);state.objectUrl=''}}
 function setSource(src,kind,token,slide){const r=refs();if(token!==state.renderToken)return;const image=r.image,video=kind==='video'?ensureVideo():r.video;
   if(kind==='video'&&video){image.hidden=true;video.hidden=false;video.pause?.();video.loop=slide.loop!==false;video.autoplay=slide.play!==false&&!state.reduceMotion;video.defaultMuted=true;video.muted=true;video.volume=0;video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.disableRemotePlayback=true;
    if(video.src!==src){video.src=src;video.load?.()} if(video.autoplay&&!root.document?.hidden)video.play?.().catch?.(()=>{});}
   else{if(video){video.pause?.();video.hidden=true;video.removeAttribute?.('src');video.load?.()}image.hidden=false;image.src=src;}
 }
 function render(){const r=refs();if(!r.image)return;const current=state.slides[state.index]||state.slides[0];if(current&&current.src){
  const token=++state.renderToken,source=current.src,kind=current.kind;r.image.alt=current.languageCover?'غلاف مكتبة على الرف':'صورة من مكتبة على الرف';
  if(r.video)r.video.pause?.();
  if(source.startsWith('media:')){
    const media=root.EL3RAB_MEDIA;
    if(!media?.get){skipFailed(source,token);}
    else media.get(source.slice(6)).then(blob=>{
      if(token!==state.renderToken)return;
      if(!blob){skipFailed(source,token);return}
      const url=root.URL?.createObjectURL?.(blob);if(!url)return;
      setSource(url,kind,token,current);revokeUrl();state.objectUrl=url;
    }).catch(()=>skipFailed(source,token));
  }
  else{setSource(source,kind,token,current);revokeUrl()}
 }
 const several=state.slides.length>1;if(r.prev)r.prev.hidden=!several;if(r.next)r.next.hidden=!several;
 if(r.dots){r.dots.hidden=!several;r.dots.innerHTML=several?state.slides.map((s,i)=>'<button type="button" data-hero-dot="'+i+'" aria-label="عرض الشريحة '+(i+1)+'" aria-current="'+(i===state.index?'true':'false')+'"></button>').join(''):''}
 }
 function playable(direction=1){
  if(!state.slides.length)return 0;
  for(let n=1;n<=state.slides.length;n++){
   const index=next(state.index,state.slides.length,direction*n);
   if(!state.failed.has(state.slides[index]?.src))return index;
  }
  return state.index;
 }
 function skipFailed(src,token){
  if(token!==state.renderToken)return;
  state.failed.add(src);
  const index=playable(1);
  if(index!==state.index){state.index=index;render();return}
  const original=state.slides.findIndex(slide=>slide.languageCover&&slide.src&&slide.src!==src);
  if(original>=0){state.index=original;render();}
 }
 function stop(){if(state.timer){clearInterval(state.timer);state.timer=null}}
 function restart(){stop();if(state.auto&&state.slides.length>1&&!state.reduceMotion&&!root.document?.hidden)state.timer=setInterval(()=>{state.index=playable(1);render()},state.interval*1000)}
 function move(delta){state.index=playable(delta<0?-1:1);render();restart()}
 function attach(){const r=refs(),host=r.host;if(state.attached||!host)return;state.attached=true;
  r.prev?.addEventListener('click',()=>move(-1));r.next?.addEventListener('click',()=>move(1));r.dots?.addEventListener('click',e=>{const b=e.target.closest('[data-hero-dot]');if(!b)return;state.index=Math.max(0,Math.min(state.slides.length-1,Number(b.dataset.heroDot)||0));render();restart()});
  r.down?.addEventListener('click',()=>root.document?.getElementById('intro')?.nextElementSibling?.scrollIntoView({behavior:'smooth',block:'start'}));
  // Hover/focus must not freeze a cover carousel; manual arrow and dot buttons still work.
  host.addEventListener('mouseenter',()=>{state.hover=true});host.addEventListener('mouseleave',()=>{state.hover=false});
  host.addEventListener('focusin',()=>{state.focus=true});host.addEventListener('focusout',e=>{if(!host.contains(e.relatedTarget))state.focus=false});
  host.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')state.downX=e.clientX});
  host.addEventListener('pointerup',e=>{if(state.downX!==null&&Math.abs(e.clientX-state.downX)>42)move(e.clientX<state.downX?1:-1);state.downX=null});
  host.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.3&&Math.abs(e.deltaX)>20)move(e.deltaX>0?1:-1)},{passive:true});
  host.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}});
  root.document?.addEventListener('visibilitychange',()=>{if(root.document.hidden)refs().video?.pause?.();else if(!state.reduceMotion){const active=state.slides[state.index];if(active?.kind==='video'&&active.play!==false)refs().video?.play?.().catch?.(()=>{})}restart()});
 }
 function configure({baseCover,images=[],autoplay=true,intervalSeconds=5}={}){
  const updated=slides(baseCover,images),auto=autoplay!==false,interval=seconds(intervalSeconds);
  const reduceMotion=Boolean(typeof root.matchMedia==='function'&&root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // Applying settings or language repeatedly must not reset an already-running
  // autoplay countdown when neither the images nor the timer settings changed.
  const unchanged=state.auto===auto&&state.interval===interval&&state.reduceMotion===reduceMotion
    &&state.slides.length===updated.length&&state.slides.every((item,i)=>item.id===updated[i].id&&item.src===updated[i].src&&item.kind===updated[i].kind&&item.loop===updated[i].loop&&item.play===updated[i].play);
  attach();
  if(unchanged){if(!state.timer&&auto&&updated.length>1&&!reduceMotion&&!root.document?.hidden)restart();return state.slides.length}
  const previous=state.slides[state.index],retain=previous?updated.findIndex(item=>item.id===previous.id&&item.src===previous.src):-1;
  state.failed.clear();state.slides=updated;state.index=retain>=0?retain:0;state.auto=auto;state.interval=interval;state.reduceMotion=reduceMotion;
  render();restart();return state.slides.length;
 }
 return {configure,slides,next,seconds,kindOf};
});
