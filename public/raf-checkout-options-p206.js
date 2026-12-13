/* p206 — remove the TEST card option from the checkout and hide social buttons
   whose link is still empty. Read-only against site settings; adds no payment
   data, charges nothing, and no longer hides InstaPay / wallet. */
(()=>{'use strict';
  function siteSettings(){try{const d=window.__RAF_SEED__&&window.__RAF_SEED__["el3rab-v2-site-data"];return (d&&d.settings)||{}}catch(_){return {}}}
  function dropTestCard(){
    const sel=document.getElementById('checkoutPayment');
    if(sel){
      Array.from(sel.options).forEach(option=>{
        if(/TEST/i.test(option.value)||/محاكاة/.test(option.textContent||''))option.remove();
      });
      if(!sel.value||sel.selectedIndex<0)sel.value='الدفع عند الاستلام';
    }
    const widget=document.getElementById('rafCardTestWidget');
    if(widget)widget.remove();
  }
  function gateSocial(){
    const social=siteSettings().social||{};
    document.querySelectorAll('[data-social]').forEach(button=>{
      const key=button.getAttribute('data-social');
      const shouldHide=String(social[key]||'').trim()==='';
      if(button.hasAttribute('hidden')!==shouldHide)button.toggleAttribute('hidden',shouldHide);
      if(shouldHide){if(button.style.display!=='none')button.style.display='none'}
      else if(button.style.display==='none')button.style.display='';
    });
  }
  function run(){try{dropTestCard();gateSocial()}catch(_){}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run,{once:true});
  else run();
  window.addEventListener('load',run,{once:true});
  [400,1200,3000,6000].forEach(delay=>setTimeout(run,delay));
  document.addEventListener('click',event=>{
    if(event.target.closest('#cartOpen,#brandOrbitCart,#socialHubToggle,[data-raf-hub-toggle],[data-quick-action=cart]'))setTimeout(run,200);
  },true);
})();
