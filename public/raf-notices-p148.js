/* 39 seller notice when a book is added to the cart; 75 expected-duration line on the order confirmation.
   Texts come from the owner (admin card). Empty text = nothing shown. No wording is invented here. */
(function(){
  'use strict';
  var T={sellerNotice:'',etaText:''},lastCount=null,timer=0;
  function $(s){return document.querySelector(s)}
  function notice(){
    if(!T.sellerNotice)return;
    var n=$('#rafSellerNotice');
    if(!n){n=document.createElement('div');n.id='rafSellerNotice';n.setAttribute('role','status');n.setAttribute('aria-live','polite');document.body.appendChild(n)}
    n.textContent=T.sellerNotice;n.className='show';clearTimeout(timer);timer=setTimeout(function(){n.className=''},6000);
  }
  function eta(){
    var c=$('#orderConfirmContent');if(!c||!T.etaText||c.querySelector('.raf-eta'))return;
    if(!c.children.length)return;
    var p=document.createElement('p');p.className='raf-eta';p.textContent=T.etaText;c.appendChild(p);
  }
  function start(){
    fetch('/api/b/texts').then(function(r){return r.ok?r.json():null}).then(function(d){if(d&&d.ok)T=d.texts}).catch(function(){});
    document.addEventListener('raf:cart-change',function(){
      if(!window.RAF_CART)return;var n=window.RAF_CART.count();
      if(lastCount!==null&&n>lastCount)notice();lastCount=n;
    });
    if(window.RAF_CART)lastCount=window.RAF_CART.count();
    var c=$('#orderConfirmContent');if(c)new MutationObserver(eta).observe(c,{childList:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
