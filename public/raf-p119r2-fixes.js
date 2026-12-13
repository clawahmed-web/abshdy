/* PATCH119-R2: scoped corrections for storefront actions; no admin/customer records deleted. */
(() => {
  'use strict';
  const wishKey='el3rab-v2-p112-gift-list';
  const select=(q,base=document)=>base.querySelector(q);
  function openLibraryCard(){
    const url=new URL(location.href);url.searchParams.set('page','libraryCardStock');
    url.searchParams.delete('section');url.searchParams.delete('category');
    location.assign(url.pathname+url.search);
  }
  function notice(message){
    const node=select('#toast');
    if(node){node.textContent=message;node.classList.add('show','visible');setTimeout(()=>node.classList.remove('show','visible'),2500)}
  }
  const wish=()=>{
    try{const result=JSON.parse(localStorage.getItem(wishKey)||'[]');return Array.isArray(result)?result.map(String).slice(0,40):[]}
    catch{return []}
  };
  function addGiftCardButtons(){
    document.querySelectorAll('.book-card').forEach(card=>{
      if(card.querySelector('[data-raf-wish-add]'))return;
      const link=card.querySelector('a[href*="bookDetail"][href*="book="]');
      if(!link)return;
      let id='';
      try{id=new URL(link.href,location.href).searchParams.get('book')||''}catch{return}
      if(!id)return;
      const action=document.createElement('button');
      action.type='button';action.className='raf-wish-quick-add';
      action.dataset.rafWishAdd=id;
      action.textContent=wish().includes(id)?'✓ في قائمة الهدايا':'+ لقائمة الهدايا';
      action.setAttribute('aria-label','إضافة الكتاب إلى قائمة الهدايا');
      const target=card.querySelector('.book-info')||card;
      target.append(action);
    });
  }
  let queued=false;
  function schedule(){
    if(queued)return;queued=true;
    requestAnimationFrame(()=>{queued=false;addGiftCardButtons()});
  }
  document.addEventListener('click',event=>{
    const cardButton=event.target.closest('[data-raf-library-stock-open]');
    if(cardButton){event.preventDefault();openLibraryCard();return}
    const button=event.target.closest('[data-raf-wish-add]');
    if(!button)return;
    event.preventDefault();event.stopPropagation();
    const id=String(button.dataset.rafWishAdd||'');
    if(!id)return;
    const list=wish(),exists=list.includes(id);
    const next=exists?list.filter(x=>x!==id):[...list,id].slice(0,40);
    try{localStorage.setItem(wishKey,JSON.stringify(next))}catch{notice('تعذر حفظ القائمة في المتصفح');return}
    document.querySelectorAll('[data-raf-wish-add]').forEach(el=>{
      if(el.dataset.rafWishAdd===id)el.textContent=exists?'+ لقائمة الهدايا':'✓ في قائمة الهدايا';
    });
    document.dispatchEvent(new Event('raf:gift-list-changed'));
    notice(exists?'اتشال الكتاب من قائمة الهدايا':'اتضاف الكتاب لقائمة الهدايا');
  },true);
  function ready(){
    schedule();
    const main=select('main');
    if(main)new MutationObserver(mutations=>{
      if(mutations.some(m=>[...m.addedNodes].some(n=>n.nodeType===1&&
        (n.matches?.('.book-card')||n.querySelector?.('.book-card')))))schedule();
    }).observe(main,{childList:true,subtree:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
