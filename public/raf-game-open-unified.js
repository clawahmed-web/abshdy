/* Unified game opening: every standalone game (arcade, journey, treasure) opens in an in-site overlay,
   like the built-in dialog games. No change to game rules, points or data. */
(function(){
  'use strict';
  var CSS='#rafGameOverlay{position:fixed;inset:0;z-index:99990;background:rgba(10,12,16,.72);display:none;align-items:center;justify-content:center;padding:2vh 2vw}#rafGameOverlay.open{display:flex}#rafGameOverlay .rgo-box{position:relative;width:min(1100px,100%);height:min(92vh,100%);background:#fffdf7;border-radius:16px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.5);display:flex;flex-direction:column}#rafGameOverlay .rgo-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;background:#2b2118;color:#f6ead2;font-size:15px}#rafGameOverlay .rgo-bar button{font:inherit;background:#f6ead2;color:#2b2118;border:0;border-radius:8px;padding:6px 14px;cursor:pointer}#rafGameOverlay iframe{flex:1;border:0;width:100%;background:#fff}';
  var ov=null,fr=null,ttl=null;
  function build(){
    if(ov)return;
    var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
    ov=document.createElement('div');ov.id='rafGameOverlay';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
    var box=document.createElement('div');box.className='rgo-box';
    var bar=document.createElement('div');bar.className='rgo-bar';
    ttl=document.createElement('strong');var x=document.createElement('button');x.type='button';x.textContent='إغلاق ×';x.addEventListener('click',close);
    bar.appendChild(ttl);bar.appendChild(x);
    fr=document.createElement('iframe');fr.title='لعبة';
    fr.addEventListener('load',function(){
      try{var d=fr.contentDocument;if(!d)return;
        d.querySelectorAll('a[href="/"],a.p115-back-library').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();close()})});
      }catch(_){}
    });
    box.appendChild(bar);box.appendChild(fr);ov.appendChild(box);document.body.appendChild(ov);
    ov.addEventListener('click',function(e){if(e.target===ov)close()});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&ov.classList.contains('open'))close()});
  }
  function open(href,title){build();ttl.textContent=title||'لعبة';fr.src=href;ov.classList.add('open');document.documentElement.style.overflow='hidden'}
  function close(){if(!ov)return;ov.classList.remove('open');fr.src='about:blank';document.documentElement.style.overflow=''}
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('#gamesGrid a.reader-game-card[href]');
    if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.button!==0)return;
    var u;try{u=new URL(a.getAttribute('href'),location.href)}catch(_){return}
    if(u.origin!==location.origin)return;
    e.preventDefault();e.stopPropagation();
    var s=a.querySelector('strong');open(u.pathname+u.search,s?s.textContent:'لعبة');
  },true);
  window.RAF_GAME_OPEN={open:open,close:close};
})();
