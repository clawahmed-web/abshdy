/* Lazy-load non-hero images and decode async; keeps phone first paint light. */
(function(){
  function fix(img){
    if(!img||img.closest('.hero-cover-art'))return;
    if(!img.getAttribute('loading'))img.setAttribute('loading','lazy');
    img.setAttribute('decoding','async');
  }
  function scope(root){
    if(!root||root.nodeType!==1)return;
    if(root.tagName==='IMG')fix(root);
    if(root.querySelectorAll)root.querySelectorAll('img').forEach(fix);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){scope(document.body)});
  else scope(document.body);
  new MutationObserver(function(muts){
    muts.forEach(function(m){m.addedNodes.forEach(scope)});
  }).observe(document.documentElement,{childList:true,subtree:true});

  // Phone fix: decorative clouds/orbit cause a few px of horizontal wobble on narrow screens
  var st=document.createElement('style');
  st.textContent='@media (max-width:640px){html,body{overflow-x:hidden}.weather-cloud,.brand-action-orbit{display:none}body:has(#cartDrawer:not([hidden])) .raf-glass-dock,body:has(dialog[open]) .raf-glass-dock{display:none!important}#cartDrawer{padding-bottom:30px}}';
  document.head.appendChild(st);
})();

// Pause only decorative work during phone scroll, without changing the layout.
(function(){
 if(!matchMedia('(max-width: 640px)').matches)return;
 const css=document.createElement('style');css.textContent=`
 @media(max-width:640px){
 html.raf-phone-scrolling *,html.raf-phone-scrolling *::before,html.raf-phone-scrolling *::after{animation-play-state:paused!important}
 html.raf-phone-scrolling .site-header,html.raf-phone-scrolling .raf-glass-dock,html.raf-phone-scrolling .raf-section-pager{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
 }`;document.head.append(css);
 let timer=0,scrolling=false;const root=document.documentElement;
 addEventListener('scroll',()=>{if(!scrolling){scrolling=true;root.classList.add('raf-phone-scrolling');document.dispatchEvent(new Event('raf:phone-scroll-start'))}clearTimeout(timer);timer=setTimeout(()=>{scrolling=false;root.classList.remove('raf-phone-scrolling')},160)},{passive:true});
 const io=new IntersectionObserver(entries=>{for(const e of entries){e.target.querySelectorAll('video#heroCoverVideo,video.journey-video-cover,video[data-raf-silent-cover]').forEach(v=>{if(e.isIntersecting){if(v.dataset.rafPausedOffscreen){delete v.dataset.rafPausedOffscreen;v.play().catch(()=>{})}}else if(!v.paused){v.dataset.rafPausedOffscreen='1';v.pause()}});e.target.getAnimations?.({subtree:true}).forEach(a=>{if(e.isIntersecting){if(a.__rafOffscreen){a.__rafOffscreen=false;a.play()}}else if(a.playState==='running'){a.__rafOffscreen=true;a.pause()}})}},{rootMargin:'200px'});
 document.querySelectorAll('.section-block,.hero-cover-art,.journey-video-cover').forEach(el=>io.observe(el));
})();

(function(){const s=document.createElement('style');s.textContent='@media(max-width:640px){*,*::before,*::after{box-sizing:border-box}dialog{max-width:calc(100vw - 24px)!important;max-height:calc(100dvh - 32px)!important;overflow:auto}input,select,textarea{font-size:16px!important}img,video,iframe{max-width:100%}.site-header{min-width:0}.site-header .search-box{min-width:0}.site-header .search-box .recent-searches{max-width:calc(100vw - 24px)}.site-header .brand{min-width:0}#cartDrawer{max-height:100dvh}.admin-topbar{gap:8px;flex-wrap:wrap}.admin-card,.admin-panel{min-width:0;max-width:100%}.form-grid{grid-template-columns:minmax(0,1fr)}}';document.head.append(s)})();
(function(){const style=document.createElement('style');style.textContent='@media(max-width:640px){.site-header .search-box details{display:none!important}.site-header .search-box{flex:1 1 150px;max-width:100%}.site-header .search-box input{min-width:0;width:100%}}';document.head.append(style)})();
