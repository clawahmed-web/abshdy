/* P1-29: The existing daily quote moves into a small contact-adjacent floating panel.
 * Quote rendering and its owner settings remain in app.js; never duplicate text IDs.
 */
(()=>{
  'use strict';
  function setup(){
    const dock=document.getElementById('rafQuoteDock');
    const trigger=document.getElementById('rafQuoteToggle');
    const panel=document.getElementById('rafQuotePanel');
    const existing=document.querySelector('#intro .daily-quote')||document.querySelector('.daily-quote');
    if(!dock||!trigger||!panel||!existing)return;
    panel.appendChild(existing);
    let expire=0,cleanup=0;
    function close(){
      clearTimeout(expire);clearTimeout(cleanup);
      panel.classList.remove('is-visible');
      trigger.setAttribute('aria-expanded','false');
      cleanup=setTimeout(()=>{if(!panel.classList.contains('is-visible'))panel.hidden=true;},650);
    }
    function open(){
      clearTimeout(expire);clearTimeout(cleanup);
      panel.hidden=false;
      trigger.setAttribute('aria-expanded','true');
      // Force layout to make CSS opacity transition visible after hidden is removed.
      void panel.offsetHeight;
      panel.classList.add('is-visible');
      expire=setTimeout(close,10000);
    }
    trigger.addEventListener('click',()=>panel.hidden?open():close());
    if(matchMedia('(hover:hover) and (pointer:fine)').matches){
      trigger.addEventListener('mouseenter',open);
    }
    document.addEventListener('pointerdown',event=>{
      if(!panel.hidden&&!dock.contains(event.target))close();
    },{passive:true});
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel.hidden)close()});
    // Expose minimal hooks for local testing only, no global timeout loops.
    window.RAF_QUOTE_DOCK={open,close};
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
