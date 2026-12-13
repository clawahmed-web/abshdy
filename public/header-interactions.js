(() => {
  "use strict";
  const wrapper=document.getElementById("accountHeaderWidget");
  const trigger=wrapper?.querySelector(".profile-open");
  if (!wrapper||!trigger)return;
  const name=document.getElementById("accountQuickName"), points=document.getElementById("accountQuickPoints"),worth=document.getElementById('accountQuickWorth');
  const digits=value=>Number(value||0).toLocaleString("en-US");
  function current(){
    let accounts=[];try{accounts=JSON.parse(localStorage.getItem("el3rab-v2-customer-accounts")||"[]")}catch(_){return null}
    if(!Array.isArray(accounts))return null;
    const id=localStorage.getItem("el3rab-v2-customer-session");
    return accounts.find(item=>item&&item.id===id)||null;
  }
  function render(){
    const account=current(),balance=account?account.points:0;
    name.textContent=account?String(account.displayName||account.username||"عميل"):"زائر";
    points.textContent=digits(balance);
    let pointValue=.05;try{const site=JSON.parse(localStorage.getItem('el3rab-v2-site-data')||'{}');pointValue=Number(site.commerce?.pointValue??.05)||.05}catch(_){}
    if(worth)worth.textContent=(Number(balance||0)*pointValue).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
    const compact=document.getElementById("headerPoints");if(compact)compact.textContent=digits(balance);
    // Selected idea 31: show the issued membership code only in the signed-in
    // customer's account hover/touch panel, never in global page source text.
    const quick=wrapper.querySelector('#accountQuickInfo');
    if(quick){let label=quick.querySelector('#rafQuickMembershipCode');if(!label){label=document.createElement('span');label.id='rafQuickMembershipCode';label.dir='auto';quick.append(label)}
      const card=account&&window.RAF_LIBRARY_PROGRAM?.cardFor(account.id);
      const active=Boolean(card&&window.RAF_LIBRARY_PROGRAM?.isValid(card));
      label.hidden=!active;label.textContent=active?'كود كارت المكتبة: '+String(card.code||''):'';
    }
    renderCartQuick();
  }
  function renderCartQuick(){
    const host=document.getElementById('rafCartQuickItems');if(!host)return;
    let cart=[],data={};try{cart=JSON.parse(localStorage.getItem('el3rab-v2-cart')||'[]');data=JSON.parse(localStorage.getItem('el3rab-v2-site-data')||'{}')}catch(_){}
    const products=new Map((data.products||[]).map(item=>[item.id,item]));
    const items=(Array.isArray(cart)?cart:[]).map(row=>({row,product:products.get(row.id)})).filter(x=>x.product);
    host.replaceChildren();
    if(!items.length){const empty=document.createElement('p');empty.textContent='السلة فاضية';host.appendChild(empty);return}
    const fragment=document.createDocumentFragment();
    for(const {row,product} of items.slice(0,8)){
      const item=document.createElement('div');item.className='raf-cart-quick-item';
      const title=document.createElement('strong');title.textContent=String(product.title||'منتج');
      const meta=document.createElement('small');meta.textContent=String(row.quantity||1)+' × '+Number(product.price||0).toLocaleString('en-US')+' ج.م';
      item.append(title,meta);fragment.appendChild(item);
    }
    if(items.length>8){const extra=document.createElement('small');extra.textContent='+'+(items.length-8)+' منتجات أخرى';fragment.appendChild(extra)}
    host.appendChild(fragment);
  }
  document.getElementById('rafCartQuickOpen')?.addEventListener('click',()=>document.getElementById('cartOpen')?.click());
  const cartWrap=document.querySelector('.raf-cart-quick-wrap');
  if(cartWrap){cartWrap.addEventListener('mouseenter',renderCartQuick);cartWrap.addEventListener('focusin',renderCartQuick)}
  function close(){wrapper.classList.remove("peek-open");trigger.setAttribute("aria-expanded","false")}
  function isTouch(){return window.matchMedia("(hover: none), (pointer: coarse)").matches}
  trigger.addEventListener("click",event=>{
    if(matchMedia("(max-width:640px)").matches){close();return;}
    if(!isTouch())return;
    if(!wrapper.classList.contains("peek-open")){
      event.preventDefault();render();wrapper.classList.add("peek-open");trigger.setAttribute("aria-expanded","true")
    }
  });
  document.addEventListener("pointerdown",event=>{if(!wrapper.contains(event.target))close()});
  document.addEventListener("keydown",event=>{if(event.key==="Escape")close()});
  window.addEventListener("storage",event=>{if(!event.key||["el3rab-v2-customer-session","el3rab-v2-customer-accounts","el3rab-v2-points","el3rab-v2-site-data","el3rab-v2-cart"].includes(event.key))render()});
  const menu=document.getElementById("navPopover"),toggle=document.getElementById("menuToggle");
  if(menu&&toggle){
    document.addEventListener("pointerdown",event=>{if(!menu.hidden&&!menu.contains(event.target)&&!toggle.contains(event.target)){menu.hidden=true;toggle.setAttribute("aria-expanded","false")}});
    document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!menu.hidden){menu.hidden=true;toggle.setAttribute("aria-expanded","false");toggle.focus()}});
  }
  window.RAF_HEADER_WIDGET={render,close};
  render();
})();
